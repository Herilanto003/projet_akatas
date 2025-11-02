import React, { useState, useEffect } from 'react';
import {
  Search, Bell, Mail, Calendar, Clock, User, Stethoscope, Users, FileText,
  CalendarDays, BarChart3, MessageSquare, Settings, LogOut, ChevronDown,
  Sun, Moon, Menu, X, Plus, ClipboardList, Pill, ShoppingCart
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usersAPI, practiciensAPI, rendezVousAPI } from '../../services/api';
import { getSocket } from '../../services/socket';
import MessagesBell from '../messages/MessagesBell';
import ContactAdminModal from '../messages/ContactAdminModal';
import { useCart } from '../../context/CartContext';

/* URL absolue pour /uploads/... (VITE_API_URL = http://localhost:3001/api en dev) */
const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/api$/, '');
const fullUrl = (path) => (path?.startsWith('/uploads/') ? `${API_ORIGIN}${path}` : (path || ''));

/* Initiales "Prénom Nom" → "PN" */
const initialsOf = (prenom = '', nom = '') =>
  `${String(prenom).trim()[0] || ''}${String(nom).trim()[0] || ''}`.toUpperCase() || 'U';

const PracticienNavbar = ({ isDarkMode, setIsDarkMode, isSidebarOpen, setIsSidebarOpen }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [todaysAppointments, setTodaysAppointments] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [contactAdminOpen, setContactAdminOpen] = useState(false);

  // Données dynamiques
  const [me, setMe] = useState(null);               // Utilisateur connecté
  const [practicien, setPracticien] = useState(null); // Profil praticien: photo, specialite, adresse, ...
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { totals } = useCart();

  /* Horloge temps réel */
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch today's appointments for the practicien (real values) and poll
  useEffect(() => {
    let mounted = true;
    const fetchToday = async () => {
      try {
  // MUST use the practicien.id (DB RendezVous.practicienId). Using the utilisateur.id
  // (me.id) will produce a 403 because they are different entities.
  const practId = practicien?.id;
  if (!practId) return; // no practicien profile yet -> nothing to fetch
  const res = await rendezVousAPI.getByPracticien(practId);
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        const today = new Date();
        const isSameDay = (d) => {
          const dt = new Date(d);
          return dt.getFullYear() === today.getFullYear() && dt.getMonth() === today.getMonth() && dt.getDate() === today.getDate();
        };
        const todayList = (list || []).filter(r => r && r.dateheure && isSameDay(r.dateheure));
        if (mounted) setTodaysAppointments(Array.isArray(todayList) ? todayList : []);
      } catch (err) {
        console.warn('Erreur fetch RDV aujourd\'hui', err?.message || err);
      }
    };

    fetchToday();
    const t = setInterval(fetchToday, 60000);
    return () => { mounted = false; clearInterval(t); };
  }, [practicien, me]);

  // Realtime: listen to rendezvous socket events to update today's list immediately
  useEffect(() => {
    let socket;
    try {
      const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/api$/, '');
      const token = localStorage.getItem('token');
      socket = getSocket({ apiOrigin, token });

      // Ensure we auth on the socket with our user/practicien id
      socket.on('connect', () => {
        const userId = practicien?.id || me?.id;
        if (userId) socket.emit('auth:init', { userId: Number(userId), role: 'PRACTICIEN' });
      });

      // Listen for rendezvous events; when received, re-fetch today's appointments
      const onCreated = () => {
        // small delay to let backend DB settle
        setTimeout(() => {
          (async () => {
              try {
              // Use practicien.id (not utilisateur.id). If practicien is not available
              // avoid calling the protected /rendezvous/practicien/:id route which will 403.
              const practId = practicien?.id;
              if (!practId) return;
              const res = await rendezVousAPI.getByPracticien(practId);
              const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
              const today = new Date();
              const isSameDay = (d) => {
                const dt = new Date(d);
                return dt.getFullYear() === today.getFullYear() && dt.getMonth() === today.getMonth() && dt.getDate() === today.getDate();
              };
              const todayList = (list || []).filter(r => r && r.dateheure && isSameDay(r.dateheure));
              setTodaysAppointments(Array.isArray(todayList) ? todayList : []);
            } catch (err) {
              // ignore
            }
          })();
        }, 300);
      };

      socket.on('rendezvous:created', onCreated);
      socket.on('rendezvous:updated', onCreated);
      socket.on('rendezvous:deleted', onCreated);
    } catch (e) {
      // socket not available or getSocket failed
    }

    return () => {
      try {
        if (socket) {
          socket.off('rendezvous:created');
          socket.off('rendezvous:updated');
          socket.off('rendezvous:deleted');
        }
      } catch {}
    };
  }, [practicien, me]);

  /* Chargement user + profil praticien */
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // 1) Utilisateur
        const uRes = await usersAPI.getProfile();
        const u = (uRes && 'data' in uRes) ? uRes.data : uRes;
        if (!cancelled) setMe(u);

        // 2) Profil praticien (si inexistant, on laisse null → fallback initiales)
        try {
          const pRes = await practiciensAPI.getMe?.(); // nécessite GET /api/practiciens/me
          const p = (pRes && 'data' in pRes) ? pRes.data : pRes;
          if (!cancelled) setPracticien(p || null);
        } catch {
          if (!cancelled) setPracticien(null);
        }
      } catch (e) {
        console.warn('PracticienNavbar load error:', e?.message || e);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const notifications = [
    { id: 1, type: 'appointment', message: 'Nouveau patient à 15h30', time: '5 min', unread: true },
    { id: 2, type: 'message',    message: 'Message de Sophie Martin', time: '15 min', unread: true },
    { id: 3, type: 'urgent',     message: 'Résultats critiques: Thomas B.', time: '30 min', unread: true },
    { id: 4, type: 'prescription', message: 'Ordonnance à signer', time: '1h', unread: false },
    { id: 5, type: 'system', message: 'Mise à jour des protocoles', time: '2h', unread: false },
  ];
  const unreadCount = notifications.filter(n => n.unread).length;

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);
  const formatTime = (date) => date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const formatDate = (date) => date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  const handleMobileAction = (action) => {
    if (action === 'search') {
      setIsSearchExpanded(!isSearchExpanded);
      setIsMobileMenuOpen(false);
      setIsQuickActionsOpen(false);
    } else if (action === 'menu') {
      if (typeof setIsSidebarOpen === 'function') {
        setIsSidebarOpen(!isSidebarOpen);
      } else {
        setIsMobileMenuOpen(!isMobileMenuOpen);
      }
      setIsSearchExpanded(false);
      setIsQuickActionsOpen(false);
    }
  };

  const quickActions = [
    { icon: Plus,          label: 'Nouveau patient',     color: 'bg-blue-500' },
    { icon: CalendarDays,  label: 'Planifier RDV',       color: 'bg-green-500' },
    { icon: FileText,      label: 'Rédiger ordonnance',  color: 'bg-purple-500' },
    { icon: ClipboardList, label: 'Compte-rendu',        color: 'bg-amber-500' },
    { icon: Pill,          label: 'Prescription',        color: 'bg-indigo-500' },
    { icon: MessageSquare, label: 'Envoyer message',     color: 'bg-pink-500' },
  ];

  // Déconnexion
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Affichages dynamiques
  const prenom = me?.prenom || '';
  const nom = me?.nom || '';
  const specialite = practicien?.specialite || 'Praticien';
  const displayInitials = initialsOf(prenom, nom);
  const photoUrl = practicien?.photo ? fullUrl(practicien.photo) : '';
  const displayShortName = prenom ? `${prenom} ${nom ? nom[0] + '.' : ''}` : 'Mon compte';

  return (
    <>
  <nav className={`fixed top-0 left-0 right-0 h-16 md:h-20 ${isDarkMode ? 'bg-slate-900' : 'bg-white'} border-b transition-all duration-500 ${isDarkMode ? 'border-slate-700' : 'border-slate-200'} shadow-lg z-40`}>
        {/* Gradient de fond */}
        <div className="absolute inset-0 bg-gradient-to-r from-teal-500/5 via-emerald-500/5 to-blue-500/5 opacity-60"></div>

        {/* Particules déco */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-2 left-1/4 w-2 h-2 bg-teal-400/30 rounded-full animate-pulse"></div>
          <div className="absolute top-4 right-1/3 w-1 h-1 bg-emerald-500/40 rounded-full animate-ping"></div>
          <div className="absolute bottom-3 left-2/3 w-1.5 h-1.5 bg-blue-400/35 rounded-full animate-pulse"></div>
        </div>

  <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between md:pl-[18rem]">
          {/* Left — Search desktop */}
          <div className="flex items-center space-x-4 md:space-x-8">
            <div className="hidden md:block relative group">
              <div className="relative flex items-center transition-all duration-300">
                <Search className="absolute left-4 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Rechercher un patient, un diagnostic..."
                  className={`w-72 lg:w-80 pl-12 pr-4 py-2.5 md:py-3 rounded-2xl border transition-all duration-300 outline-none ${
                    isDarkMode 
                      ? 'bg-slate-800 border-slate-600 text-white placeholder-slate-400' 
                      : 'bg-slate-50 border-slate-200 text-slate-700 placeholder-slate-500'
                  } hover:border-slate-300 hover:shadow-md focus:border-teal-400 focus:shadow-lg focus:shadow-teal-500/20`}
                />
              </div>
            </div>
          </div>

          {/* Right — Actions */}
          <div className="flex items-center space-x-4 md:space-x-6">
            {/* Actions rapides */}
            <div className="flex items-center space-x-2 md:space-x-3">
              <div className="relative">
                <button 
                  onClick={() => setIsQuickActionsOpen(!isQuickActionsOpen)}
                  className={`p-2 md:p-3 rounded-2xl transition-all duration-300 group ${
                    isDarkMode 
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' 
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800'
                  } hover:scale-110 hover:shadow-lg ${isQuickActionsOpen ? 'shadow-lg scale-110 bg-teal-100 dark:bg-teal-900/30' : ''}`}
                  aria-label="Actions rapides"
                >
                  <Plus className="w-5 h-5 transition-transform duration-300 group-hover:rotate-90" />
                </button>

                {isQuickActionsOpen && (
                  <div className="absolute right-0 top-14 md:top-16 w-72 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 animate-in slide-in-from-top-5 duration-200">
                    <div className="p-4 bg-gradient-to-r from-teal-500 to-emerald-600 text-white">
                      <h3 className="font-bold text-lg">Actions Rapides</h3>
                      <p className="text-teal-100 text-sm">Accédez rapidement aux fonctions essentielles</p>
                    </div>
                    <div className="p-3 grid grid-cols-2 gap-2">
                      {quickActions.map((action, index) => (
                        <button
                          key={index}
                          className="flex flex-col items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
                        >
                          <div className={`p-2 rounded-full ${action.color} text-white mb-2`}>
                            <action.icon className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-200 text-center">{action.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Search mobile */}
              <button 
                onClick={() => handleMobileAction('search')}
                className="md:hidden p-2 rounded-2xl transition-all duration-300 group"
                aria-label="Rechercher"
              >
                <Search className={`w-5 h-5 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`} />
              </button>

              {/* Messages (live) */}
              <MessagesBell
                isDarkMode={isDarkMode}
                role="PRACTICIEN"
                navigateTo={() => navigate('/practicien/messages')}
              />

              {/* Contacter admin */}
              <button 
                onClick={() => setContactAdminOpen(true)}
                className={`hidden md:inline-flex px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  isDarkMode ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Contacter l'admin
              </button>

              {/* Cart */}
              <button
                onClick={() => navigate('/practicien/cart')}
                className={`relative p-2 md:p-3 rounded-2xl transition-all duration-300 group ${
                  isDarkMode 
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800'
                } hover:scale-110 hover:shadow-lg`}
                aria-label="Panier"
              >
                <ShoppingCart className="w-5 h-5" />
                {totals.totalQty > 0 && (
                  <div className="absolute -top-1 -right-1 min-w-[1rem] h-4 md:min-w-[1.25rem] md:h-5 px-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-full flex items-center justify-center transform translate-x-1/4 -translate-y-1/4">
                    {totals.totalQty}
                  </div>
                )}
              </button>

              {/* Notifications */}
              <div className="relative">
                <button 
                  onClick={() => { setIsNotificationOpen(!isNotificationOpen); }}
                  className={`relative p-2 md:p-3 rounded-2xl transition-all duration-300 group ${
                    isDarkMode 
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' 
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800'
                  } hover:scale-110 hover:shadow-lg ${isNotificationOpen ? 'shadow-lg scale-110' : ''}`}
                >
                  <Bell className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" />
                  {todaysAppointments.length > 0 && (
                    <div className="absolute -top-1 -right-2 min-w-[1.1rem] h-5 bg-amber-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1 transform translate-x-1/4 -translate-y-1/4 shadow-sm">
                      {todaysAppointments.length}
                    </div>
                  )}
                </button>

                {isNotificationOpen && (
                  <div className="absolute right-0 top-14 md:top-16 w-[24rem] max-w-[92vw] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
                    <div className="p-4 bg-gradient-to-r from-teal-500 to-emerald-600 text-white flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-lg">Rendez-vous — Aujourd'hui</h3>
                        <p className="text-teal-100 text-sm">{todaysAppointments.length} rendez-vous</p>
                      </div>
                      <button onClick={() => setIsNotificationOpen(false)} className="text-white/90 hover:text-white text-sm">Fermer</button>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                      {todaysAppointments.length === 0 && (
                        <div className="p-4 text-sm text-slate-500 dark:text-slate-300">Aucun rendez-vous aujourd'hui</div>
                      )}
                      {todaysAppointments.slice().map((r) => (
                        <div key={r.id} className="p-3 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer" onClick={() => { setIsNotificationOpen(false); navigate('/practicien/appointments'); }}>
                          <div className="text-sm font-semibold text-slate-800 dark:text-white truncate">
                            RDV #{r.id} — {
                              (r.patient && r.patient.utilisateur && (r.patient.utilisateur.prenom || r.patient.utilisateur.nom))
                                ? `${r.patient.utilisateur.prenom || ''} ${r.patient.utilisateur.nom || ''}`.trim()
                                : (r.patientName || 'Patient')
                            }
                          </div>
                            <div className="text-xs text-slate-500 dark:text-slate-300">{new Date(r.dateheure).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} • {r.statut}</div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-700 text-center">
                      <button onClick={() => { setIsNotificationOpen(false); navigate('/practicien/appointments'); }} className="text-sm text-teal-600 dark:text-teal-400 font-semibold hover:text-teal-700 dark:hover:text-teal-300">Voir tous les rendez-vous</button>
                    </div>
                  </div>
                )}
              </div>

              {/* Dark mode */}
              <button
                onClick={toggleDarkMode}
                className={`relative p-2 md:p-3 rounded-2xl transition-all duration-500 group overflow-hidden ${
                  isDarkMode 
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-500/25' 
                    : 'bg-gradient-to-r from-slate-700 to-slate-800 text-white shadow-lg shadow-slate-500/25'
                } hover:scale-110 hover:shadow-xl`}
                aria-label={isDarkMode ? "Désactiver le mode sombre" : "Activer le mode sombre"}
              >
                <div className="relative z-10 transition-transform duration-500">
                  {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </div>
              </button>

              {/* Profil (avatar + menu) */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-2 md:space-x-3 p-1 md:p-2 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300 group"
                  aria-label="Menu profil"
                >
                  <div className="relative">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt="Photo de profil"
                        className="w-9 h-9 md:w-10 md:h-10 rounded-2xl object-cover shadow-lg"
                      />
                    ) : (
                      <div className="w-9 h-9 md:w-10 md:h-10 bg-gradient-to-br from-teal-500 via-emerald-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg text-white font-bold">
                        {displayInitials}
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 md:w-3 md:h-3 bg-green-400 border-2 border-white dark:border-slate-900 rounded-full" />
                  </div>

                  <div className="hidden lg:block text-left">
                    <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                      {displayShortName}
                    </p>
                    <p className="text-xs text-slate-500">{specialite}</p>
                  </div>

                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown profil */}
                {isProfileOpen && (
                  <div className="absolute right-0 top-14 md:top-16 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 animate-in slide-in-from-top-5 duration-300">
                    <div className="p-5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-teal-400/20 to-emerald-400/20" />
                      <div className="relative z-10 flex items-center space-x-4">
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center overflow-hidden border border-white/30">
                          {photoUrl ? (
                            <img src={photoUrl} alt="Avatar" className="w-full h-full object-cover rounded-2xl" />
                          ) : (
                            <span className="text-xl font-bold">{displayInitials}</span>
                          )}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{`${prenom} ${nom}`.trim() || 'Mon compte'}</h3>
                          <p className="text-teal-100 text-sm">{specialite}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Stethoscope className="w-4 h-4 text-teal-200" />
                            <span className="text-xs text-teal-200">Disponible</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-2">
                      {[
                        { icon: User,         label: 'Mon Profil', onClick: () => navigate('/practicien/profile') },
                        { icon: Users,        label: 'Mes Patients' },
                        { icon: BarChart3,    label: 'Statistiques' },
                        { icon: CalendarDays, label: 'Emploi du temps' },
                        { icon: Settings,     label: 'Paramètres' },
                      ].map((item, index) => (
                        <button
                          key={index}
                          onClick={item.onClick}
                          className="w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-300 group"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-600 group-hover:bg-teal-100 dark:group-hover:bg-teal-900/30 transition-colors">
                              <item.icon className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-teal-600 dark:group-hover:text-teal-400" />
                            </div>
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{item.label}</span>
                          </div>
                        </button>
                      ))}

                      <div className="my-2 h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-600 to-transparent"></div>

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-300 group"
                      >
                        <div className="p-2 rounded-xl bg-red-100 dark:bg-red-900/30 group-hover:bg-red-200 dark:group-hover:bg-red-900/50 transition-colors">
                          <LogOut className="w-4 h-4 text-red-600 dark:text-red-400" />
                        </div>
                        <span className="text-sm font-medium text-red-600 dark:text-red-400">Se déconnecter</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Menu mobile */}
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
        </div>

        {/* Barre de recherche mobile */}
        {isSearchExpanded && (
          <div className="md:hidden absolute top-full left-0 right-0 p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 shadow-lg z-30">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher un patient, un diagnostic..."
                className="w-full pl-12 pr-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-white outline-none focus:border-teal-400"
                autoFocus
              />
            </div>
          </div>
        )}

        {/* Trait bas dégradé */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-500 to-blue-500 opacity-60"></div>
      </nav>

      <ContactAdminModal open={contactAdminOpen} onClose={() => setContactAdminOpen(false)} />

      {/* Overlay menu mobile */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
          <div
            className="absolute top-full right-0 left-0 bg-white dark:bg-slate-800 shadow-2xl p-4 animate-in slide-in-from-top-5 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Date & Heure */}
            <div className="flex flex-col items-center mb-4 p-4 bg-slate-100 dark:bg-slate-700 rounded-xl">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                  {formatTime(currentTime)}
                </span>
              </div>
              <div className="flex items-center space-x-2 mt-1">
                <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span className="text-sm text-slate-500 dark:text-slate-400 capitalize">
                  {formatDate(currentTime)}
                </span>
              </div>
            </div>

            {/* Quick actions (mobile) */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {quickActions.slice(0, 3).map((action, index) => (
                <button
                  key={index}
                  className="flex flex-col items-center p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                >
                  <div className={`p-2 rounded-full ${action.color} text-white mb-2`}>
                    <action.icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200 text-center">{action.label}</span>
                </button>
              ))}
            </div>

            {/* Liens simples */}
            <div className="space-y-2">
              <button
                onClick={() => { setIsMobileMenuOpen(false); navigate('/practicien/profil'); }}
                className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                <User className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Mon Profil</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <Users className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Mes Patients</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <BarChart3 className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Statistiques</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <CalendarDays className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Emploi du temps</span>
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center space-x-3 p-3 rounded-xl bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
              >
                <LogOut className="w-5 h-5 text-red-600 dark:text-red-400" />
                <span className="text-red-600 dark:text-red-400">Se déconnecter</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PracticienNavbar;
