import { useEffect, useMemo, useRef, useState } from 'react';
import {
  usersAPI,
  patientsAPI,
  rendezVousAPI,
  practiciensAPI,
  messagesAPI,
} from '../../services/api';
import { useMessagesSocket } from '../../hooks/useMessagesSocket';
import { v4 as uuid } from 'uuid';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001';
const ELIGIBLE_STATUTS = new Set(['PLANIFIEE', 'OUVERTE']);

function classNames(...xs) {
  return xs.filter(Boolean).join(' ');
}

/** Construit une URL photo exploitable */
function getPhotoUrl(photo) {
  if (!photo) return null;
  if (/^https?:\/\//i.test(photo)) return photo; // URL absolue
  if (photo.startsWith('/uploads/')) return `${API_ORIGIN}${photo}`; // chemin déjà correct
  return `${API_ORIGIN}/uploads/${photo}`; // nom de fichier seul
}

/** Petit composant avatar : photo si dispo, sinon initiales */
function Avatar({ name = '', photo, size = 40, className = '' }) {
  const url = getPhotoUrl(photo);
  const initials =
    (name || '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'U';

  if (url) {
    return (
      <img
        src={url}
        alt={name || 'avatar'}
        className={classNames('rounded-full object-cover', className)}
        style={{ width: size, height: size }}
        onError={(e) => {
          // si l’image casse on masque et on laisse le fallback ci-dessous
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  return (
    <div
      className={classNames(
        'rounded-full flex items-center justify-center font-semibold text-white',
        className
      )}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg,#22c55e,#059669)',
      }}
      aria-label={name || 'avatar'}
      title={name || 'avatar'}
    >
      {initials}
    </div>
  );
}

export default function MessagePatientPage({ isDarkMode = false }) {
  const [me, setMe] = useState(null);              // utilisateur (utilisateur.*
  const [mePatient, setMePatient] = useState(null); // patient (inclut .photo)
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

  // charge profils + patient + rdv + liste de praticiens liés
  useEffect(() => {
    (async () => {
      const profile = await usersAPI.getProfile();
      setMe(profile?.data || profile);

      const p = await patientsAPI.getMe().catch(() => null);
      setMePatient(p?.data || p);

      const rdvsResp = await rendezVousAPI.getByUser(profile?.data?.id || profile?.id);
      const rdvs = (rdvsResp?.data || rdvsResp || []).filter(Boolean);

      // Charger la liste publique/select des praticiens une seule fois
      const selectListResp = await practiciensAPI.getSelectList().catch(() => ({ data: [] }));
      const selectList = selectListResp?.data || selectListResp || [];
      const byId = new Map(selectList.map((x) => [Number(x.id), x]));

      const byPract = new Map();
      for (const r of rdvs) {
        const eligible =
          ELIGIBLE_STATUTS.has(String(r.statut || '').toUpperCase()) ||
          (r.dateheure && new Date(r.dateheure).getTime() >= Date.now());
        const prev = byPract.get(r.practicienId);
        if (!prev || new Date(r.dateheure) > new Date(prev.lastRdv?.dateheure)) {
          byPract.set(r.practicienId, { lastRdv: r, eligible });
        } else if (eligible) {
          byPract.set(r.practicienId, { ...prev, eligible: true });
        }
      }

      const items = [];
      for (const [practicienId, info] of byPract.entries()) {
        const sel = byId.get(Number(practicienId)) || {};
        const pract = {
          id: Number(practicienId),
          photo: sel.photo || null,
          specialite: sel.specialite || '',
          utilisateur: { prenom: sel.prenom || sel.utilisateur?.prenom || '', nom: sel.nom || sel.utilisateur?.nom || '' },
        };
        const patientId = (p?.data?.id ?? p?.id);
        const threadKey = `p:${Number(patientId)}|r:${Number(practicienId)}`;

        items.push({
          practicienId,
          practicien: {
            ...pract,
          },
          lastRdv: info.lastRdv,
          eligible: !!info.eligible,
          threadKey,
        });
      }

      // Ajouter un fil support Administration
      items.unshift({
        type: 'ADMIN',
        practicienId: null,
        practicien: { utilisateur: { prenom: 'Support', nom: 'Administration' }, photo: null },
        lastRdv: null,
        eligible: true,
        threadKey: 'admin:all',
      });

      items.sort(
        (a, b) =>
          new Date(b.lastRdv?.dateheure || 0) - new Date(a.lastRdv?.dateheure || 0)
      );
      setThreads(items);
      if (items.length) setActive(items[0]);
    })();
  }, []);

  // normalise un message en injectant les photos côté sender
  function normalizeMsgWithPhotos(m) {
    if (!m) return m;
    const mine = String(m?.sender?.id) === String(me?.id);
    const peerUser = active?.practicien?.utilisateur || {};
    const practicienPhoto = active?.practicien?.photo || peerUser?.photo || null;
    const myFullName = `${me?.prenom || ''} ${me?.nom || ''}`.trim();
    const peerFullName = `Dr. ${peerUser?.prenom || ''} ${peerUser?.nom || ''}`.trim();

    return {
      ...m,
      sender: {
        ...m.sender,
        name: mine ? myFullName : peerFullName,
        photo: mine ? mePatient?.photo || null : practicienPhoto,
      },
    };
  }

  // socket
  const socketHook = useMessagesSocket({
    apiOrigin: API_ORIGIN,
    currentUser: me,
    threadKey: active?.threadKey,
    onNew: (msg) => {
      // Affiche en live les messages :
      // - dont le threadKey correspond au fil actif
      // - OU les messages admin->patient ciblant ce patient
      // - OU les messages praticien/admin pertinents pour la conversation actuelle
      const threadMatch = msg.threadKey === active?.threadKey;
      const destType = String(msg?.destType || '').toUpperCase();
      const msgPatientId = msg?.patientId ? Number(msg.patientId) : null;
      const msgPractId = msg?.practicienId ? Number(msg.practicienId) : null;
      const myPatientId = mePatient?.id ? Number(mePatient.id) : null;
      const senderId = Number(msg?.sender?.id ?? msg?.senderId ?? 0);

      const adminToMe = destType === 'PATIENT' && myPatientId && msgPatientId === myPatientId;
      const practConversation =
        destType === 'PRACTICIEN' && myPatientId && (msgPatientId === myPatientId || msgPractId === Number(active?.practicienId));

      if (threadMatch || adminToMe || practConversation) {
        setMessages((prev) => [...prev, normalizeMsgWithPhotos(msg)]);
      }
    },
    onTyping: ({ typing }) => setTyping(!!typing),
    onDelivered: ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status: 'DELIVERED' } : m))
      );
    },
    onRead: ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, status: 'READ', readAt: new Date().toISOString() } : m
        )
      );
    },
  });

  const { ready, emitTypingStart, emitTypingStop } = socketHook;

  // charge l’historique quand le fil change
  useEffect(() => {
    (async () => {
      if (!active?.eligible) {
        setMessages([]);
        return;
      }
      setLoadingThread(true);
      try {
        let list = [];

        const myPatientId = mePatient?.id ? Number(mePatient.id) : null;

        if (!myPatientId) {
          list = [];
        } else if (active?.type === 'ADMIN' || active?.threadKey === 'admin:all') {
          // charger les messages patient->admin ET admin->patient (ciblés)
          const [toAdminRes, toPatientRes] = await Promise.all([
            messagesAPI.thread({ destType: 'ADMIN', take: 200 }), // patient -> admin (global)
            messagesAPI.thread({ destType: 'PATIENT', patientId: myPatientId, take: 200 }), // admin -> patient (ciblé)
          ]);

          const toAdmin = (toAdminRes?.data || []).filter((m) => {
            // tolerant extraction of sender/patient ids
            const senderId = Number(m?.sender?.id ?? m?.senderId ?? m?.userId ?? 0);
            const patientId = Number(m?.patientId ?? m?.toPatientId ?? 0);
            return (patientId && patientId === myPatientId) || (senderId && senderId === myPatientId);
          });

          const toPatient = (toPatientRes?.data || []);
          list = [...toAdmin, ...toPatient];
        } else {
          // Conversation patient <-> praticien
          const patientId = myPatientId;
          const practicienId = active?.practicienId ? Number(active.practicienId) : null;
          const res = await messagesAPI.thread({
            destType: 'PRACTICIEN',
            patientId: Number(patientId),
            practicienId: Number(practicienId),
            take: 200,
          });
          list = res?.data || [];
        }

        list = list.map(normalizeMsgWithPhotos).filter(Boolean)
          .sort((a, b) => new Date(a.dateEnvoi) - new Date(b.dateEnvoi));

        setMessages(list.reverse());
      } finally {
        setLoadingThread(false);
        inputRef.current?.focus();
      }
    })();
  }, [active?.threadKey, active?.eligible, mePatient?.id]);

  // autoscroll
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  // Theme helpers
  const pageBg = isDarkMode ? 'bg-slate-900' : 'bg-gradient-to-br from-green-50 via-white to-emerald-50';
  const pageText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const panelBg = isDarkMode ? 'bg-slate-800' : 'bg-white';
  const panelBorder = isDarkMode ? 'border-slate-700' : 'border-gray-200';
  const headerGradient = isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white';
  const inputBg = isDarkMode ? 'bg-slate-700 text-slate-100 border-slate-600 placeholder-slate-400' : 'bg-gray-50 text-gray-900 border-gray-200 placeholder-gray-400';
  const itemHover = isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-gray-50';
  const selectedBg = isDarkMode ? 'bg-slate-700 border-slate-500 shadow-sm' : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-500 shadow-sm';

  // recherche dans la liste des praticiens
  const filteredThreads = useMemo(() => {
    if (!searchTerm) return threads;
    return threads.filter((thread) => {
      const user = thread.practicien?.utilisateur;
      const fullName = `${user?.prenom || ''} ${user?.nom || ''}`.toLowerCase();
      return fullName.includes(searchTerm.toLowerCase());
    });
  }, [threads, searchTerm]);

  // envoi de message (optimiste + normalisation photo)
  async function send() {
    const text = contenu.trim();
    if (!text || !active || !me?.id || !mePatient?.id) return;

    const tempId = `tmp_${uuid()}`;
    // optimistic
    const optimistic = {
      id: tempId,
      clientMessageId: tempId,
      threadKey: active?.threadKey || `p:${mePatient.id}`,
      contenu: text,
      dateEnvoi: new Date().toISOString(),
      status: 'SENT',
      sender: { id: me.id, prenom: me.prenom, nom: me.nom },
    };
    setMessages((prev) => [...prev, optimistic]);
    setContenu('');

    try {
      // patient envoie TO admin
      const payload = {
        contenu: text,
        destType: 'ADMIN',
        patientId: Number(mePatient.id),
        clientMessageId: tempId,
      };

      const res = await messagesAPI.create(payload);
      const saved = res.data;
      setMessages((prev) => prev.map((m) => (m.clientMessageId === tempId ? saved : m)));
    } catch (e) {
      setMessages((prev) => prev.map((m) => (m.clientMessageId === tempId ? { ...m, status: 'ERROR' } : m)));
      console.error('send error', e);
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
      ERROR: 'text-red-400',
    };

    const name =
      m?.sender?.name ||
      `${m?.sender?.prenom || ''} ${m?.sender?.nom || ''}`.trim();
    const photo = m?.sender?.photo;

    const mineBubbleClass = 'rounded-2xl px-4 py-3 shadow-sm bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-br-sm';
    const incomingBubbleClass = isDarkMode
      ? 'rounded-2xl px-4 py-3 shadow-sm bg-slate-700 text-slate-100 border border-gray-700 rounded-bl-sm'
      : 'rounded-2xl px-4 py-3 shadow-sm bg-white text-gray-800 border border-gray-200 rounded-bl-sm';

    const tsClass = isDarkMode ? 'text-slate-300' : 'text-gray-500';

    return (
      <div className={classNames('flex gap-3 items-end mb-4', mine ? 'flex-row-reverse' : 'flex-row')}>
        <Avatar name={name} photo={photo} size={32} className={isDarkMode ? 'ring-1 ring-slate-700' : ''} />
        <div className="flex flex-col gap-1 max-w-[70%]">
          <div className={classNames(mine ? mineBubbleClass : incomingBubbleClass)}>
            <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{m.contenu}</div>
          </div>
          <div className={classNames('flex items-center gap-2 text-xs px-2', mine ? 'flex-row-reverse' : '')}>
            <span className={tsClass}>
              {new Date(m.dateEnvoi).toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
            {mine && (
              <span
                className={classNames('flex items-center', statusColors[m.status] || (isDarkMode ? 'text-slate-300' : 'text-gray-400'))}
                title={m.status}
              >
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
    <div className={`min-h-screen p-4 md:p-6 ${pageBg} ${pageText}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className={`text-3xl font-bold mb-2 ${isDarkMode ? 'bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent' : 'bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent'}`}>
            Messagerie Patient
          </h1>
          <p className={`max-w-2xl mx-auto ${isDarkMode ? 'text-slate-300' : 'text-gray-600'}`}>
            Communiquez avec vos praticiens de manière sécurisée et confidentielle
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <div className={`${panelBg} rounded-2xl shadow-xl border ${panelBorder} overflow-hidden`}>
              {/* Sidebar Header */}
              <div className={`p-4 border-b ${isDarkMode ? 'border-slate-700' : 'border-gray-100'} ${headerGradient}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={`${me?.prenom || ''} ${me?.nom || ''}`}
                      photo={mePatient?.photo}
                      size={36}
                      className="ring-2 ring-white/50"
                    />
                    <div>
                      <h2 className="font-semibold text-lg">Conversations</h2>
                      <p className={`${isDarkMode ? 'text-emerald-200' : 'text-green-100'} text-sm`}>{threads.length} praticien(s)</p>
                    </div>
                  </div>
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center backdrop-blur">
                    <span className="text-sm font-semibold">{threads.length}</span>
                  </div>
                </div>
              </div>

              {/* Search */}
              <div className={`p-4 border-b ${isDarkMode ? 'border-slate-700' : 'border-gray-100'}`}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Rechercher un praticien..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`w-full pl-10 pr-4 py-2 border-2 rounded-xl focus:ring-2 focus:ring-green-400 focus:border-green-400 transition-all ${inputBg}`}
                  />
                  <div className={`absolute left-3 top-2.5 ${isDarkMode ? 'text-slate-400' : 'text-gray-400'}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Threads List */}
              <div className="max-h-[calc(100vh-320px)] overflow-y-auto">
                <ul className={`divide-y ${isDarkMode ? 'divide-slate-700' : 'divide-gray-100'}`}>
                  {filteredThreads.map((t) => {
                    const u = t.practicien?.utilisateur || {};
                    const selected = active?.threadKey === t.threadKey;
                    const name = `Dr. ${u?.prenom || ''} ${u?.nom || ''}`.trim();
                    const photo = t.practicien?.photo;

                    return (
                      <li
                        key={t.threadKey}
                        onClick={() => setActive(t)}
                        className={classNames(
                          'p-4 cursor-pointer transition-all duration-200 border-l-4',
                          selected
                            ? `${selectedBg} border-green-500`
                            : `border-transparent ${itemHover}`
                        )}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <Avatar name={name} photo={photo} size={48} className={selected ? 'ring-2 ring-green-200' : ''} />
                          <div className="flex-1 min-w-0">
                            <div className={`font-semibold truncate ${isDarkMode ? 'text-slate-100' : 'text-gray-900'}`}>{name}</div>
                            <div className={`text-xs flex items-center gap-1 mt-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-500'}`}>
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0114 0z" />
                              </svg>
                              <span className="truncate">
                                {t.lastRdv?.dateheure ? new Date(t.lastRdv.dateheure).toLocaleDateString('fr-FR') : '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span
                          className={classNames(
                            'text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap inline-block',
                            t.eligible
                              ? (isDarkMode ? 'bg-emerald-900 text-emerald-200 border border-emerald-800' : 'bg-green-100 text-green-700 border border-green-200')
                              : (isDarkMode ? 'bg-amber-900 text-amber-200 border border-amber-800' : 'bg-amber-100 text-amber-700 border border-amber-200')
                          )}
                        >
                          {t.eligible ? '✓ Messagerie active' : '⏱ RDV requis'}
                        </span>
                      </li>
                    );
                  })}
                  {!filteredThreads.length && (
                    <li className="p-8 text-center">
                      <div className={`${isDarkMode ? 'text-slate-400' : 'text-gray-400'} mb-3`}>
                        <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-500'} text-sm font-medium`}>
                        {searchTerm ? 'Aucun praticien trouvé' : 'Aucune conversation'}
                      </p>
                      <p className={`${isDarkMode ? 'text-slate-400' : 'text-gray-400'} text-xs mt-1`}>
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
            <div className={`${panelBg} rounded-2xl shadow-xl border ${panelBorder} overflow-hidden h-[calc(100vh-200px)] flex flex-col`}>
              {/* Chat Header */}
              <div className={`p-5 border-b ${isDarkMode ? 'border-slate-700' : 'border-gray-200'} ${headerGradient}`}>
                {active ? (
                  <div className="flex items-center gap-4">
                    <Avatar
                      name={`Dr. ${active?.practicien?.utilisateur?.prenom || ''} ${active?.practicien?.utilisateur?.nom || ''}`}
                      photo={active?.practicien?.photo}
                      size={56}
                      className="ring-2 ring-white/40"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <h3 className={`text-xl font-bold truncate ${isDarkMode ? 'text-slate-100' : ''}`}>
                          Dr. {active.practicien?.utilisateur?.prenom} {active.practicien?.utilisateur?.nom}
                        </h3>
                        {typing && (
                          <span className="flex items-center gap-2 text-sm bg-white/20 backdrop-blur px-3 py-1 rounded-full">
                            <span className="flex space-x-1">
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce"></span>
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                            </span>
                            écrit...
                          </span>
                        )}
                      </div>
                          <p className={`text-sm opacity-90 flex items-center gap-2 mt-1 ${isDarkMode ? 'text-slate-300' : ''}`}>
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
                    <p className="text-sm opacity-90">Choisissez un praticien dans la liste pour commencer</p>
                  </div>
                )}
              </div>

              {/* Messages Area */}
              <div
                ref={listRef}
                className={`flex-1 overflow-y-auto p-6 ${isDarkMode ? 'bg-slate-900' : 'bg-gradient-to-b from-white to-green-50/20'}`}
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgb(203 213 225 / 0.15) 1px, transparent 0)',
                  backgroundSize: '40px 40px',
                }}
              >
                {loadingThread && (
                  <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-10 w-10 border-4 border-green-200 border-t-green-500"></div>
                  </div>
                )}
                {!loadingThread && messages.map((m) => <Bubble key={m.id} m={m} />)}
                {!loadingThread && !messages.length && active && (
                  <div className="text-center py-16">
                    <div className={`${isDarkMode ? 'text-slate-400' : 'text-gray-300'} mb-4`}>
                      <svg className="w-20 h-20 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-500'} font-medium mb-1`}>Aucun message pour le moment</p>
                    <p className={`${isDarkMode ? 'text-slate-400' : 'text-gray-400'} text-sm`}>Commencez la conversation avec votre praticien</p>
                  </div>
                )}
              </div>

              {/* Message Input */}
              {active && (
                <div className={`p-5 border-t ${isDarkMode ? 'border-slate-700 bg-slate-800' : 'border-gray-200 bg-gradient-to-r from-gray-50 to-emerald-50'}`}>
                  {!active?.eligible && (
                    <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <span className="font-medium">
                        Un rendez-vous valide est requis pour activer la messagerie avec ce praticien.
                      </span>
                    </div>
                  )}
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <textarea
                        ref={inputRef}
                        rows="2"
                        className={classNames(
                          'w-full rounded-xl border-2 px-4 py-3 focus:outline-none focus:ring-4 resize-none transition-all',
                          active.eligible
                            ? `focus:border-green-400 focus:ring-green-100 placeholder-gray-400 ${isDarkMode ? 'border-slate-600 bg-slate-700 text-slate-100 placeholder-slate-400' : 'border-gray-200 bg-white text-gray-900'}`
                            : `border-gray-200 ${isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-gray-100'} placeholder-gray-300 cursor-not-allowed`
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
                        'px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 shadow-lg',
                        contenu.trim() && active?.eligible
                          ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:shadow-xl hover:scale-105 text-white active:scale-95'
                          : `${isDarkMode ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`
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
                    <p className={`text-xs mt-3 text-center flex items-center justify-center gap-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-500'}`}>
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
