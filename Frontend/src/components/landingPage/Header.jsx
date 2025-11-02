import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Menu } from 'lucide-react';

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${isScrolled ? 'bg-white/60 shadow-md' : 'bg-transparent'}`}>
      <div className="container mx-auto px-4 sm:px-6 py-4">
        <nav className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-r from-gray-50 to-gray-50 rounded-full flex items-center justify-center">
              <img src="/assets/images/logo.png" alt="logo" className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <span className={`text-lg sm:text-xl font-bold hover:text-green-600 ${isScrolled ? 'text-emerald-500' : 'text-white'}`}>
              AKATAS
            </span>
          </Link>

          {/* Navigation Desktop */}
          <div className="hidden md:flex items-center space-x-8">
            <Link 
              to="/" 
              className={`hover:text-green-600 transition-colors ${isScrolled ? 'text-black' : 'text-white'}`}
            >
              Accueil
            </Link>
            <Link 
              to="/services" 
              className={`hover:text-green-600 transition-colors ${isScrolled ? 'text-black' : 'text-white'}`}
            >
              Services
            </Link>
            <Link 
              to="/forum" 
              className={`hover:text-green-600 transition-colors ${isScrolled ? 'text-black' : 'text-white'}`}
            >
              Forum
            </Link>
            <Link 
              to="/contact" 
              className={`hover:text-green-600 transition-colors ${isScrolled ? 'text-black' : 'text-white'}`}
            >
              Contact
            </Link>
          </div>

          {/* CTA Buttons Desktop */}
          <div className="hidden md:flex items-center space-x-3">
            <Link 
              to="/register" 
              className={`border px-4 py-2 rounded-full hover:bg-white hover:text-black transition-all duration-300 text-sm ${
                isScrolled 
                  ? 'border-green-600 text-green-600' 
                  : 'border-white text-white'
              }`}
            >
              Inscription
            </Link>
            <Link 
              to="/login" 
              className="bg-gradient-to-r from-green-400 to-green-700 text-white px-4 py-2 rounded-full hover:from-gray-50 hover:to-gray-100 transition-all duration-300 shadow-lg hover:shadow-xl hover:text-black text-sm"
            >
              Connexion
            </Link>
          </div>

          {/* Menu Mobile */}
          <div className="md:hidden flex items-center space-x-2">
            {/* Boutons CTA version mobile réduite */}
            <Link 
              to="/register" 
              className={`border px-3 py-1 rounded-full hover:bg-white hover:text-black transition-all duration-300 text-xs ${
                isScrolled 
                  ? 'border-green-600 text-green-600' 
                  : 'border-white text-white'
              }`}
            >
              Inscription
            </Link>
            <Link 
              to="/login" 
              className="bg-gradient-to-r from-green-400 to-green-700 text-white px-3 py-1 rounded-full hover:from-gray-50 hover:to-gray-100 transition-all duration-300 shadow-lg hover:shadow-xl hover:text-black text-xs"
            >
              Connexion
            </Link>
            
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="ml-2"
            >
              <Menu className={`w-6 h-6 ${isScrolled ? 'text-black' : 'text-white'}`} />
            </button>
          </div>
        </nav>

        {/* Menu mobile déroulant */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-4 bg-white/95 rounded-lg shadow-lg p-4 animate-fade-in">
            <div className="flex flex-col space-y-4">
              <Link 
                to="/" 
                className="text-black hover:text-green-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Accueil
              </Link>
              <Link 
                to="/services" 
                className="text-black hover:text-green-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Services
              </Link>
              <Link 
                to="/forum" 
                className="text-black hover:text-green-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Forum
              </Link>
              <Link 
                to="/produits" 
                className="text-black hover:text-green-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Produits
              </Link>
              <Link 
                to="/contact" 
                className="text-black hover:text-green-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Contact
              </Link>
              <div className="border-t border-gray-200 pt-4 mt-2">
                <Link 
                  to="/register" 
                  className="block text-center border border-green-600 text-green-600 px-4 py-2 rounded-full hover:bg-green-600 hover:text-white transition-all duration-300 mb-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Inscription
                </Link>
                <Link 
                  to="/login" 
                  className="block text-center bg-gradient-to-r from-green-400 to-green-700 text-white px-4 py-2 rounded-full hover:from-gray-50 hover:to-gray-100 transition-all duration-300 hover:text-black"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Connexion
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;