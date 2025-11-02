import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Hero from './page/landingPage/Hero';
import AdminDashboard from './page/dashboardAdmin/AdminDashboard';
import PatientDashboard from './page/dashboardPatient/PatientDashboard';
import PracticienDashboard from './page/dashboardPracticien/PracticienDashboard';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoginForm from './page/auth/LoginForm';
import RegisterForm from './page/auth/RegisterForm';
import PublicRoute from './components/common/PublicRoute'; // Ajout import
import { CartProvider } from './context/CartContext';

function App() {
  return (
    <CartProvider>
    <Routes>
      {/* Landing page et routes publiques protégées par PublicRoute */}
      <Route
        path="/*"
        element={
          <PublicRoute>
            <Hero />
          </PublicRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginForm />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterForm />
          </PublicRoute>
        }
      />

      {/* Protected admin routes */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Protected patient routes */}
      <Route
        path="/patient/*"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <PatientDashboard />
          </ProtectedRoute>
        }
      />

      {/* Protected practicien routes */}
      <Route
        path="/practicien/*"
        element={
          <ProtectedRoute allowedRoles={['practicien']}>
            <PracticienDashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
    </CartProvider>
  );
}

export default App;