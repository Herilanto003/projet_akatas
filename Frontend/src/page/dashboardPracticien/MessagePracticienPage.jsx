import { useEffect, useMemo, useRef, useState } from 'react';
import {
  usersAPI,
  practiciensAPI,
  rendezVousAPI,
  messagesAPI,
} from '../../services/api';
import { useMessagesSocket } from '../../hooks/useMessagesSocket';
import { v4 as uuid } from 'uuid';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001';
const ELIGIBLE_STATUTS = new Set(['PLANIFIEE', 'OUVERTE']);

function classNames(...xs) {
  return xs.filter(Boolean).join(' ');
}

export default function MessagePracticienPage({ isDarkMode = false }) {
  const [me, setMe] = useState(null);
  const [mePracticien, setMePracticien] = useState(null);
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [contenu, setContenu] = useState('');
  const [typing, setTyping] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);

  // Theme helpers (visual-only)
  const rootClass = isDarkMode
    ? 'min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 p-4 md:p-6 text-gray-100'
    : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 p-4 md:p-6';

  const panelClass = isDarkMode
    ? 'bg-gray-800 rounded-2xl shadow-xl border border-gray-700 overflow-hidden'
    : 'bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden';

  const highlightPanelClass = isDarkMode
    ? 'p-4 border-b border-gray-700 bg-gradient-to-r from-green-700 to-emerald-700 text-white'
    : 'p-4 border-b border-gray-200 bg-gradient-to-r from-green-500 to-emerald-600 text-white';

  const inputClass = isDarkMode
    ? 'w-full pl-10 pr-4 py-2 border-2 border-gray-700 rounded-xl focus:ring-2 focus:ring-green-400 focus:border-green-400 bg-gray-900 text-gray-100 transition-all'
    : 'w-full pl-10 pr-4 py-2 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-green-400 focus:border-green-400 bg-gray-50 transition-all';

  const threadItemClass = (selected) => isDarkMode
    ? `p-4 cursor-pointer transition-all duration-200 border-l-4 ${selected ? 'bg-gray-900 border-green-600 shadow-sm' : 'border-transparent hover:bg-gray-800'}`
    : `p-4 cursor-pointer transition-all duration-200 border-l-4 ${selected ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-500 shadow-sm' : 'border-transparent hover:bg-gray-50'}`;

  const threadBadgeClass = (eligible) => isDarkMode
    ? `text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap inline-block ${eligible ? 'bg-green-800 text-green-200 border border-green-700' : 'bg-amber-800 text-amber-200 border border-amber-700'}`
    : (eligible ? 'text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap inline-block bg-green-100 text-green-700 border border-green-200' : 'text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap inline-block bg-amber-100 text-amber-700 border border-amber-200');

  const chatPanelClass = panelClass + ' h-[calc(100vh-200px)] flex flex-col';

  const chatHeaderClass = isDarkMode ? 'p-5 border-b border-gray-700 bg-gradient-to-r from-green-700 to-emerald-700 text-white' : 'p-5 border-b border-gray-200 bg-gradient-to-r from-green-500 to-emerald-600 text-white';

  const btnPrimary = isDarkMode ? 'bg-emerald-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 flex items-center gap-2' : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-200 flex items-center gap-2';
  const btnDisabled = 'bg-gray-200 text-gray-400 cursor-not-allowed';
  const textareaBase = isDarkMode ? 'w-full rounded-xl border-2 px-4 py-3 focus:outline-none focus:ring-4 resize-none transition-all bg-slate-800 border-gray-700 text-slate-100 placeholder-slate-400' : 'w-full rounded-xl border-2 px-4 py-3 focus:outline-none focus:ring-4 resize-none transition-all bg-white border-gray-200 text-gray-800 placeholder-gray-400';
  const messageAreaStyleLight = {
    backgroundImage: 'radial-gradient(circle at 1px 1px, rgb(203 213 225 / 0.15) 1px, transparent 0)',
    backgroundSize: '40px 40px'
  };
  const messageAreaStyleDark = {
    backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.03) 1px, transparent 0)',
    backgroundSize: '40px 40px'
  };

  useEffect(() => {
    (async () => {
      const profile = await usersAPI.getProfile();
      setMe(profile?.data || profile);

      const mine = await practiciensAPI.getMe().catch(() => null);
      setMePracticien(mine?.data || mine);

      const rdvsResp = await rendezVousAPI.getByPracticien((mine?.data?.id || mine?.id));
      const rdvs = (rdvsResp?.data || rdvsResp || []).filter(Boolean);

      const byPatient = new Map();
      for (const r of rdvs) {
        const eligible =
          ELIGIBLE_STATUTS.has(String(r.statut || '').toUpperCase()) ||
          (r.dateheure && new Date(r.dateheure).getTime() >= Date.now());
        const prev = byPatient.get(r.patientId);
        if (!prev || new Date(r.dateheure) > new Date(prev.lastRdv?.dateheure)) {
          byPatient.set(r.patientId, { lastRdv: r, eligible });
        } else if (eligible) {
          byPatient.set(r.patientId, { ...prev, eligible: true });
        }
      }

      const items = [];
      for (const [patientId, info] of byPatient.entries()) {
        const last = info.lastRdv;
        const patientUser = last?.patient?.utilisateur || {};
        const patientPhoto = last?.patient?.photo || null;
        const practicienId = (mine?.data?.id ?? mine?.id);
        const threadKey = `p:${Number(patientId)}|r:${Number(practicienId)}`;

        items.push({
          patientId,
          patient: { utilisateur: { ...patientUser, photo: patientPhoto } },
          lastRdv: last,
          eligible: !!info.eligible,
          threadKey,
        });
      }

      // Ajouter le fil support Administration
      items.unshift({
        type: 'ADMIN',
        patientId: null,
        patient: { utilisateur: { prenom: 'Support', nom: 'Administration' }, photo: null },
        lastRdv: null,
        eligible: true,
        threadKey: 'admin:all',
      });

      items.sort((a, b) => new Date(b.lastRdv?.dateheure || 0) - new Date(a.lastRdv?.dateheure || 0));
      setThreads(items);
      if (items.length) setActive(items[0]);
    })();
  }, []);

  const socketHook = useMessagesSocket({
    apiOrigin: API_ORIGIN,
    currentUser: me,
    threadKey: active?.threadKey,
    onNew: (msg) => {
      if (msg.threadKey === active?.threadKey) {
        setMessages((prev) => [...prev, msg]);
      }
    },
    onTyping: ({ typing }) => setTyping(!!typing),
    onDelivered: ({ messageId }) =>
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status: 'DELIVERED' } : m))),
    onRead: ({ messageId }) =>
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status: 'READ', readAt: new Date().toISOString() } : m))),
  });

  const { ready, emitTypingStart, emitTypingStop } = socketHook;

  useEffect(() => {
    (async () => {
      if (!active?.eligible) {
        setMessages([]);
        return;
      }
      setLoadingThread(true);
      try {
        let list = [];

        // If the active thread is the ADMIN support thread, also include admin messages
        if (active?.type === 'ADMIN' || active?.threadKey === 'admin:all') {
          const [toAdminRes, toPractRes] = await Promise.all([
            messagesAPI.thread({ destType: 'ADMIN', take: 200 }),
            messagesAPI.thread({ destType: 'PRACTICIEN', practicienId: mePracticien?.id, take: 200 }),
          ]);

          const toAdmin = (toAdminRes?.data || []).filter(Boolean);
          const toPract = (toPractRes?.data || []).filter(Boolean);
          list = [...toAdmin, ...toPract];
        } else {
          // Conversation patient <-> practicien
          const patientId = active?.patientId;
          const practicienId = mePracticien?.id;
          const res = await messagesAPI.thread({
            destType: 'PATIENT',
            patientId: Number(patientId),
            practicienId: Number(practicienId),
            take: 200,
          });
          list = res?.data || [];
        }

        // ensure chronological order and reverse to have newest at the end
        list = (list || []).filter(Boolean).sort((a, b) => new Date(a.dateEnvoi) - new Date(b.dateEnvoi));
        setMessages(list.reverse());
      } finally {
        setLoadingThread(false);
        inputRef.current?.focus();
      }
    })();
  }, [active?.threadKey, active?.eligible, mePracticien?.id]);

  // Scroll vers le bas quand les messages changent
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  // Filtrer les threads par recherche
  const filteredThreads = useMemo(() => {
    if (!searchTerm) return threads;
    return threads.filter(thread => {
      const user = thread.patient?.utilisateur;
      const fullName = `${user?.prenom || ''} ${user?.nom || ''}`.toLowerCase();
      return fullName.includes(searchTerm.toLowerCase());
    });
  }, [threads, searchTerm]);

  async function send() {
    const text = contenu.trim();
    if (!text || !active?.eligible) return;

    const tempId = `tmp_${uuid()}`;
    const optimistic = {
      id: tempId,
      clientMessageId: tempId,
      threadKey: active.threadKey,
      contenu: text,
      dateEnvoi: new Date().toISOString(),
      status: 'SENT',
      sender: { 
        id: me.id, 
        prenom: me.prenom, 
        nom: me.nom, 
        photo: mePracticien?.photo || null // Ajoute la photo du praticien connecté
      },
    };
    setMessages((prev) => [...prev, optimistic]);
    setContenu('');

    try {
      const payload = active?.type === 'ADMIN' || active?.threadKey === 'admin:all'
        ? { contenu: text, destType: 'ADMIN', clientMessageId: tempId }
        : { contenu: text, destType: 'PATIENT', patientId: Number(active?.patientId), practicienId: Number(mePracticien?.id), clientMessageId: tempId };
      const res = await messagesAPI.create(payload);
      const saved = res.data;
      setMessages((prev) => prev.map((m) => (m.clientMessageId === tempId ? saved : m)));
    } catch {
      setMessages((prev) => prev.map((m) => (m.clientMessageId === tempId ? { ...m, status: 'ERROR' } : m)));
    }
  }

  function handleInput(e) {
    setContenu(e.target.value);
    if (!ready || !active?.eligible) return;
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

    console.log('Bubble message:', m);

    const mineAvatarClass = 'h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0';
    const mineBubbleClass = 'rounded-2xl px-4 py-3 shadow-sm bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-br-sm';
    const incomingBubbleClass = isDarkMode
      ? 'rounded-2xl px-4 py-3 shadow-sm bg-slate-700 text-slate-100 border border-gray-700 rounded-bl-sm'
      : 'rounded-2xl px-4 py-3 shadow-sm bg-white text-gray-800 border border-gray-200 rounded-bl-sm';

    const tsTextClass = isDarkMode ? 'text-slate-300' : 'text-gray-500';

    return (
      <div className={classNames('flex gap-3 items-end mb-4', mine ? 'flex-row-reverse' : 'flex-row')}>
        <div className={classNames(mineAvatarClass,
          mine ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white' : 'bg-gradient-to-br from-teal-500 to-teal-600 text-white'
        )}>
          {m?.sender?.photo ? (
            <img
              src={m.sender.photo.startsWith('http') ? m.sender.photo : `${API_ORIGIN}${m.sender.photo}`}
              alt={m.sender.prenom || 'Photo'}
              className="h-8 w-8 rounded-full object-cover"
            />
          ) : (
            mine ? (me?.prenom?.[0] || 'M') : (m?.sender?.prenom?.[0] || 'P')
          )}
        </div>
        <div className="flex flex-col gap-1 max-w-[70%]">
          <div className={classNames(mine ? mineBubbleClass : incomingBubbleClass)}>
            <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{m.contenu}</div>
          </div>
          <div className={classNames('flex items-center gap-2 text-xs px-2', mine ? 'flex-row-reverse' : '')}>
            <span>{new Date(m.dateEnvoi).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
            {mine && (
              <span className={classNames('flex items-center', statusColors[m.status] || (isDarkMode ? 'text-slate-300' : 'text-gray-400'))}>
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

  return (
    <div className={rootClass}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-2">
            Messagerie Médicale
          </h1>
          <p className={isDarkMode ? 'text-gray-300 max-w-2xl mx-auto' : 'text-gray-600 max-w-2xl mx-auto'}>
            Communiquez avec vos patients de manière sécurisée et professionnelle
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <div className={panelClass}>
              {/* Sidebar Header */}
              <div className={highlightPanelClass}>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-lg">Conversations</h2>
                    <p className={isDarkMode ? 'text-green-200 text-sm' : 'text-green-100 text-sm'}>{threads.length} patient(s)</p>
                  </div>
                  <div className={isDarkMode ? 'w-8 h-8 bg-white/10 rounded-full flex items-center justify-center backdrop-blur' : 'w-8 h-8 bg-white/20 rounded-full flex items-center justify-center backdrop-blur'}>
                    <span className="text-sm font-semibold">{threads.length}</span>
                  </div>
                </div>
              </div>

              {/* Search */}
              <div className={isDarkMode ? 'p-4 border-b border-gray-700' : 'p-4 border-b border-gray-100'}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Rechercher un patient..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={inputClass}
                  />
                  <div className={isDarkMode ? 'absolute left-3 top-2.5 text-gray-400' : 'absolute left-3 top-2.5 text-gray-400'}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Threads List */}
              <div className="max-h-[calc(100vh-320px)] overflow-y-auto">
                <ul className={isDarkMode ? 'divide-y divide-gray-700' : 'divide-y divide-gray-100'}>
                  {filteredThreads.map((t) => {
                    const u = t.patient?.utilisateur || {};
                    const selected = active?.threadKey === t.threadKey;

                    return (
                      <li
                        key={t.threadKey}
                        onClick={() => setActive(t)}
                        className={threadItemClass(selected)}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className={classNames(
                            'h-12 w-12 rounded-full flex items-center justify-center font-semibold text-white shadow-md',
                            selected 
                              ? 'bg-gradient-to-br from-green-500 to-emerald-600' 
                              : 'bg-gradient-to-br from-teal-500 to-teal-600'
                          )}>
                            {u?.photo ? (
                              <img
                                src={u.photo.startsWith('http') ? u.photo : `${API_ORIGIN}${u.photo}`}
                                alt={u.prenom || 'Photo'}
                                className="h-12 w-12 rounded-full object-cover"
                              />
                            ) : (
                              (u?.prenom?.[0] || 'P') + (u?.nom?.[0] || '')
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-gray-900 truncate">
                              {u?.prenom} {u?.nom}
                            </div>
                            <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="truncate">
                                {t.lastRdv?.dateheure ? new Date(t.lastRdv.dateheure).toLocaleDateString('fr-FR') : '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className={threadBadgeClass(t.eligible)}>
                          {t.eligible ? '✓ Messagerie active' : '⏱ RDV requis'}
                        </span>
                      </li>
                    );
                  })}
                  {!filteredThreads.length && (
                    <li className="p-8 text-center">
                      <div className="text-gray-400 mb-3">
                        <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <p className="text-gray-500 text-sm font-medium">
                        {searchTerm ? 'Aucun patient trouvé' : 'Aucune conversation'}
                      </p>
                      <p className="text-gray-400 text-xs mt-1">
                        {searchTerm ? 'Essayez avec un autre nom' : 'Les conversations apparaîtront avec les RDV'}
                      </p>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </aside>

          {/* Chat Area */}
          <section className="lg:col-span-3">
            <div className={chatPanelClass}>
              {/* Chat Header */}
              <div className={chatHeaderClass}>
                {active ? (
                  <div className="flex items-center gap-4">
                    <div className={`${'h-14 w-14 rounded-full flex items-center justify-center font-bold flex-shrink-0 text-lg'} ${isDarkMode ? 'bg-white/5 backdrop-blur text-white/90' : 'bg-white/20 backdrop-blur'}`}>
                      {(active.patient?.utilisateur?.prenom?.[0] || 'P') + (active.patient?.utilisateur?.nom?.[0] || '')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <h3 className="text-xl font-bold truncate">
                          {active.patient?.utilisateur?.prenom} {active.patient?.utilisateur?.nom}
                        </h3>
                        {typing && (
                          <span className={`flex items-center gap-2 text-sm px-3 py-1 rounded-full ${isDarkMode ? 'bg-white/5 backdrop-blur text-slate-200' : 'bg-white/20 backdrop-blur'}`}>
                            <span className="flex space-x-1">
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce"></span>
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
                            </span>
                            écrit...
                          </span>
                        )}
                      </div>
                      <p className="text-sm opacity-90 flex items-center gap-2 mt-1">
                        {active.eligible ? (
                          <>
                            <span className="h-2 w-2 rounded-full bg-green-300 animate-pulse"></span>
                            Messagerie active - Communication autorisée
                          </>
                        ) : (
                          <>
                            <span className="h-2 w-2 rounded-full bg-amber-300"></span>
                            En attente de RDV valide
                          </>
                        )}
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
                    <p className="text-sm opacity-90">Choisissez un patient dans la liste pour commencer</p>
                  </div>
                )}
              </div>

              {/* Messages Area */}
              <div 
                ref={listRef} 
                className={classNames('flex-1 overflow-y-auto p-6', isDarkMode ? 'bg-slate-900/40' : 'bg-gradient-to-b from-white to-green-50/20')}
                style={isDarkMode ? messageAreaStyleDark : messageAreaStyleLight}
              >
                {loadingThread && (
                  <div className="flex justify-center items-center py-12">
                    <div className={`${isDarkMode ? 'animate-spin rounded-full h-10 w-10 border-4 border-slate-700 border-t-emerald-400' : 'animate-spin rounded-full h-10 w-10 border-4 border-green-200 border-t-green-500'}`}></div>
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
                    <p className="text-gray-500 font-medium mb-1">Aucun message pour le moment</p>
                    <p className="text-gray-400 text-sm">Commencez la conversation avec votre patient</p>
                  </div>
                )}
              </div>

              {/* Message Input */}
              {active && (
                <div className={classNames('p-5 border-t', isDarkMode ? 'border-gray-700 bg-slate-900/60' : 'border-gray-200 bg-gradient-to-r from-gray-50 to-emerald-50')}>
                  {!active?.eligible && (
                    <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <span className="font-medium">Un rendez-vous valide est requis pour activer la messagerie avec ce patient.</span>
                    </div>
                  )}
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <textarea
                        ref={inputRef}
                        rows="2"
                        className={classNames(
                          textareaBase,
                          active.eligible
                            ? (isDarkMode ? 'focus:border-emerald-400 focus:ring-emerald-900 placeholder-slate-400' : 'focus:border-green-400 focus:ring-green-100 placeholder-gray-400')
                            : (isDarkMode ? 'bg-slate-800/40 placeholder-slate-500 cursor-not-allowed' : 'bg-gray-100 placeholder-gray-300 cursor-not-allowed')
                        )}
                        placeholder={
                          active.eligible 
                            ? 'Tapez votre message... (Entrée pour envoyer)' 
                            : 'Messagerie désactivée - RDV requis'
                        }
                        value={contenu}
                        onChange={handleInput}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            send();
                          }
                        }}
                        disabled={!active?.eligible}
                      />
                    </div>
                    <button
                      className={classNames(
                        'transition-all duration-200 flex items-center gap-2 shadow-lg',
                        contenu.trim() && active?.eligible ? btnPrimary : btnDisabled
                      )}
                      onClick={send}
                      disabled={!contenu.trim() || !active?.eligible}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      Envoyer
                    </button>
                  </div>
                  {active.eligible && (
                    <p className="text-xs text-gray-500 mt-3 text-center flex items-center justify-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      Messages cryptés et conformes aux normes de confidentialité médicale
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
      
      
    </div>
  );
}