import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import AdminSidebar from '../../components/dashboard/AdminSidebar';
import AdminNavbar from '../../components/dashboard/AdminNavabar';
// 👉 IMPORT DU COMPOSANT DE GESTION DE PRODUIT
import ProductManagement from './ProductManagement';
import UserManagement from './UsersManagements';
import Fournisseur from './Fournisseurs';
// Correction : Vérifie que le fichier existe bien dans ce dossier et qu'il exporte par défaut
import ForumPage from '../../components/common/ForumPage';
import AdminPublicationManagement from './PublicationManagement';
import RdvAdminPage from './RdvAdminPage';
import FileAttenteAdminPage from './FileAttenteAdminPage';
import MessageAdminPage from './MessageAdminPage';
import MatiereManagement from './MatiereManagement';
import OrdersManagement from './OrdersManagement';
import AdminDashboardStats from './AdminDashboardStats';

export default function AdminDashboard() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  // Control sidebar open state at layout level so navbar can toggle it on mobile
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Layout notes (FR) :
  // - Sidebar : placé en fixed sur les écrans md+ (md:fixed) pour rester visible lors du scroll.
  // - Navbar  : placé en fixed en haut (z-50). Sur écrans md+ il est décalé à droite de la sidebar (left-64).
  // - Main    : reçoit un padding top pour éviter que le contenu ne soit masqué par la navbar,
  //             et une margin-left responsive pour laisser de la place à la sidebar.
  //
  // Ajuste les classes (w-64, pt-20, etc.) si ta navbar/sidebar ont d'autres hauteurs/largeurs.
  return (
    <div className={`flex min-h-screen transition-colors ${isDarkMode ? 'bg-slate-900 text-gray-100' : 'bg-slate-50 text-gray-900'}`}>
      {/* Sidebar */}
      {/* md:fixed → sidebar fixe sur écrans medium et plus ; sur mobile elle reste en flux normal */}
      <aside className="md:fixed md:inset-y-0 md:left-0 md:w-64 w-full z-40">
        <AdminSidebar isDarkMode={isDarkMode} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
      </aside>

      {/* Main area (décalée à droite de la sidebar sur md+) */}
      {/* ml-0 on mobile, ml-64 on md+ to account for fixed sidebar width */}
      <div className="flex-1 flex flex-col md:ml-64">
        {/* Navbar : fixed top, décalée à gauche sur md+ pour laisser la sidebar */}
        {/* Sur mobile left-0 pour occuper toute la largeur */}
        <header className="fixed top-0 left-0 right-0 md:left-64 z-50">
          <AdminNavbar isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
        </header>

        {/* Main content */}
        {/* pt-20 → laisse de l'espace pour la navbar fixe (ajuste si ta navbar a une autre hauteur) */}
        <main className={`flex-1 p-4 pt-20 transition-colors ${isDarkMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
          <div className="max-w-7xl mx-auto w-full">
            <Routes>
            {/* Route par défaut pour /admin */}
            <Route index element={<AdminDashboardStats isDarkMode={isDarkMode} />} />
            {/* ✅ Route vers la page Produits */}
            <Route path="products" element={<ProductManagement isDarkMode={isDarkMode} />} />
            <Route path="orders" element={<OrdersManagement isDarkMode={isDarkMode}  />} />
            <Route path="appointments" element={<RdvAdminPage isDarkMode={isDarkMode} />} />
            <Route path="users" element={<UserManagement isDarkMode={isDarkMode} />} />
            <Route path="suppliers" element={<Fournisseur isDarkMode={isDarkMode} />} />
            <Route path="forum" element={<ForumPage isDarkMode={isDarkMode}  />} />
            <Route path="publication" element={<AdminPublicationManagement isDarkMode={isDarkMode} />}/>
            <Route path="queue" element={<FileAttenteAdminPage isDarkMode={isDarkMode} />} />
            <Route path="messages" element={<MessageAdminPage isDarkMode={isDarkMode} />}/>
            <Route path="materials" element={<MatiereManagement isDarkMode={isDarkMode} />} />
            {/* Autres routes */}
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}