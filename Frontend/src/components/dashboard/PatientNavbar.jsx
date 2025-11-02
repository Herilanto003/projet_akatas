import React, { useState, useEffect } from 'react';
import {
  Search, Bell, Mail, Calendar, Clock, User, Heart, Pill, FileText,
  CreditCard, Settings, LogOut, ChevronDown, Sun, Moon, Menu, X, ShoppingCart
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usersAPI, patientsAPI } from '../../services/api';
import { getSocket } from '../../services/socket';
import MessagesBell from '../messages/MessagesBell';
import ContactAdminModal from '../messages/ContactAdminModal';
import { useCart } from '../../context/CartContext';

/**
 * Utility — construit une URL absolue vers /uploads/... (côté API)
 * VITE_API_URL doit pointer sur http://localhost:3001/api en dev
 */
const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/api$/, '');
const fullUrl = (path) => (path?.startsWith('/uploads/') ? `${API_ORIGIN}${path}` : (path || ''));

/** Initiales "Prénom Nom" → "PN" */
const initialsOf = (prenom = '', nom = '') =>
  `${String(prenom).trim()[0] || ''}${String(nom).trim()[0] || ''}`.toUpperCase() || 'U';

const PatientNavbar = ({ isDarkMode, setIsDarkMode, isSidebarOpen, setIsSidebarOpen }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notificationsState, setNotificationsState] = useState([]);
  const notifyTimerRef = React.useRef(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [contactAdminOpen, setContactAdminOpen] = useState(false);

  // Données réelles
  const [me, setMe] = useState(null);               // Utilisateur connecté (nom, prenom, email, téléphone)
  const [patient, setPatient] = useState(null);     // Profil patient (photo, etc.)
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { totals } = useCart();

  // Mise à jour de l'heure en temps réel
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Chargement du profil utilisateur + profil patient
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // 1) Utilisateur
        const uRes = await usersAPI.getProfile();
        const u = (uRes && 'data' in uRes) ? uRes.data : uRes;
        if (!cancelled) setMe(u);

        // 2) Mon profil patient (peut ne pas exister la première fois)
        try {
          const pRes = await patientsAPI.getMe?.(); // version avec /patients/me si tu as suivi la structure proposée
          const p = (pRes && 'data' in pRes) ? pRes.data : pRes;
          if (!cancelled) setPatient(p || null);
        } catch {
          // Si tu n’as pas ajouté /patients/me, essaie une autre stratégie :
          // - soit patientsAPI.getById(localStorage.userIdPatient)
          // - soit ignore (le header affichera juste les initiales)
          if (!cancelled) setPatient(null);
        }
      } catch (e) {
        // Non connecté / token expiré → ton interceptor redirigera si besoin
        console.warn('Navbar load profile error:', e?.message || e);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // Notifications state — use the real runtime state (no static fallback) so badge reflects real count
  const notifications = notificationsState;
  const unreadCount = notifications.length; // show total notifications count on the badge

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  const formatTime = (date) => date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const formatDate = (date) => date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  const handleMobileAction = (action) => {
    if (action === 'search') {
      setIsSearchExpanded(!isSearchExpanded);
      setIsMobileMenuOpen(false);
    } else if (action === 'menu') {
      if (typeof setIsSidebarOpen === 'function') {
        setIsSidebarOpen(!isSidebarOpen);
      } else {
        setIsMobileMenuOpen(!isMobileMenuOpen);
      }
      setIsSearchExpanded(false);
    }
  };

  // Déconnexion
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Socket: listen for server events notifying the patient that their waitlist request was accepted/replanned
  useEffect(() => {
    let socket;
    try {
      const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/api$/, '');
      const token = localStorage.getItem('token');
      socket = getSocket({ apiOrigin, token });

      // When `me` is available and the socket is already connected, emit auth:init right away
      if (socket && socket.connected && me?.id) {
        socket.emit('auth:init', { userId: Number(me.id), role: 'PATIENT' });
      }

      // Also emit auth:init on subsequent connects (e.g., reconnect)
      const onConnect = () => {
        if (me?.id) socket.emit('auth:init', { userId: Number(me.id), role: 'PATIENT' });
      };
      socket.on('connect', onConnect);

      const handleWaitlistReplanned = (payload) => {
        // payload expected: { rendezVousId?, time, practicienName, message }
        const timeText = payload?.time ? new Date(payload.time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
        const practName = payload?.practicienName || payload?.senderName || 'Praticien';
        const innerMsg = payload?.message || payload?.contenu || (payload?.practicienName ? `Le praticien ${payload.practicienName} a accepté et replanifié votre demande pour ${timeText}` : `Votre demande a été replanifiée pour ${timeText}`);
        const message = `Le Dr ${practName} a répondu à votre demande de rendez-vous via fil d'attente : "${innerMsg}"`;
        const id = Date.now();
        setNotificationsState((prev) => [{ id, type: 'waitlist', message, time: timeText || 'maintenant', unread: true }, ...prev]);
      };

      socket.on('waitlist:replanned', handleWaitlistReplanned);
      socket.on('rendezvous:replanned', handleWaitlistReplanned);
      socket.on('rendezvous:updated', handleWaitlistReplanned);

      // Listen for new messages created by admins/practiciens — push to notifications bell
      const handleMessageNew = (message) => {
        // message expected shape: { id?, message, contenu, createdAt?, senderName?, destType?, patient?, practicien?, fileAttenteId }
        const rawText = message?.message || message?.contenu || message?.text || '';
        const timeText = message?.createdAt ? new Date(message.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
        const id = message?.id || message?._id || `msg-${Date.now()}`;

        // If this originates from a practicien and targets the patient (e.g., notify), prefix with requested sentence
        const senderName = message?.senderName || (message?.practicien?.utilisateur ? `${message.practicien.utilisateur.prenom || ''} ${message.practicien.utilisateur.nom || ''}`.trim() : null);
        let displayText = rawText;
        if (senderName && (message?.destType === 'PATIENT' || message?.fileAttenteId)) {
          displayText = `Le Dr ${senderName} a répondu à votre demande de rendez-vous via fil d'attente : "${rawText || ''}"`;
        } else if (!rawText) {
          displayText = `${senderName || 'Admin'}: nouveau message`;
        }

        setNotificationsState((prev) => [{ id, type: 'message', message: displayText, time: timeText || 'maintenant', unread: true }, ...prev]);
        // briefly open the notifications dropdown so the user sees the message
        try {
          setIsNotificationOpen(true);
          if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current);
          notifyTimerRef.current = setTimeout(() => setIsNotificationOpen(false), 6000);
        } catch {}
      };

      socket.on('message:new', handleMessageNew);
    } catch (e) {
      // ignore socket errors; fallback to polling/notifications
    }

    return () => {
      try {
        if (socket) {
          socket.off('connect', onConnect);
          socket.off('waitlist:replanned', handleWaitlistReplanned);
          socket.off('rendezvous:replanned', handleWaitlistReplanned);
          socket.off('rendezvous:updated', handleWaitlistReplanned);
          socket.off('message:new', handleMessageNew);
        }
        if (notifyTimerRef.current) {
          clearTimeout(notifyTimerRef.current);
          notifyTimerRef.current = null;
        }
      } catch {}
    };
  }, [me]);

  // Affichages dynamiques
  const displayPrenom = me?.prenom || '';
  const displayNom = me?.nom || '';
  const displayInitials = initialsOf(displayPrenom, displayNom);
  const photoUrl = patient?.photo ? fullUrl(patient.photo) : ''; // /uploads/profiles/xxx.jpg → http://localhost:3001/uploads/profiles/xxx.jpg
  const displayShortName = displayPrenom
    ? `${displayPrenom} ${displayNom ? displayNom[0] + '.' : ''}`
    : 'Mon compte';

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 h-16 md:h-20 ${isDarkMode ? 'bg-slate-900/95 backdrop-blur-sm' : 'bg-white/95 backdrop-blur-sm'} border-b transition-all duration-500 ${isDarkMode ? 'border-slate-700' : 'border-slate-200'} shadow-lg z-40`} style={{ marginLeft: '0', }}>
        {/* Gradient Background */}
        <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 via-green-600/5 to-green-500/5 opacity-60"></div>

        {/* Animated Particles (décor) */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-2 left-1/4 w-2 h-2 bg-blue-400/30 rounded-full animate-pulse"></div>
          <div className="absolute top-4 right-1/3 w-1 h-1 bg-indigo-500/40 rounded-full animate-ping"></div>
          <div className="absolute bottom-3 left-2/3 w-1.5 h-1.5 bg-purple-400/35 rounded-full animate-pulse"></div>
        </div>

  <div className={`relative h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between ${'md:pl-[18rem]'}`}>
          {/* Left — Search (desktop) */}
          <div className="flex items-center space-x-4 md:space-x-8">
            <div className="hidden md:block relative group">
              <div className="relative flex items-center transition-all duration-300">
                <Search className="absolute left-4 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Rechercher un document, un médicament..."
                  className={`w-72 lg:w-80 pl-12 pr-4 py-2.5 md:py-3 rounded-2xl border transition-all duration-300 outline-none ${
                    isDarkMode 
                      ? 'bg-slate-800 border-slate-600 text-white placeholder-slate-400' 
                      : 'bg-slate-50 border-slate-200 text-slate-700 placeholder-slate-500'
                  } hover:border-slate-300 hover:shadow-md focus:border-blue-400 focus:shadow-lg focus:shadow-blue-500/20`}
                />
              </div>
            </div>
          </div>

          {/* Right — Actions */}
          <div className="flex items-center space-x-4 md:space-x-6">
            <div className="flex items-center space-x-2 md:space-x-3">
              {/* Search (mobile) */}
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
                role="PATIENT"
                navigateTo={() => navigate('/patient/messages')}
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
            onClick={() => navigate('/patient/cart')}
            className={`relative p-2 md:p-3 rounded-2xl transition-all duration-300 group ${
              isDarkMode 
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' 
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800'
            } hover:scale-110 hover:shadow-lg`}
            aria-label="Panier"
          >
            <ShoppingCart className="w-5 h-5" />
            {totals.totalQty > 0 && (
              <div className="absolute -top-1 -right-1 min-w-[1rem] h-4 md:min-w-[1.25rem] md:h-5 px-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {totals.totalQty}
              </div>
            )}
          </button>

              {/* Notifications */}
              <div className="relative">
                <button 
                  onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                  className={`relative p-2 md:p-3 rounded-2xl transition-all duration-300 group ${
                    isDarkMode 
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' 
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800'
                  } hover:scale-110 hover:shadow-lg ${isNotificationOpen ? 'shadow-lg scale-110' : ''}`}
                >
                  <Bell className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" />
                  {unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 md:w-5 md:h-5 bg-gradient-to-r from-red-500 to-pink-600 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </div>
                  )}
                </button>

                {/* Dropdown Notifications */}
                {isNotificationOpen && (
                  <div className="absolute right-0 top-14 md:top-16 w-72 md:w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 animate-in slide-in-from-top-5 duration-200">
                    <div className="p-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
                      <h3 className="font-bold text-lg">Notifications santé</h3>
                      <p className="text-blue-100 text-sm">{unreadCount} nouvelles notifications</p>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.map((notif) => (
                        <div key={notif.id} className={`p-4 border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer ${
                          notif.unread ? 'bg-blue-50/50 dark:bg-blue-900/20' : ''
                        }`}>
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className={`text-sm ${notif.unread ? 'font-semibold text-slate-800 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                                {notif.message}
                              </p>
                              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{notif.time ? `Il y a ${notif.time}` : ''}</p>
                            </div>
                            {notif.unread && (<div className="w-2 h-2 bg-blue-500 rounded-full" />)}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-700 text-center">
                      <button className="text-sm text-blue-600 dark:text-blue-400 font-semibold hover:text-blue-700 dark:hover:text-blue-300">
                        Voir toutes les notifications
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Dark Mode — simple pill toggle */}
              <div className="flex items-center space-x-2">
                <span className={`hidden sm:inline text-sm font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>{isDarkMode ? 'Sombre' : 'Clair'}</span>
                <button
                  onClick={toggleDarkMode}
                  aria-pressed={isDarkMode}
                  aria-label={isDarkMode ? "Désactiver le mode sombre" : "Activer le mode sombre"}
                  className={`relative w-14 h-8 rounded-full flex items-center px-1 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 ${isDarkMode ? 'bg-gradient-to-r from-indigo-600 to-purple-600 shadow-md' : 'bg-gray-200 hover:bg-gray-300'}`}
                >
                  {/* sliding dot */}
                  <div className={`absolute w-6 h-6 rounded-full bg-white transform transition-transform duration-300 ${isDarkMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
                  {/* icons positioned inside the pill */}
                  <div className="absolute left-2 top-1 text-xs text-yellow-400">
                    <Sun className="w-4 h-4" />
                  </div>
                  <div className="absolute right-2 top-1 text-xs text-slate-700">
                    <Moon className="w-4 h-4" />
                  </div>
                </button>
              </div>

              {/* Profile Dropdown Trigger */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-2 md:space-x-3 p-1 md:p-2 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300 group"
                  aria-label="Menu profil"
                >
                  {/* Avatar (photo profil patient si dispo, sinon initiales) */}
                  <div className="relative">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt="Photo de profil"
                        className="w-9 h-9 md:w-10 md:h-10 rounded-2xl object-cover shadow-lg"
                      />
                    ) : (
                      <div className="w-9 h-9 md:w-10 md:h-10 rounded-2xl bg-gradient-to-br from-green-500 via-green-600 to-green-700 flex items-center justify-center text-white font-bold shadow-lg">
                        {displayInitials}
                      </div>
                    )}
                    {/* Indicateur en ligne */}
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 md:w-3 md:h-3 bg-green-400 border-2 border-white dark:border-slate-900 rounded-full">
                      <div className="w-full h-full bg-green-400 rounded-full animate-pulse" />
                    </div>
                  </div>

                  <div className="hidden lg:block text-left">
                    <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                      {displayShortName}
                    </p>
                  </div>

                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 top-14 md:top-16 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 animate-in slide-in-from-top-5 duration-300">
                    {/* Header Profile */}
                    <div className="p-5 bg-gradient-to-tr from-green-500 via-green-600 to-green-700 text-white relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-indigo-400/20"></div>
                      <div className="relative z-10 flex items-center space-x-4">
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center overflow-hidden border border-white/30">
                          {photoUrl ? (
                            <img src={photoUrl} alt="Avatar" className="w-full h-full object-cover rounded-2xl" />
                          ) : (
                            <span className="text-xl font-bold">{displayInitials}</span>
                          )}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">
                            {(me?.prenom || '') + ' ' + (me?.nom || '')}
                          </h3>
                          <p className="text-blue-100 text-sm">Patient</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Heart className="w-4 h-4 text-blue-200" />
                            <span className="text-xs text-blue-200">Bienvenue</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="p-2">
                      {[
                        { icon: User, label: 'Mon Profil', onClick: () => navigate('/patient/profile') },
                        { icon: FileText, label: 'Documents médicaux' },
                        { icon: Pill, label: 'Traitements' },
                        { icon: CreditCard, label: 'Paiements' },
                        { icon: Settings, label: 'Paramètres' },
                      ].map((item, index) => (
                        <button
                          key={index}
                          onClick={item.onClick}
                          className="w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-300 group"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-600 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 transition-colors">
                              <item.icon className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                            </div>
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{item.label}</span>
                          </div>
                        </button>
                      ))}

                      {/* Divider */}
                      <div className="my-2 h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-600 to-transparent"></div>

                      {/* Logout */}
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
        </div>

        {/* Mobile Search Bar */}
        {isSearchExpanded && (
          <div className="md:hidden absolute top-full left-0 right-0 p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 shadow-lg z-30">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher un document, un médicament..."
                className="w-full pl-12 pr-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-white outline-none focus:border-blue-400"
                autoFocus
              />
            </div>
          </div>
        )}

        {/* Bottom gradient line */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 opacity-60"></div>
      </nav>

      <ContactAdminModal open={contactAdminOpen} onClose={() => setContactAdminOpen(false)} />

      {/* Mobile Menu Overlay */}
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

            {/* Menu simplifié */}
            <div className="space-y-2">
              <button
                onClick={() => { setIsMobileMenuOpen(false); navigate('/patient/profil'); }}
                className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                <User className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Mon Profil</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <FileText className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Documents</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <Pill className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Traitements</span>
              </button>
              <button className="w-full flex items-center space-x-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                <CreditCard className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span className="text-slate-700 dark:text-slate-200">Paiements</span>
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

export default PatientNavbar;
