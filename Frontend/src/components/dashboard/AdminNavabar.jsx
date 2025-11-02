import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usersAPI } from '../../services/api'; // 👉 on importe l'API
import { reportsAPI } from '../../services/api';
import {
  Search,
  Bell,
  Settings,
  UserCircle,
  Shield,
  Activity,
  Moon,
  Sun,
  Calendar,
  Clock,
  Menu,
  X,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import MessagesBell from '../messages/MessagesBell';

const AdminNavbar = ({ isDarkMode, setIsDarkMode, isSidebarOpen, setIsSidebarOpen }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Signalements (pour badge)
  const [reportsCount, setReportsCount] = useState(0);
  const toastTimerRef = useRef(null);
  const [lastSeenReportIds, setLastSeenReportIds] = useState(new Set());
  const [recentReports, setRecentReports] = useState([]);
  const [unreadReports, setUnreadReports] = useState(0);
  const autoOpenTimer = useRef(null);
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [seenReportedPublications, setSeenReportedPublications] = useState(0);

  const fetchReportsCount = async () => {
    try {
      const res = await reportsAPI.getAll();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      const unique = new Set(list.map(r => r.publicationId)).size;
      setReportsCount(unique);
      // if first time loading (no lastSeen id), mark current as seen (don't badge existing reports)
      if (!lastSeenReportIds || lastSeenReportIds.size === 0) {
        setSeenReportedPublications(unique);
      }

      // detect newly created reports (by id)
      const currentIds = new Set(list.map(r => r.id));
      // update recent list (last 10)
      setRecentReports(list.slice(-10));
      setLastSeenReportIds(prev => {
        if (!prev || prev.size === 0) {
          // initial load — mark as seen
          return currentIds;
        }
        const newIds = Array.from(currentIds).filter(id => !prev.has(id));
          if (newIds.length > 0) {
          // increase unread and auto-open the dropdown like MessagesBell
          setUnreadReports((n) => n + newIds.length);
          if (autoOpenTimer.current) clearTimeout(autoOpenTimer.current);
            autoOpenTimer.current = setTimeout(() => {
              setIsReportsOpen(true);
              setUnreadReports(0);
              setLastSeenReportIds(currentIds);
              setSeenReportedPublications(unique);
            }, 100);
        }
        return currentIds;
      });
    } catch (e) {
      console.warn('Erreur fetch reports count', e?.message || e);
    }
  };

  // 🔹 Stockage des infos admin récupérées depuis le backend
  const [admin, setAdmin] = useState(null);

  // Récupération du profil admin au montage du composant
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await usersAPI.getProfile();
        setAdmin(res.data); // <-- correction ici
      } catch (err) {
        console.error("Erreur lors de la récupération du profil admin :", err);
      }
    };

    fetchProfile();
    // fetch reports count on mount and poll
    fetchReportsCount();
    const t = setInterval(fetchReportsCount, 30000);
    return () => clearInterval(t);
  }, []);

  // Mise à jour de l'heure en temps réel
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const notifications = [
    { id: 1, type: 'appointment', message: 'Nouveau RDV avec Dr. Martin', time: '2 min', unread: true },
    { id: 2, type: 'message', message: 'Message de Marie Dubois', time: '5 min', unread: true },
    { id: 3, type: 'system', message: 'Mise à jour système terminée', time: '1h', unread: false },
    { id: 4, type: 'payment', message: 'Paiement reçu - 250€', time: '2h', unread: false },
  ];

  const unreadCount = notifications.filter(n => n.unread).length;

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    });
  };

  const handleMobileAction = (action) => {
    if (action === 'search') {
      setIsSearchExpanded(!isSearchExpanded);
      if (typeof setIsSidebarOpen === 'function') setIsSidebarOpen(false);
      setIsMobileMenuOpen(false);
    } else if (action === 'menu') {
      // If parent provided a sidebar toggle, use it so burger toggles the sidebar overlay
      if (typeof setIsSidebarOpen === 'function') {
        setIsSidebarOpen(!isSidebarOpen);
      } else {
        setIsMobileMenuOpen(!isMobileMenuOpen);
      }
      setIsSearchExpanded(false);
    }
  };

  return (
    <>
      <nav className={`relative h-20 ${isDarkMode ? 'bg-slate-900' : 'bg-white'} border-b transition-all duration-500 ${isDarkMode ? 'border-slate-700' : 'border-slate-200'} shadow-xl z-40`}>
        <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">

          {/* ------------------ Left Section ------------------ */}
          <div className="flex items-center space-x-4 md:space-x-8">
            <div className="md:hidden flex items-center">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 via-emerald-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg mr-2">
                <span className="text-white font-bold text-xs">SA</span>
              </div>
              <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>SantéAdmin</span>
            </div>
          </div>

          {/* ------------------ Right Section ------------------ */}
          <div className="flex items-center space-x-4 md:space-x-6">

            {/* Date & heure */}
            <div className="hidden md:flex flex-col items-end space-y-1">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <span className={`text-lg font-bold tracking-wider ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                  {formatTime(currentTime)}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span className="text-xs text-slate-500 capitalize font-medium">
                  {formatDate(currentTime)}
                </span>
              </div>
            </div>

            {/* Messages (live) */}
            <MessagesBell
              isDarkMode={isDarkMode}
              role="ADMIN"
              navigateTo={() => navigate('/admin/messages')}
            />

            {/* Notifications */}
            <div className="relative">
              <div className="relative">
                <button
                  onClick={() => {
                    const opening = !isReportsOpen;
                    setIsReportsOpen(opening);
                    setIsNotificationOpen(false);
                    if (opening) {
                      setUnreadReports(0);
                      // mark currently loaded recent reports as seen
                      setLastSeenReportIds(new Set(recentReports.map(r => r.id)));
                      setSeenReportedPublications(reportsCount);
                    }
                  }}
                  className="relative p-2 md:p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800"
                >
                  <Bell className="w-5 h-5" />
                  {(reportsCount > 0 || unreadReports > 0) && (
                    <div className="absolute -top-2 -right-6 min-w-[1.1rem] h-5 bg-amber-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1">
                      {unreadReports > 0 ? unreadReports : reportsCount}
                    </div>
                  )}
                </button>

                {isReportsOpen && (
                  <div className="absolute right-0 top-12 md:top-14 w-[22rem] max-w-[90vw] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
                    <div className="p-4 bg-gradient-to-r from-amber-400 to-amber-500 text-white flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-lg">Signalements récents</h3>
                        <p className="text-amber-100 text-sm">{reportsCount} publication(s) signalée(s)</p>
                      </div>
                      <button onClick={() => setIsReportsOpen(false)} className="text-white/90 hover:text-white text-sm">Fermer</button>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                      {recentReports.length === 0 && (
                        <div className="p-4 text-sm text-slate-500 dark:text-slate-300">Aucun signalement récent</div>
                      )}
                      {recentReports.slice().reverse().map((r) => (
                        <div key={r.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer" onClick={() => { setIsReportsOpen(false); setUnreadReports(0); navigate('/admin/publication'); }}>
                          <div className="text-slate-800 dark:text-white text-sm font-semibold truncate">Publication #{r.publicationId}</div>
                          <div className="text-slate-500 dark:text-slate-300 text-sm truncate">{r.raison || 'Signalement sans raison'}</div>
                          <div className="text-slate-400 dark:text-slate-400 text-xs mt-1">Par utilisateur #{r.utilisateurId} • {new Date(r.createdAt).toLocaleString()}</div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-700 text-center">
                      <button onClick={() => { setIsReportsOpen(false); navigate('/admin/publication'); }} className="text-sm text-amber-600 dark:text-amber-300 font-semibold hover:text-amber-700">Voir tous les signalements</button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Dark Mode */}
            <button
              onClick={toggleDarkMode}
              className="p-2 md:p-3 rounded-2xl bg-slate-700 text-white"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* ---------------- Profile Dropdown ---------------- */}
            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center space-x-2 md:space-x-3 p-1 md:p-2 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300 group"
              >
                <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-green-500 via-emerald-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-xs md:text-sm">
                    {admin ? admin.nom?.charAt(0) + admin.prenom?.charAt(0) : "AD"}
                  </span>
                </div>
                <div className="hidden lg:block text-left">
                  <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                    {admin ? `${admin.prenom} ${admin.nom}` : "Admin"}
                  </p>
                  <p className="text-xs text-slate-500">{admin?.email}</p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 top-14 w-72 bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 z-50">
                  <div className="p-6 bg-gradient-to-r from-green-500 to-emerald-600 text-white">
                    <h3 className="font-bold text-lg">{admin ? `${admin.prenom} ${admin.nom}` : "Administrateur"}</h3>
                    <p className="text-green-100 text-sm">{admin?.email || "admin@sante.com"}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <Shield className="w-4 h-4 text-green-200" />
                      <span className="text-sm">{admin?.role || "Admin"}</span>
                    </div>
                  </div>

                  <div className="p-2">
                    {[
                      { icon: UserCircle, label: 'Mon Profil' },
                      { icon: Settings, label: 'Paramètres' },
                      { icon: Shield, label: 'Sécurité' },
                      { icon: Activity, label: 'Activité' },
                    ].map((item, index) => (
                      <button
                        key={index}
                        className="w-full flex items-center space-x-3 px-4 py-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
                      >
                        <item.icon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                        <span className="text-sm">{item.label}</span>
                      </button>
                    ))}

                    {/* Déconnexion */}
                    <button
                      onClick={() => {
                        logout();
                        navigate('/login');
                      }}
                      className="w-full flex items-center space-x-3 px-4 py-3 rounded-2xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-all group"
                    >
                      <LogOut className="w-4 h-4 text-red-600 dark:text-red-400" />
                      <span className="text-sm text-red-600 dark:text-red-400">Se déconnecter</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => handleMobileAction('menu')}
            className="md:hidden p-2 rounded-2xl transition-all duration-300"
            aria-label="Menu principal"
          >
            {isMobileMenuOpen ? (
              <X className={`w-6 h-6 ${isDarkMode ? 'text-white' : 'text-slate-800'}`} />
            ) : (
              <Menu className={`w-6 h-6 ${isDarkMode ? 'text-white' : 'text-slate-800'}`} />
            )}
          </button>
        </div>
      </nav>
      {/* Reports are shown in the bell dropdown (see recentReports/unreadReports). Toast removed. */}
    </>
  );
};

export default AdminNavbar;
