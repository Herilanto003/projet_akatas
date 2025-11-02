import React, { useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import PatientNavbar from "../../components/dashboard/PatientNavbar";
import PatientSidebar from "../../components/dashboard/PatientSidebar";
import ForumPage from "../../components/common/ForumPage";
import RdvPatientPage from "./RdvPatientPage";
import PatientProfilePage from "./PatientProfilePage";
import PatientWaitlistPage from "./PatientWaitlistPage";
import TeleconsultationPage from "../teleconsultation/TeleconsultationPage";
import MessagePatientPage from "./MessagePatientPage";
import PatientProducts from "./PatientProducts";
import CartPage from "./CartPage";
import PatientOrders from "./PatientOrders";
import PatientDashboardStats from "./PatientDashboardStats";
import PrescriptionsPage from "./PrescriptionsPage";

export default function PatientDashboard() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  return (
    <div className={`flex min-h-screen transition-colors ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <PatientSidebar isDarkMode={isDarkMode} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
      <div className="flex-1 flex flex-col">
        <PatientNavbar isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
  <main className={`flex-1 p-4 transition-colors ${isDarkMode ? 'bg-slate-900' : 'bg-slate-50'} pt-16 md:pt-20 md:ml-72` }>
          <Routes>
            <Route path="/" element={<PatientDashboardStats isDarkMode={isDarkMode} />} />
            <Route path="forum" element={<ForumPage isDarkMode={isDarkMode} />} />
            <Route path="appointments" element={<RdvPatientPage isDarkMode={isDarkMode} />} />
            <Route path="profile" element={<PatientProfilePage isDarkMode={isDarkMode} />} />
            <Route path="queue" element={<PatientWaitlistPage isDarkMode={isDarkMode} />} />
            {/* ⬇️ relative route, no leading slash */}
            <Route path="teleconsultation/:roomName" element={<TeleconsultationPage isDarkMode={isDarkMode} />} />
            <Route path="messages" element={<MessagePatientPage isDarkMode={isDarkMode}/>}/>
            <Route path="products" element={<PatientProducts isDarkMode={isDarkMode}/>} />
            <Route path="prescriptions" element={<PrescriptionsPage isDarkMode={isDarkMode} />} />
            <Route path="cart" element={<CartPage isDarkMode={isDarkMode}/>} />
            <Route path="orders" element={<PatientOrders isDarkMode={isDarkMode}/>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
