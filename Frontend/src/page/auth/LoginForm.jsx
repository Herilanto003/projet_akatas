import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import backgroundImg from '../../assets/images/pervenche1.jpg';

const LoginForm = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    motDePasse: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [successModal, setSuccessModal] = useState(false);

  // Gère la saisie des champs du formulaire
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Fonction pour retourner à la landing page
  const handleBackToLanding = () => {
    navigate('/');
  };

  // Soumission du formulaire de connexion
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Utilisation du service axios (authAPI)
      const data = await authAPI.login(formData);
      if (data.token) {
        login(data.token, data.user);
        setSuccessModal(true);
        setTimeout(() => {
          setSuccessModal(false);
          const role = data.user.role?.toLowerCase();
          if (role === 'admin') {
            navigate('/admin');
          } else if (role === 'practicien') {
            navigate('/practicien');
          } else if (role === 'patient') {
            navigate('/patient');
          } else {
            navigate('/');
          }
        }, 1500);
      } else {
        alert(data.message || 'Erreur de connexion');
      }
    } catch {
      alert('Erreur serveur');
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 relative bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${backgroundImg})` }}
    >
      <div className="flex item"></div>
      <div className="absolute inset-0 bg-black/40"></div>
      
      {/* BOUTON DE RETOUR VERS LA LANDING PAGE */}
      <button
        onClick={handleBackToLanding}
        className="absolute top-4 left-4 z-20 flex items-center text-white hover:text-green-400 transition-colors duration-200 border-amber-50"
        aria-label="Retour à la page d'accueil"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Retour
      </button>
      
      <div className="relative z-10 w-full max-w-md mx-4">
        {/* Modale de succès affichée en haut à droite */}
        {successModal && (
          <div className="fixed top-6 right-6 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center space-x-2 animate-fade-in">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Connexion réussie</span>
          </div>
        )}
        <div className="bg-black/60 backdrop-blur-sm rounded-xl p-6 border border-gray-700 shadow-xl">
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold text-white">Connexion</h2>
            <p className="text-gray-300 mt-2 text-sm">
              Bienvenue sur AKATAS - Connectez-vous pour continuer
            </p>
          </div>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-1">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="votre@email.com"
                className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                required
              />
            </div>
            <div className="relative">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-gray-300 text-sm font-medium">
                  Mot de passe
                </label>
                <Link 
                  to="/mot-de-passe-oublie" 
                  className="text-green-500 hover:text-green-400 text-xs"
                >
                  Mot de passe oublié ?
                </Link>
              </div>
              <input
                type={showPassword ? "text" : "password"}
                name="motDePasse"
                value={formData.motDePasse}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                required
                minLength="6"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-8 text-gray-400 hover:text-green-400"
                tabIndex={-1}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {showPassword ? (
                  // Icône œil barré
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5.523 0-10-4.477-10-10a9.96 9.96 0 012.122-6.126M6.343 6.343A9.96 9.96 0 012 9c0 5.523 4.477 10 10 10 1.657 0 3.22-.403 4.584-1.117M17.657 17.657A9.96 9.96 0 0022 15c0-5.523-4.477-10-10-10-1.657 0-3.22.403-4.584 1.117M9.88 9.88a3 3 0 104.24 4.24" />
                  </svg>
                ) : (
                  // Icône œil ouvert
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zm6 0c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z" />
                  </svg>
                )}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-green-500 focus:ring-green-500 border-gray-600 rounded bg-gray-800"
                />
                <label htmlFor="remember-me" className="ml-2 block text-xs text-gray-300">
                  Se souvenir de moi
                </label>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition duration-200 mt-4"
            >
              Se connecter
            </button>
            <button className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12.545 10.239v3.821h5.445c-0.712 2.315-2.647 3.972-5.445 3.972-3.332 0-6.033-2.701-6.033-6.032s2.701-6.032 6.033-6.032c1.498 0 2.866 0.549 3.921 1.453l2.814-2.814c-1.784-1.664-4.153-2.675-6.735-2.675-5.522 0-10 4.477-10 10s4.478 10 10 10c8.396 0 10-7.496 10-10 0-0.671-0.069-1.325-0.189-1.955h-9.811z"/>
              </svg>
              Continuer avec Google
            </button>
          </form>
          <div className="mt-6 text-center text-sm text-gray-300">
            Pas encore de compte ?{' '}
            <Link 
              to="/register" 
              className="text-green-500 hover:text-green-400 font-medium"
            >
              Créer un compte
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;