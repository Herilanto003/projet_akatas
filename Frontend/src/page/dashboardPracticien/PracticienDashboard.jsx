import React, { useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import PracticienNavbar from "../../components/dashboard/PracticienNavbar";
import PracticienSidebar from "../../components/dashboard/PracticienSidebar";
import ForumPage from "../../components/common/ForumPage";
import RdvPracticienPage from "./RdvPracticienPage";
import PracticienProfilePage from "./PracticienProfilePage";
import PracticienWaitlistPage from "./PracticienWaitlistPage";
import PracticienPatientsPage from "./PatientListPage";
import TeleconsultationPage from "../teleconsultation/TeleconsultationPage";
import MessagePracticienPage from "./MessagePracticienPage";
import PracticienProducts from "./PracticienProducts";
import PracticienCartPage from "./PracticienCartPage";
import PracticienOrders from "./PracticienOrders";
import PracticienDashboardStats from "./PracticienDashboardStats";

export default function PracticienDashboard() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);
  const rootClass = isDarkMode ? 'flex min-h-screen bg-gray-900 text-gray-100 transition-colors' : 'flex min-h-screen bg-slate-50 transition-colors';
  const mainClass = isDarkMode ? 'flex-1 p-4 bg-gray-900 transition-colors' : 'flex-1 p-4 bg-slate-50 transition-colors';

  return (
    <div className={rootClass}>
        <PracticienSidebar isDarkMode={isDarkMode} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
      <div className="flex-1 flex flex-col">
          <PracticienNavbar isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
  <main className={`${mainClass} pt-16 md:pt-20 md:ml-72`}>
          <Routes>
            <Route path="/" element={<PracticienDashboardStats isDarkMode={isDarkMode} />} />
            <Route path="forum" element={<ForumPage isDarkMode={isDarkMode} />} />
            <Route path="appointments" element={<RdvPracticienPage isDarkMode={isDarkMode} />} />
            <Route path="profile" element={<PracticienProfilePage isDarkMode={isDarkMode} />} />
            <Route path="waiting-list" element={<PracticienWaitlistPage isDarkMode={isDarkMode} />} />
            <Route path="patients" element={<PracticienPatientsPage isDarkMode={isDarkMode} />} />
            {/* ⬇️ relative route, no leading slash */}
            <Route path="teleconsultation/:roomName" element={<TeleconsultationPage isDarkMode={isDarkMode} />} />
            <Route path="messages" element={<MessagePracticienPage isDarkMode={isDarkMode} />}/>
            <Route path="products" element={<PracticienProducts isDarkMode={isDarkMode} />} />
            <Route path="cart" element={<PracticienCartPage isDarkMode={isDarkMode} />} />
            <Route path="orders" element={<PracticienOrders isDarkMode={isDarkMode} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
