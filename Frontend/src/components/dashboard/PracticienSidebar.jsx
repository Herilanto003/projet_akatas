import React, { useState, useEffect, useRef } from 'react';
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
  ShoppingCart
} from 'lucide-react';

const menuItems = [
  {
    category: 'TABLEAU DE BORD',
    icon: Home,
    isExpandable: false,
    items: [
      { id: 'dashboard', name: 'Tableau de bord', icon: Home, badge: null, path: '/practicien' },
    ]
  },
  {
    category: 'PATIENTS',
    icon: Users,
    isExpandable: true,
    items: [
      { id: 'patients-list', name: 'Liste des patients', icon: Users, badge: null, path: '/practicien/patients' },
      { id: 'forum', name: 'Forum', icon: Users, badge: null, path: '/practicien/forum' },
      { id: 'medical-records', name: 'Dossiers médicaux', icon: FileText, badge: null, path: '/practicien/medical-records' },
    ]
  },
  {
    category: 'PLANNING',
    icon: Calendar,
    isExpandable: true,
    items: [
      { id: 'appointments', name: 'Rendez-vous', icon: CalendarDays, badge: '12', path: '/practicien/appointments' },
      { id: 'waiting-list', name: 'File d\'attente', icon: ClipboardList, badge: '08', path: '/practicien/waiting-list' },
      { id: 'messages', name: 'Messages', icon: MessageCircle, badge: '05', path: '/practicien/messages' },
    ]
  },
  {
    category: 'PRATIQUE MÉDICALE',
    icon: Stethoscope,
    isExpandable: true,
    items: [
      { id: 'medical-acts', name: 'Actes médicaux', icon: Activity, badge: null, path: '/practicien/medical-acts' },
      { id: 'teleconsultation', name: 'Téléconsultation', icon: Video, badge: null, path: '/practicien/teleconsultation' },
      { id: 'products', name: 'Produits', icon: Pill, badge: null, path: '/practicien/products' },
    ]
  },
  {
    category: 'PARAMÈTRES',
    icon: Settings,
    isExpandable: false,
    items: [
      { id: 'profile', name: 'Mon profil', icon: User, badge: null, path: '/practicien/profile' },
      { id: 'help', name: 'Aide & Support', icon: HelpCircle, badge: null, path: '/practicien/help' },
      { id: 'cart', name: 'Mon panier', icon: ShoppingCart, badge: null, path: '/practicien/cart' },
      { id: 'orders', name: 'Mes commandes', icon: ClipboardList, badge: null, path: '/practicien/orders' },
    ]
  }
];

const PracticienSidebar = ({ isDarkMode, isSidebarOpen: externalOpen, setIsSidebarOpen: setExternalOpen }) => {
  const [activeItem, setActiveItem] = useState('dashboard');
  const [expandedSections, setExpandedSections] = useState(['TABLEAU DE BORD', 'PATIENTS', 'PLANNING']);
  const [isCollapsed] = useState(false);
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const scrollRef = useRef(null);
  const [showTopGradient, setShowTopGradient] = useState(false);
  const [showBottomGradient, setShowBottomGradient] = useState(false);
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

  const toggleSection = (sectionName) => {
    setExpandedSections(prev =>
      prev.includes(sectionName)
        ? prev.filter(name => name !== sectionName)
        : [...prev, sectionName]
    );
  };

  const toggleMobileMenu = () => setIsMobileOpen(!isMobileOpen);

  // update gradient visibility based on scroll position
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setShowTopGradient(el.scrollTop > 8);
    setShowBottomGradient(el.scrollTop < Math.max(0, max - 8));
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // initial state
    const max = el.scrollHeight - el.clientHeight;
    setShowTopGradient(el.scrollTop > 8);
    setShowBottomGradient(el.scrollTop < Math.max(0, max - 8));

    // attach listener
    el.addEventListener('scroll', handleScroll, { passive: true });
    // re-evaluate on resize in case heights change
    const onResize = () => handleScroll();
    window.addEventListener('resize', onResize);
    return () => {
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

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
              <p className={`${isDarkMode ? 'text-green-300' : 'text-green-500'} text-sm font-medium`}>Espace M</p>
            </div>
          </div>
        </div>

        {/* Flat Menu Items with nicer scroll */}
        <div className="relative flex-1 py-4">
          {/* top gradient (visible only when scrolled) */}
          <div className={`pointer-events-none absolute inset-x-0 top-0 h-6 transition-opacity duration-200 ${showTopGradient ? 'opacity-100' : 'opacity-0'} ${isDarkMode ? 'bg-gradient-to-b from-slate-800/90 to-transparent' : 'bg-gradient-to-b from-white/90 to-transparent'}`} />
          <div ref={scrollRef} onScroll={handleScroll} className="practicien-sidebar-scroll overflow-y-auto scroll-smooth max-h-[calc(100vh-6rem)] pr-3 md:pr-4" style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className="space-y-2 px-4">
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
            <div className="h-6" />
          </div>
          {/* bottom gradient (visible only when not scrolled to bottom) */}
          <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-6 transition-opacity duration-200 ${showBottomGradient ? 'opacity-100' : 'opacity-0'} ${isDarkMode ? 'bg-gradient-to-t from-slate-800/90 to-transparent' : 'bg-gradient-to-t from-white/90 to-transparent'}`} />
        </div>
      </aside>
    </>
  );
};

export default PracticienSidebar;

// Scoped scrollbar CSS for the sidebar (webkit-based browsers). This keeps styles local
// and provides a rounded, subtle thumb for a nicer scroll look.
// Note: non-webkit browsers will fallback to native scrollbars.
const style = document.createElement('style');
style.innerHTML = `
.practicien-sidebar-scroll::-webkit-scrollbar { width: 8px; }
.practicien-sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
.practicien-sidebar-scroll::-webkit-scrollbar-thumb { background-color: rgba(34,197,94,0.22); border-radius: 9999px; border: 2px solid transparent; background-clip: padding-box; }
.practicien-sidebar-scroll::-webkit-scrollbar-thumb:hover { background-color: rgba(34,197,94,0.32); }
.practicien-sidebar-scroll { scrollbar-color: rgba(34,197,94,0.22) transparent; scrollbar-width: thin; }
`;
document.head.appendChild(style);