import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';

const PublicRoute = ({ children }) => {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated()) {
    // Redirige selon le rôle
    const role = user?.role?.toLowerCase();
    if (role === 'admin') return <Navigate to="/admin" />;
    if (role === 'practicien') return <Navigate to="/practicien" />;
    if (role === 'patient') return <Navigate to="/patient" />;
    return <Navigate to="/" />;
  }

  return children;
};

export default PublicRoute;