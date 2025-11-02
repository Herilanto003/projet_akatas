import {
  Mail,
  Phone,
  MapPin,
  Facebook,
  Heart,
  ArrowUp
} from 'lucide-react';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-gradient-to-br from-slate-900 via-green-900 to-slate-900 text-white">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* À propos */}
          <div className="space-y-4">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              MonSite
            </h3>
            <p className="text-gray-300 leading-relaxed">
              Créons ensemble des expériences digitales exceptionnelles qui marquent les esprits et transforment les idées en réalité.
            </p>
            <div className="flex space-x-4">
              <a
                href="#"
                className="p-2 rounded-full bg-white/10 backdrop-blur-sm transition-all duration-300 hover:bg-white/20 hover:scale-110 hover:text-blue-400"
              >
                <Facebook size={20} />
              </a>
            </div>
          </div>

          {/* Liens rapides */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-purple-300">Liens Rapides</h4>
            <ul className="space-y-2">
              {['Accueil', 'À propos', 'Services', 'Portfolio', 'Blog', 'Contact'].map((item, idx) => (
                <li key={idx}>
                  <a
                    href="#"
                    className="text-gray-300 hover:text-purple-400 transition-colors duration-200 hover:translate-x-1 inline-block"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-purple-300">Contact</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 text-gray-300">
                <div className="p-2 rounded-lg bg-purple-500/20">
                  <Mail size={16} />
                </div>
                <span>Manoelamamy@gmail.com</span>
              </div>
              <div className="flex items-center space-x-3 text-gray-300">
                <div className="p-2 rounded-lg bg-purple-500/20">
                  <Phone size={16} />
                </div>
                <span>+261 34 57 390 31</span>
              </div>
              <div className="flex items-center space-x-3 text-gray-300">
                <div className="p-2 rounded-lg bg-purple-500/20">
                  <MapPin size={16} />
                </div>
                <span>303 RN7, Fianarantsoa</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-purple-500/30 bg-black/30">
        <div className="container mx-auto px-6 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-2 text-gray-300">
              <span>© 2025 Atasas Fait avec Amour Mi amor</span>
              <Heart size={16} className="text-red-400 animate-pulse" />
              <span>en France</span>
            </div>
            <div className="flex items-center space-x-6">
              <a href="#" className="text-gray-300 hover:text-purple-400 transition-colors duration-200 text-sm">
                Mentions légales
              </a>
              <a href="#" className="text-gray-300 hover:text-purple-400 transition-colors duration-200 text-sm">
                Politique de confidentialité
              </a>
              <button
                onClick={scrollToTop}
                className="p-2 rounded-full bg-purple-500/20 hover:bg-purple-500/30 transition-all duration-200 hover:scale-110"
                aria-label="Retour en haut"
              >
                <ArrowUp size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}