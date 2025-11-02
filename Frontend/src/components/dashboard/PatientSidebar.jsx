import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import {
  Home,
  Calendar,
  MessageCircle,
  Users,
  UserCheck,
  Clock,
  FileText,
  Pill,
  Stethoscope,
  BarChart3,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Heart,
  Activity,
  ClipboardList,
  CalendarDays,
  Bell,
  User,
  Video,
  MessageSquare,
  ShoppingCart
} from 'lucide-react';

const menuItems = [
  {
    category: 'TABLEAU DE BORD',
    icon: Home,
    isExpandable: false,
    items: [
      { id: 'dashboard', name: 'Tableau de bord', icon: Home, badge: null, path: '/patient' },
    ]
  },
  {
    category: 'MES RENDEZ-VOUS',
    icon: Calendar,
    isExpandable: true,
    items: [
      { id: 'appointments', name: 'Mes rendez-vous', icon: CalendarDays, badge: null, path: '/patient/appointments' },
      { id: 'waiting-list', name: 'File d\'attente', icon: ClipboardList, badge: null, path: '/patient/queue' },
      { id: 'teleconsultation', name: 'Téléconsultation', icon: Video, badge: null, path: '/patient/teleconsultation' },
    ]
  },
  {
    category: 'COMMUNICATION',
    icon: MessageCircle,
    isExpandable: true,
    items: [
      { id: 'messages', name: 'Messagerie', icon: MessageSquare, badge: '05', path: '/patient/messages' },
      { id: 'forum', name: 'Forum', icon: Users, badge: null, path: '/patient/forum' },
    ]
  },
  {
    category: 'SANTÉ',
    icon: Heart,
    isExpandable: true,
    items: [
      { id: 'prescriptions', name: 'Mes ordonnances', icon: Pill, badge: null, path: '/patient/prescriptions' },
      { id: 'products', name: 'Produits', icon: Pill, badge: null, path: '/patient/products' },
    ]
  },
  {
    category: 'PARAMÈTRES',
    icon: Settings,
    isExpandable: false,
    items: [
      { id: 'cart', name: 'Mon panier', icon: ShoppingCart, badge: null, path: '/patient/cart' },
      { id: 'orders', name: 'Mes commandes', icon: ClipboardList, badge: null, path: '/patient/orders' },
      { id: 'profile', name: 'Mon profil', icon: User, badge: null, path: '/patient/profile' },
    ]
  }
];

const PatientSidebar = ({ isDarkMode, isSidebarOpen: externalOpen, setIsSidebarOpen: setExternalOpen }) => {
  const [activeItem, setActiveItem] = useState('dashboard');
  const [isCollapsed] = useState(false);
  // lifted-state compatibility
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen = typeof externalOpen === 'boolean' ? externalOpen : internalMobileOpen;
  const setIsMobileOpen = (v) => {
    if (typeof setExternalOpen === 'function') setExternalOpen(v);
    else setInternalMobileOpen(v);
  };
  const navigate = useNavigate();

  const handleItemClick = (item) => {
    setActiveItem(item.id);
    if (item.path) {
      navigate(item.path);
    }
    if (window.innerWidth < 768) {
      setIsMobileOpen(false);
    }
  };

  // we render a flat list of items (no category headers)

  const toggleMobileMenu = () => setIsMobileOpen(!isMobileOpen);

  return (
    <>
      {/* Bouton burger mobile */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 bg-white dark:bg-slate-800 rounded-full p-2 shadow-lg border border-slate-200 dark:border-slate-700"
        onClick={toggleMobileMenu}
        aria-label="Ouvrir le menu"
      >
        {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Overlay mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 md:hidden"
          onClick={toggleMobileMenu}
        />
      )}

      {/* Sidebar principal */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full w-72
          ${isDarkMode
            ? 'bg-slate-800'
            : 'bg-white'}
          border-r ${isDarkMode ? 'border-green-700/60' : 'border-slate-200/60'}
          shadow-xl flex flex-col
          transition-transform duration-300
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
        style={{ minWidth: '16rem', maxWidth: '18rem' }}
      >
        {/* Header */}
        <div className={`p-6 border-b ${isDarkMode ? 'border-slate-700/60 bg-slate-800' : 'border-slate-200/60 bg-white'}`}>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg border overflow-hidden ${isDarkMode ? 'bg-slate-900 border-slate-700/30' : 'bg-white border-white/30'}`}>
                <img src="/assets/images/logo.png" alt="Logo" className="w-10 h-10 object-contain" />
              </div>
            </div>
            <div>
              <h1 className={`text-xl font-bold ${isDarkMode ? 'text-green-400' : 'text-green-600'}`}>AKATAS</h1>
              <p className={`${isDarkMode ? 'text-green-300' : 'text-green-500'} text-sm font-medium`}>Espace Patient</p>
            </div>
          </div>
        </div>

  {/* Menu Items avec scroll */}
  {/* custom-scrollbar: nicer rounded thumb + hover; works on WebKit and Firefox */}
  <div className="flex-1 py-6 overflow-y-auto custom-scrollbar">
          {/* Flattened items (no categories) */}
          <div className="space-y-1 px-4 mt-2">
            {menuItems.flatMap(section => section.items).map((item) => {
              const Icon = item.icon;
              const isActive = activeItem === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`
                    w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-left transition-all duration-300 group relative overflow-hidden
                    ${
                      isActive
                        ? 'bg-gradient-to-r from-green-500 to-green-700 text-white shadow-lg shadow-green-500/25 transform scale-[1.02]'
                        : isDarkMode
                          ? 'text-slate-200 hover:bg-green-700 hover:text-white hover:shadow-md'
                          : 'text-slate-700 hover:bg-green-100/80 hover:text-slate-900 hover:shadow-md'
                    }
                  `}
                  title={isCollapsed ? item.name : ''}
                >
                  <div className={`flex items-center ${isCollapsed ? 'justify-center w-full' : 'space-x-4'} relative z-10`}>
                    <div className={`p-2 rounded-lg transition-all duration-300 ${
                      isActive
                        ? 'bg-white/20'
                        : isDarkMode
                          ? 'bg-green-800 group-hover:bg-green-700'
                          : 'bg-green-100 group-hover:bg-green-200'
                    }`}>
                      <Icon
                        className={`w-5 h-5 transition-all duration-300 ${
                          isActive
                            ? 'text-white'
                            : isDarkMode
                              ? 'text-slate-400 group-hover:text-white'
                              : 'text-slate-600 group-hover:text-slate-800'
                        }`}
                      />
                    </div>
                    {!isCollapsed && (
                      <span className="font-semibold text-sm">{item.name}</span>
                    )}
                  </div>
                  {!isCollapsed && item.badge && (
                    <span className={`
                      px-2 py-1 rounded-full text-xs font-bold min-w-[2rem] text-center
                      ${isActive 
                        ? 'bg-white/20 text-white' 
                        : isDarkMode 
                          ? 'bg-green-700 text-green-300' 
                          : 'bg-green-200 text-green-600'
                      }
                    `}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
      {/* Inject minimal CSS for custom scrollbar to keep styles colocated and easy to tweak */}
      <style>{`
        /* Firefox */
        .custom-scrollbar { scrollbar-width: thin; scrollbar-color: rgba(34,197,94,0.5) transparent; }

        /* Webkit-based browsers */
        .custom-scrollbar::-webkit-scrollbar { width: 10px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(34,197,94,0.18);
          border-radius: 9999px;
          border: 3px solid transparent; /* creates padding effect */
          background-clip: padding-box;
          transition: background-color 120ms ease, transform 120ms ease;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(34,197,94,0.42);
          transform: translateX(-1px);
        }
        /* Dark mode tweak: if parent has bg-slate-800, use a subtler thumb */
        .dark .custom-scrollbar::-webkit-scrollbar-thumb { background-color: rgba(99,102,241,0.14); }
        .dark .custom-scrollbar { scrollbar-color: rgba(99,102,241,0.5) transparent; }
      `}</style>
    </>
  );
};

export default PatientSidebar;