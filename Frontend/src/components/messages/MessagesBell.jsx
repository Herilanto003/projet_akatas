import { useEffect, useMemo, useRef, useState } from 'react';
import { Mail } from 'lucide-react';
import { useMessagesSocket } from '../../hooks/useMessagesSocket';
import { usersAPI } from '../../services/api';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001';

export default function MessagesBell({ isDarkMode, role, onOpen, navigateTo }) {
  const [me, setMe] = useState(null);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState([]);
  const autoOpenTimer = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const profile = await usersAPI.getProfile();
        setMe(profile?.data || profile);
      } catch {}
    })();
  }, []);

  const { ready } = useMessagesSocket({
    apiOrigin: API_ORIGIN,
    currentUser: me,
    threadKey: undefined, // écoute globale via user rooms
    onNew: (msg) => {
      setUnread((n) => n + 1);
      setRecent((xs) => {
        const next = [...xs, msg].slice(-10);
        return next;
      });
      if (autoOpenTimer.current) clearTimeout(autoOpenTimer.current);
      autoOpenTimer.current = setTimeout(() => setOpen(true), 100);
    },
  });

  useEffect(() => () => autoOpenTimer.current && clearTimeout(autoOpenTimer.current), []);

  function openModal() {
    setOpen(true);
    if (typeof onOpen === 'function') onOpen();
  }

  function goToMessages() {
    setOpen(false);
    if (typeof navigateTo === 'function') navigateTo();
  }

  return (
    <div className="relative">
      <button
        onClick={openModal}
        className={`relative p-2 md:p-3 rounded-2xl transition-all duration-300 group ${
          isDarkMode
            ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white'
            : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800'
        } hover:scale-110 hover:shadow-lg`}
        aria-label="Messages"
      >
        <Mail className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
        {unread > 0 && (
          <div className="absolute -top-1 -right-1 min-w-[1rem] h-4 md:min-w-[1.25rem] md:h-5 px-1 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold rounded-full flex items-center justify-center animate-bounce">
            {unread}
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 md:top-14 w-[22rem] max-w-[90vw] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
          <div className="p-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white flex items-center justify-between">
            <div>
              <h3 className="font-bold text-lg">Messages récents</h3>
              <p className="text-blue-100 text-sm">{unread} non lus</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-white/90 hover:text-white text-sm"
            >
              Fermer
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
            {recent.length === 0 && (
              <div className="p-4 text-sm text-slate-500 dark:text-slate-300">Aucun message récent</div>
            )}
            {recent.slice().reverse().map((m) => (
              <div key={`${m.id}-${m.clientMessageId || 'srv'}`} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer" onClick={goToMessages}>
                <div className="text-slate-800 dark:text-white text-sm font-semibold truncate">{m.sender?.prenom} {m.sender?.nom}</div>
                <div className="text-slate-500 dark:text-slate-300 text-sm truncate">{m.contenu}</div>
                <div className="text-slate-400 dark:text-slate-400 text-xs mt-1">{new Date(m.dateEnvoi).toLocaleString()}</div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-700 text-center">
            <button
              onClick={goToMessages}
              className="text-sm text-blue-600 dark:text-blue-400 font-semibold hover:text-blue-700 dark:hover:text-blue-300"
            >
              Ouvrir la messagerie
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


