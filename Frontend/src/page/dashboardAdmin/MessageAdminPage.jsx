import { useEffect, useMemo, useRef, useState } from 'react';
import {
  usersAPI,
  patientsAPI,
  practiciensAPI,
  messagesAPI,
} from '../../services/api';
import { useMessagesSocket } from '../../hooks/useMessagesSocket';
import { v4 as uuid } from 'uuid';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001';

function classNames(...xs) {
  return xs.filter(Boolean).join(' ');
}

export default function MessageAdminPage({ isDarkMode = false }) {
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState('patients'); // 'patients' | 'practiciens'
  const [searchTerm, setSearchTerm] = useState('');
  const [patients, setPatients] = useState([]);
  const [practs, setPracts] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  const [active, setActive] = useState(null); // { type: 'PATIENT'|'PRACTICIEN', id, utilisateur, threadKey }
  const [messages, setMessages] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);

  const [contenu, setContenu] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);

  // Theme helpers (dark mode)
  const pageBg = isDarkMode
    ? 'bg-gradient-to-br from-neutral-900 via-neutral-800 to-slate-900 text-gray-100'
    : 'bg-gradient-to-br from-green-50 via-white to-emerald-50 text-gray-900';
  const panelBg = isDarkMode ? 'bg-gray-800/60 border-gray-700' : 'bg-white rounded-2xl shadow-xl border border-gray-200';
  const headerBg = isDarkMode ? 'bg-gradient-to-r from-emerald-800 to-emerald-700 text-white' : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white';
  const inputBg = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-gray-50';
  const inputBorder = isDarkMode ? 'border-gray-600 focus:ring-0 focus:border-emerald-400' : 'border-2 border-gray-200 focus:ring-2 focus:ring-green-100 focus:border-green-400';
  const listItemHover = isDarkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-50';
  const textPrimary = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const textMuted = isDarkMode ? 'text-gray-300' : 'text-gray-500';
  const bubbleMine = isDarkMode ? 'bg-gradient-to-br from-green-600 to-emerald-600 text-white' : 'bg-gradient-to-br from-green-500 to-emerald-600 text-white';
  const bubbleOther = isDarkMode ? 'bg-gray-700 border border-gray-600 text-gray-100' : 'bg-white border border-gray-200 text-gray-900';
  const inputPanelBg = isDarkMode ? 'bg-gray-900 border-t border-gray-700' : 'bg-gradient-to-r from-gray-50 to-emerald-50 border-t border-gray-200';
  const sendBtnActive = isDarkMode ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white' : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white';

  useEffect(() => {
    (async () => {
      const profile = await usersAPI.getProfile();
      setMe(profile?.data || profile);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      setLoadingList(true);
      try {
        if (tab === 'patients') {
          const res = await patientsAPI.getAll();
          const list = (res?.data || res || []).filter(Boolean);
          setPatients(
            list
              .map((p) => ({ ...p, utilisateur: p?.utilisateur || {} }))
              .sort((a, b) => (a.utilisateur?.nom || '').localeCompare(b.utilisateur?.nom || ''))
          );
        } else if (tab === 'practiciens') {
          const res = await practiciensAPI.getAll();
          const list = (res?.data || res || []).filter(Boolean);
          setPracts(
            list
              .map((r) => ({ ...r, utilisateur: r?.utilisateur || {} }))
              .sort((a, b) => (a.utilisateur?.nom || '').localeCompare(b.utilisateur?.nom || ''))
          );
        } else if (tab === 'admins') {
          const res = await usersAPI.getAll?.();
          const list = (res?.data || res || []).filter((u) => String(u?.role).toLowerCase() === 'admin');
          // réutilise patients state to render list
          setPatients(list.map(u => ({ id: u.id, utilisateur: u })));
        }
      } finally {
        setLoadingList(false);
      }
    })();
  }, [tab]);

  const threadKey = useMemo(() => {
    if (!me?.id) return null;
    // Côté admin, nous devons écouter à la fois les messages spécifiques et généraux
    // Les messages des patients utilisent souvent 'admin:all' au lieu de 'admin:<specificId>'
    return `admin:${Number(me.id)}`;
  }, [me?.id]);

  const { ready, emitTypingStart, emitTypingStop } = useMessagesSocket({
    apiOrigin: API_ORIGIN,
    currentUser: me,
    threadKey: undefined, // Écouter globalement
    onNew: (msg) => {
      if (!active) return;
      const activeUserId = active?.utilisateur?.id ? Number(active.utilisateur.id) : null;
      const activeEntityId = active?.id ? Number(active.id) : null;
      const meId = Number(me?.id);
      const senderId = Number(msg?.sender?.id ?? msg?.senderId ?? 0);
      const destType = String(msg?.destType || '').toUpperCase();

      let isForActive = false;
      if (active.type === 'PATIENT') {
        const adminToPatient = destType === 'PATIENT' && Number(msg?.patientId) === activeEntityId;
        const patientToAdmin = destType === 'ADMIN' && (senderId === activeUserId || Number(msg?.patientId) === activeEntityId);
        isForActive = adminToPatient || patientToAdmin;
      } else if (active.type === 'PRACTICIEN') {
        const adminToPract = destType === 'PRACTICIEN' && Number(msg?.practicienId) === activeEntityId;
        const practToAdmin = destType === 'ADMIN' && (senderId === activeUserId || Number(msg?.practicienId) === activeEntityId);
        isForActive = adminToPract || practToAdmin;
      } else if (active.type === 'ADMIN') {
        isForActive = destType === 'ADMIN' && (Number(msg?.adminId) === activeEntityId || senderId === activeEntityId);
      }

      if (isForActive) setMessages((prev) => [...prev, msg]);
    },
    onTyping: ({ typing }) => setTyping(!!typing),
    onDelivered: ({ messageId }) =>
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status: 'DELIVERED' } : m))),
    onRead: ({ messageId }) =>
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status: 'READ', readAt: new Date().toISOString() } : m))),
  });

  useEffect(() => {
    (async () => {
      if (!active || !me?.id) {
        setMessages([]);
        return;
      }
      setLoadingThread(true);
      try {
        let list = [];
        const activeUserId = active?.utilisateur?.id ? Number(active.utilisateur.id) : null;
        const activeEntityId = Number(active.id);
        const meId = Number(me.id);

        if (active.type === 'PATIENT') {
          const [toAdminRes, toPatientRes] = await Promise.all([
            messagesAPI.thread({ destType: 'ADMIN', take: 200 }),
            messagesAPI.thread({ destType: 'PATIENT', patientId: activeEntityId, take: 200 }),
          ]);
          const toAdmin = (toAdminRes?.data || []).filter((msg) => {
            const senderId = Number(msg?.sender?.id ?? msg?.senderId ?? 0);
            return senderId === activeUserId || Number(msg?.patientId) === activeEntityId;
          });
          const toPatient = (toPatientRes?.data || []);
          list = [...toAdmin, ...toPatient];
        } else if (active.type === 'PRACTICIEN') {
          const [toAdminRes, toPractRes] = await Promise.all([
            messagesAPI.thread({ destType: 'ADMIN', take: 200 }),
            messagesAPI.thread({ destType: 'PRACTICIEN', practicienId: activeEntityId, take: 200 }),
          ]);
          const toAdmin = (toAdminRes?.data || []).filter((msg) => {
            const senderId = Number(msg?.sender?.id ?? msg?.senderId ?? 0);
            return senderId === activeUserId || Number(msg?.practicienId) === activeEntityId;
          });
          const toPract = (toPractRes?.data || []);
          list = [...toAdmin, ...toPract];
        } else if (active.type === 'ADMIN') {
          const res = await messagesAPI.thread({ destType: 'ADMIN', adminId: Number(active.id), take: 200 });
          list = res?.data || [];
        }

        // normalize and sort
        list = (list || []).filter(Boolean).sort((a, b) => new Date(a.dateEnvoi) - new Date(b.dateEnvoi));
         setMessages(list);
      } finally {
        setLoadingThread(false);
        inputRef.current?.focus();
      }
    })();
  }, [active?.id, active?.type, me?.id]);

  // Scroll vers le bas quand les messages changent
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  async function send() {
    const text = contenu.trim();
    if (!text || !active || !me?.id) return;

    const tempId = `tmp_${uuid()}`;
    let threadKey;
    
    if (active.type === 'PATIENT') {
      threadKey = `p:${Number(active.id)}|r:na`;
    } else if (active.type === 'PRACTICIEN') {
      threadKey = `p:na|r:${Number(active.id)}`;
    } else if (active.type === 'ADMIN') {
      threadKey = `admin:${Number(active.id)}`;
    }
    
    const optimistic = {
      id: tempId,
      clientMessageId: tempId,
      threadKey,
      contenu: text,
      dateEnvoi: new Date().toISOString(),
      status: 'SENT',
      sender: { id: me.id, prenom: me.prenom, nom: me.nom },
    };
    setMessages((prev) => [...prev, optimistic]);
    setContenu('');

    try {
      let payload;
      
      if (active.type === 'PATIENT') {
        // Admin envoie à un patient
        payload = {
          contenu: text,
          destType: 'PATIENT',
          patientId: Number(active.id),
          clientMessageId: tempId,
        };
      } else if (active.type === 'PRACTICIEN') {
        // Admin envoie à un praticien
        payload = {
          contenu: text,
          destType: 'PRACTICIEN',
          practicienId: Number(active.id),
          clientMessageId: tempId,
        };
      } else if (active.type === 'ADMIN') {
        // Admin envoie à un autre admin
        payload = {
          contenu: text,
          destType: 'ADMIN',
          adminId: Number(active.id),
          clientMessageId: tempId,
        };
      }

      const res = await messagesAPI.create(payload);
      const saved = res.data;
      setMessages((prev) => prev.map((m) => (m.clientMessageId === tempId ? saved : m)));
    } catch {
      setMessages((prev) => prev.map((m) => (m.clientMessageId === tempId ? { ...m, status: 'ERROR' } : m)));
    }
  }

  function handleInput(e) {
    setContenu(e.target.value);
    if (!ready || !threadKey) return;
    emitTypingStart();
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTypingStop(), 700);
  }

  function Bubble({ m }) {
    const mine = String(m?.sender?.id) === String(me?.id);
    const statusColors = {
      SENT: 'text-green-400',
      DELIVERED: 'text-green-500',
      READ: 'text-emerald-500',
      ERROR: 'text-red-400'
    };

    return (
      <div className={classNames('flex gap-3 items-end mb-4', mine ? 'flex-row-reverse' : 'flex-row')}>
        <div className={classNames(
          'h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0',
          mine ? 'bg-gradient-to-br from-emerald-500 to-green-600 text-white' : 'bg-gradient-to-br from-teal-500 to-teal-600 text-white'
        )}>
          {mine ? (me?.prenom?.[0] || 'A') : (m?.sender?.prenom?.[0] || (active?.type === 'PATIENT' ? 'P' : 'R'))}
        </div>
        <div className="flex flex-col gap-1 max-w-[70%]">
          <div className={classNames(
            'rounded-2xl px-4 py-3 shadow-sm',
            mine ? bubbleMine : bubbleOther
          )}>
            <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{m.contenu}</div>
          </div>
          <div className={classNames('flex items-center gap-2 text-xs px-2', mine ? 'flex-row-reverse' : '')}>
            <span className={`${textMuted}`}>{new Date(m.dateEnvoi).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
            {mine && (
              <span className={classNames('flex items-center', statusColors[m.status] || 'text-gray-400')}>
                {m.status === 'SENT' && '✓'}
                {m.status === 'DELIVERED' && '✓✓'}
                {m.status === 'READ' && '✓✓'}
                {m.status === 'ERROR' && '✗'}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  const filteredList = useMemo(() => {
    const source = tab === 'patients' ? patients : (tab === 'practiciens' ? practs : patients); // patients contient aussi les admins
    if (!searchTerm.trim()) return source;
    
    return source.filter((item) => {
      const user = item?.utilisateur || {};
      const fullName = `${user?.prenom || ''} ${user?.nom || ''}`.toLowerCase();
      const email = (user?.email || '').toLowerCase();
      const search = searchTerm.toLowerCase();
      
      return fullName.includes(search) || email.includes(search);
    });
  }, [searchTerm, patients, practs, tab]);

  return (
    <div className={`min-h-screen p-4 md:p-6 ${pageBg}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className={`text-3xl font-bold mb-2 ${isDarkMode ? 'bg-gradient-to-r from-emerald-300 to-emerald-200 bg-clip-text text-transparent' : 'bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent'}`}>
            Messagerie Administrative
          </h1>
          <p className={`${textMuted} max-w-2xl mx-auto`}>
            Communiquez avec les patients et praticiens de manière sécurisée et professionnelle
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <div className={panelBg}>
              {/* Sidebar Header */}
              <div className={`${headerBg} p-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex gap-2 w-full">
                    <button
                      className={classNames(
                        'flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-all',
                        tab === 'patients'
                          ? 'bg-white text-emerald-600 shadow-lg'
                          : 'bg-white/20 backdrop-blur text-white hover:bg-white/30'
                      )}
                      onClick={() => setTab('patients')}
                    >
                      Patients
                    </button>
                    <button
                      className={classNames(
                        'flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-all',
                        tab === 'practiciens'
                          ? 'bg-white text-emerald-600 shadow-lg'
                          : 'bg-white/20 backdrop-blur text-white hover:bg-white/30'
                      )}
                      onClick={() => setTab('practiciens')}
                    >
                      Praticiens
                    </button>
                    <button
                      className={classNames(
                        'flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-all',
                        tab === 'admins'
                          ? 'bg-white text-emerald-600 shadow-lg'
                          : 'bg-white/20 backdrop-blur text-white hover:bg-white/30'
                      )}
                      onClick={() => setTab('admins')}
                    >
                      Admins
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-lg">Conversations</h2>
                    <p className="text-sm text-white/90">
                      { (tab === 'patients' ? patients.length : (tab === 'practiciens' ? practs.length : patients.length)) } {tab === 'patients' ? 'patient(s)' : tab === 'practiciens' ? 'praticien(s)' : 'admin(s)'}
                    </p>
                  </div>
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center backdrop-blur">
                    <span className="text-sm font-semibold">{ (tab === 'patients' ? patients.length : (tab === 'practiciens' ? practs.length : patients.length)) }</span>
                  </div>
                </div>
              </div>

              {/* Search */}
              <div className={`p-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder={`Rechercher un ${tab.slice(0, -1)}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`w-full pl-10 pr-4 py-2 rounded-xl ${inputBg} ${inputBorder} transition-all`}
                  />
                  <div className="absolute left-3 top-2.5 text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Contacts List */}
              <div className={`max-h-[calc(100vh-320px)] overflow-y-auto ${isDarkMode ? 'bg-transparent' : ''}`}>
                <ul className={classNames('divide-y', isDarkMode ? 'divide-gray-700' : 'divide-gray-100')}>
                  {loadingList && (
                    <li className="p-8 text-center">
                      <div className={`animate-spin rounded-full h-8 w-8 border-4 ${isDarkMode ? 'border-gray-600 border-t-emerald-500' : 'border-green-200 border-t-green-500'} mx-auto`}></div>
                      <p className={`${textMuted} text-sm mt-2`}>Chargement...</p>
                    </li>
                  )}
                  {!loadingList && (tab === 'patients' ? patients : tab === 'practiciens' ? practs : patients).map((item) => {
                    const u = item?.utilisateur || {};
                    const type = tab === 'patients' ? 'PATIENT' : (tab === 'practiciens' ? 'PRACTICIEN' : 'ADMIN');
                    const selected = active && active.type === type && active.id === item.id;

                    return (
                      <li
                        key={`${tab}:${item.id}`}
                        onClick={() => setActive({ type, id: item.id, utilisateur: u })}
                        className={classNames(
                          'p-4 cursor-pointer transition-all duration-200 border-l-4',
                          selected
                            ? (isDarkMode ? 'bg-gray-800/50 border-emerald-500 shadow-sm' : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-500 shadow-sm')
                            : classNames('border-transparent', listItemHover)
                        )}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className={classNames(
                            'h-12 w-12 rounded-full flex items-center justify-center font-semibold text-white shadow-md',
                            selected ? 'bg-gradient-to-br from-green-500 to-emerald-600' : 'bg-gradient-to-br from-teal-500 to-teal-600'
                          )}>
                            {(u?.prenom?.[0] || (type === 'PATIENT' ? 'P' : type === 'PRACTICIEN' ? 'R' : 'A')) + (u?.nom?.[0] || '')}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`font-semibold truncate ${textPrimary}`}>
                              {u?.prenom} {u?.nom}
                            </div>
                            <div className={`text-xs ${textMuted} flex items-center gap-1 mt-1`}>
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                              <span className="truncate">{u?.email}</span>
                            </div>
                          </div>
                        </div>
                        <span className={classNames(
                          'text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap inline-block',
                          type === 'PATIENT'
                            ? (isDarkMode ? 'bg-green-800 text-green-200 border border-green-700' : 'bg-green-100 text-green-700 border border-green-200')
                            : type === 'PRACTICIEN'
                              ? (isDarkMode ? 'bg-teal-800 text-teal-200 border border-teal-700' : 'bg-teal-100 text-teal-700 border border-teal-200')
                              : (isDarkMode ? 'bg-purple-800 text-purple-200 border border-purple-700' : 'bg-purple-100 text-purple-700 border border-purple-200')
                        )}>
                          {type === 'PATIENT' ? '👤 Patient' : type === 'PRACTICIEN' ? '👨‍⚕️ Praticien' : '🛡️ Admin'}
                        </span>
                      </li>
                    );
                  })}
                  {!loadingList && !(tab === 'patients' ? patients : tab === 'practiciens' ? practs : patients).length && (
                    <li className="p-8 text-center">
                      <div className={`${textMuted} mb-3`}>
                        <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <p className={`${textMuted} text-sm font-medium`}>
                        {searchTerm ? 'Aucun contact trouvé' : `Aucun ${tab.slice(0, -1)}`}
                      </p>
                      <p className="text-gray-400 text-xs mt-1">
                        {searchTerm ? 'Essayez avec un autre nom' : `Les ${tab} apparaîtront ici`}
                      </p>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </aside>

          {/* Chat Area */}
          <section className="lg:col-span-3">
            <div className={classNames('overflow-hidden h-[calc(100vh-200px)] flex flex-col', isDarkMode ? 'rounded-2xl border border-gray-700' : 'rounded-2xl border border-gray-200 shadow-xl')}>
              {/* Chat Header */}
              <div className={classNames('p-5 border-b', headerBg)}>
                {active ? (
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-full bg-white/10 backdrop-blur flex items-center justify-center font-bold flex-shrink-0 text-lg">
                      {(active.utilisateur?.prenom?.[0] || (active.type === 'PATIENT' ? 'P' : 'R')) + (active.utilisateur?.nom?.[0] || '')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <h3 className={`text-xl font-bold truncate ${textPrimary}`}>
                          {active.utilisateur?.prenom} {active.utilisateur?.nom}
                        </h3>
                        {typing && (
                          <span className="flex items-center gap-2 text-sm bg-white/10 backdrop-blur px-3 py-1 rounded-full">
                            <span className="flex space-x-1">
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce"></span>
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
                            </span>
                            écrit...
                          </span>
                        )}
                      </div>
                      <p className={`text-sm opacity-90 flex items-center gap-2 mt-1 ${textMuted}`}>
                        <span className={`h-2 w-2 rounded-full ${isDarkMode ? 'bg-emerald-400' : 'bg-green-300'} animate-pulse`}></span>
                        {active.type === 'PATIENT' ? 'Patient' : active.type === 'PRACTICIEN' ? 'Praticien' : 'Admin'} • Communication active
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <div className="text-white/80 mb-3">
                      <svg className="w-14 h-14 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold mb-1">Sélectionnez une conversation</h3>
                    <p className={`text-sm ${textMuted}`}>Choisissez un contact dans la liste pour commencer</p>
                  </div>
                )}
              </div>

              {/* Messages Area */}
              <div 
                ref={listRef} 
                className={classNames('flex-1 overflow-y-auto p-6', isDarkMode ? 'bg-gradient-to-b from-gray-900 to-gray-800' : 'bg-gradient-to-b from-white to-green-50/20')}
                style={{ 
                  backgroundImage: isDarkMode ? 'none' : 'radial-gradient(circle at 1px 1px, rgb(203 213 225 / 0.15) 1px, transparent 0)',
                  backgroundSize: isDarkMode ? undefined : '40px 40px'
                }}
              >
                {loadingThread && (
                  <div className="flex justify-center items-center py-12">
                    <div className={`animate-spin rounded-full h-10 w-10 border-4 ${isDarkMode ? 'border-gray-700 border-t-emerald-500' : 'border-green-200 border-t-green-500'}`}></div>
                  </div>
                )}
                {!loadingThread && messages.map((m) => <Bubble key={m.id} m={m} />)}
                {!loadingThread && !messages.length && active && (
                  <div className="text-center py-16">
                    <div className="text-gray-300 mb-4">
                      <svg className="w-20 h-20 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <p className={`${textMuted} font-medium mb-1`}>Aucun message pour le moment</p>
                    <p className={`${textMuted} text-sm`}>Commencez la conversation avec {active.type === 'PATIENT' ? 'ce patient' : active.type === 'PRACTICIEN' ? 'ce praticien' : 'cet admin'}</p>
                  </div>
                )}
              </div>

              {/* Message Input */}
              {active && (
                <div className={classNames('p-5 border-t', inputPanelBg)}>
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <textarea
                        ref={inputRef}
                        rows="2"
                        className={`w-full rounded-xl px-4 py-3 focus:outline-none resize-none transition-all ${inputBg} ${inputBorder}`}
                        placeholder="Tapez votre message... (Entrée pour envoyer)"
                        value={contenu}
                        onChange={handleInput}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            send();
                          }
                        }}
                      />
                    </div>
                    <button
                      className={classNames(
                        'px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 shadow-lg',
                        contenu.trim()
                          ? sendBtnActive
                          : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      )}
                      onClick={send}
                      disabled={!contenu.trim()}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      Envoyer
                    </button>
                  </div>
                  <p className={`text-xs mt-3 text-center ${textMuted}`}>
                    <svg className="w-3 h-3 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Messages cryptés et conformes aux normes de confidentialité médicale
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}