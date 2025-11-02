import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from "react-router-dom";
import {
  // Les icônes restent les mêmes
  Calendar,
  MessageCircle,
  Users,
  UserCheck,
  Clock,
  Home,
  Package,
  Building2,
  Pill,
  CreditCard,
  BarChart3,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

const menuItems = [
  {
    category: 'TABLEAU DE BORD',
    icon: Home,
    isExpandable: false,
    items: [
      { id: 'dashboard', name: 'Tableau de bord', icon: Home, badge: null, path: '/admin' },
    ]
  },
  {
    category: 'ACTIVITÉS',
    icon: Calendar,
    isExpandable: true,
    items: [
      { id: 'appointments', name: 'Rendez-vous', icon: Calendar, badge: '12', path: '/admin/appointments' },
      { id: 'messages', name: 'Messages', icon: MessageCircle, badge: '03', path: '/admin/messages' },
      { id: 'forum', name: 'Forum', icon: HelpCircle, badge: '05', path: '/admin/forum' },
      { id: 'queue', name: 'File d\'attente', icon: Clock, badge: '08', path: '/admin/queue' },
    ]
  },
  {
    category: 'GESTION',
    icon: Users,
    isExpandable: true,
    items: [
      { id: 'users', name: 'Utilisateurs', icon: Users, badge: null, path: '/admin/users' },
      { id: 'patients', name: 'Patients', icon: UserCheck, badge: null },
      { id: 'practiciens', name: 'Practiciens', icon: UserCheck, badge: null },
    ]
  },
  {
    category: 'INVENTAIRE',
    icon: Package,
    isExpandable: true,
    items: [
      { id: 'products', name: 'Produits', icon: Package, badge: null, path: '/admin/products' },
      { id: 'suppliers', name: 'Fournisseurs', icon: Building2, badge: null, path: '/admin/suppliers' },
      { id: 'materials', name: 'Matières premières', icon: Pill, badge: null, path: '/admin/materials' },
      { id: 'publication', name: 'Publication', icon: BarChart3, badge: null, path: '/admin/publication'}
    ]
  },
  {
    category: 'FINANCES',
    icon: CreditCard,
    isExpandable: true,
    items: [
      { id: 'orders', name: 'Commandes', icon: CreditCard, badge: null, path: '/admin/orders' },
      { id: 'payments', name: 'Paiements', icon: CreditCard, badge: null },
      { id: 'statistics', name: 'Statistiques', icon: BarChart3, badge: null },
    ]
  },
];

// Le prop isDarkMode a été retiré
const AdminSidebar = ({ isDarkMode, isSidebarOpen: externalOpen, setIsSidebarOpen: setExternalOpen }) => {
  const [activeItem, setActiveItem] = useState('appointments'); // On peut définir un item actif par défaut
  const [expandedSections, setExpandedSections] = useState(['ACTIVITÉS', 'GESTION']); // Sections ouvertes par défaut
  const [isCollapsed] = useState(false);
  // Prefer external control if provided (lifted state). Keep internal fallback for backward compatibility.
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

  const toggleSection = (sectionName) => {
    setExpandedSections(prev =>
      prev.includes(sectionName)
        ? prev.filter(name => name !== sectionName)
        : [...prev, sectionName]
    );
  };

  const toggleMobileMenu = () => setIsMobileOpen(prev => !prev);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMobileOpen]);

  // Close on Escape key and restore focus
  const burgerButtonRef = useRef(null);
  const firstFocusableRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isMobileOpen) {
        setIsMobileOpen(false);
        burgerButtonRef.current?.focus();
      }
      // Basic focus trap: Tab should not escape the sidebar when open
      if (e.key === 'Tab' && isMobileOpen && firstFocusableRef.current) {
        // If shift+tab on the first element, move focus to the last focusable inside the sidebar (simple approach)
        // Full focus-trap library would be more robust but keep it minimal here.
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileOpen]);

  // Track whether we are in mobile layout to avoid directly accessing window in render
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : true);
  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      // If switching to desktop, ensure mobile menu is closed
      if (!mobile) setIsMobileOpen(false);
    };
    window.addEventListener('resize', onResize);
    // initial sync
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <>
      {/* Bouton burger mobile */}
      <button
        ref={burgerButtonRef}
        className={`md:hidden fixed top-4 left-4 z-60 rounded-full p-2 shadow-lg ${isDarkMode ? 'bg-slate-800 text-slate-100 border border-slate-700' : 'bg-white border border-slate-200'}`}
        onClick={toggleMobileMenu}
        aria-label={isMobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
        aria-expanded={isMobileOpen}
        aria-controls="admin-sidebar"
      >
        {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Overlay mobile */}
      {isMobileOpen && isMobile && (
        <div
          className="fixed inset-0 bg-black/30 z-50 md:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar principal */}
      <aside
        className={`
          fixed md:relative top-0 left-0 ${isMobileOpen ? 'z-60' : 'z-50'} h-full w-72
          ${isDarkMode
            ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-slate-700'
            : 'bg-gradient-to-br from-slate-50 via-white to-slate-100 border-slate-200/60'
          }
          border-r
          shadow-xl flex flex-col
          transition-transform duration-300 ease-in-out
          ${isMobileOpen ? 'translate-x-0 md:translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
        style={{ minWidth: '16rem', maxWidth: '18rem' }}
        id="admin-sidebar"
        role="navigation"
        aria-hidden={isMobile && !isMobileOpen}
      >
        {/* Header */}
        <div className={isDarkMode ? 'p-6 border-b border-slate-700 bg-slate-900/40' : 'p-6 border-b border-slate-200/60 bg-white'}>
          <div className="flex items-center space-x-4">
              <div className="relative">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg border overflow-hidden ${isDarkMode ? 'bg-white/6 border-slate-700' : 'bg-white border-white/30'}`}>
                <img src="/assets/images/logo.png" alt="Logo" className={`w-10 h-10 object-contain ${isDarkMode ? 'drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]' : ''}`} />
              </div>
            </div>
            <div>
              <h1 className={isDarkMode ? 'text-xl font-bold text-emerald-300' : 'text-xl font-bold text-green-600'}>AKATAS</h1>
              <p className={isDarkMode ? 'text-slate-300 text-sm font-medium' : 'text-greenS-500 text-sm font-medium'}>Tableau de bord Admin</p>
            </div>
            {/* Close button visible on mobile inside the sidebar for convenience */}
            <div className="ml-auto md:hidden">
              <button
                ref={firstFocusableRef}
                className={`p-2 rounded-full ${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-700'} shadow-md`}
                onClick={() => setIsMobileOpen(false)}
                aria-label="Fermer le menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Menu Items avec scroll */}
        <div className="flex-1 py-6 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
          {menuItems.map((section, sectionIndex) => (
            <div key={sectionIndex} className="mb-6">
              {/* Section Header */}
              <div className="px-4">
                {section.isExpandable ? (
                  <button
                    onClick={() => toggleSection(section.category)}
                    className={`w-full flex items-center justify-between px-2 py-2 rounded-lg transition-colors group ${isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-100/50'}`}
                  >
                    <div className="flex items-center space-x-2">
                      <div className="w-1 h-4 rounded-full bg-gradient-to-br from-green-500 via-green-600 to-green-700"></div>
                      <h3 className={isDarkMode ? 'text-xs font-bold uppercase tracking-widest text-slate-300' : 'text-xs font-bold uppercase tracking-widest text-slate-500'}>
                        {section.category}
                      </h3>
                    </div>
                    <div className="transition-transform duration-200">
                      {expandedSections.includes(section.category) ?
                        <ChevronDown className={`w-4 h-4 ${isDarkMode ? 'text-slate-300' : 'text-slate-400'}`} /> :
                        <ChevronRight className={`w-4 h-4 ${isDarkMode ? 'text-slate-300' : 'text-slate-400'}`} />
                      }
                    </div>
                  </button>
                ) : (
                  <div className="flex items-center space-x-2 px-2 py-2">
                    <div className="w-1 h-4 rounded-full bg-gradient-to-br from-green-500 via-green-600 to-green-700"></div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      {section.category}
                    </h3>
                  </div>
                )}
              </div>
              {/* Menu Items */}
              {(!section.isExpandable || expandedSections.includes(section.category)) && (
                  <div className="space-y-1 px-4 mt-2">
                  {section.items.map((item) => {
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
                              ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/25 transform scale-[1.02]'
                              : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 hover:shadow-md'
                          }
                        `}
                        title={isCollapsed ? item.name : ''}
                      >
                        <div className={`flex items-center ${isCollapsed ? 'justify-center w-full' : 'space-x-4'} relative z-10`}>
                          <div className={`p-2 rounded-lg transition-all duration-300 ${isActive ? (isDarkMode ? 'bg-emerald-600/20' : 'bg-white/20') : (isDarkMode ? 'bg-slate-700 group-hover:bg-slate-600' : 'bg-slate-100 group-hover:bg-slate-200')}`}>
                            <Icon
                              className={`w-5 h-5 transition-all duration-300 ${isActive ? 'text-white' : (isDarkMode ? 'text-slate-300 group-hover:text-slate-100' : 'text-slate-600 group-hover:text-slate-800')}`}
                            />
                          </div>
                          {!isCollapsed && (
                            <span className="font-semibold text-sm">{item.name}</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;