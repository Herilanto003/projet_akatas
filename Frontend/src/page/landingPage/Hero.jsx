import React, { useState, useEffect } from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';
import Header from '../../components/landingPage/Header';
import Home from '../../components/landingPage/Home';
import LoginForm from '../auth/LoginForm';
import RegisterForm from '../auth/RegisterForm';
import Footer from '../../components/landingPage/Footer';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ForumPage from '../../components/common/ForumPage';

export default function Hero() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simule un chargement initial
    const timer = setTimeout(() => setIsLoading(false), 700);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white z-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  return (
    <div>
      <Routes>
        {/* Route englobante pour afficher Header et Footer sur toutes les pages */}
        <Route
          path="/"
          element={
            <>
              <Header />
              <Outlet />
              <Footer />
            </>
          }
        >
          {/* Route pour la page principale */}
          <Route index element={<Home />} />
          <Route path="login" element={<LoginForm />} />
          <Route path="register" element={<RegisterForm />} />
          <Route path="forum" element={<ForumPage />} />
          {/* Ajoutez d'autres routes ici si besoin */}
        </Route>
      </Routes>
    </div>
  );
}