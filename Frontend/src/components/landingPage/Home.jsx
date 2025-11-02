import React from "react";
import { Phone, ArrowRight } from "lucide-react";
// import ProductsList from "./ProductsList";

const API_ORIGIN = (() => {
  const base = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
  return base.replace(/\/api$/, "");
})();

const Home = () => {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* ==================== VIDÉO DE FOND ==================== */}
      <div className="absolute inset-0">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover"
        >
          <source src="/assets/images/back.mp4" type="video/mp4" />
          Votre navigateur ne supporte pas la balise vidéo.
        </video>

        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/40 z-10"></div>
      </div>

      {/* ==================== CONTENU PRINCIPAL ==================== */}
      <div className="relative z-20 container mx-auto px-8 pt-25 pb-25">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* ----------- COLONNE GAUCHE : TEXTE ----------- */}
          <div className="space-y-8">
            {/* Titre et sous-titre */}
            <div className="space-y-8">
              <h1 className="text-4xl lg:text-5xl font-bold text-white leading-tight">
                Vous n'êtes pas seuls —<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-300 to-emerald-400">
                  on est là pour vous aider
                </span>
              </h1>

              <p className="text-lg text-gray-200 leading-relaxed max-w-lg">
                Des rendez-vous médicaux au soutien quotidien — nous vous
                mettons en relation avec des praticiens qualifiés pour vous
                aider, au moment où vous en avez le plus besoin.
              </p>
            </div>

            {/* Boutons d'action */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button className="bg-gradient-to-r from-green-400 to-green-600 text-white px-8 py-4 rounded-full hover:from-purple-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2 group">
                <span className="font-semibold">Commencer maintenant</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              {/*          <button className="border-2 border-white/30 text-white px-8 py-4 rounded-full hover:bg-white/10 transition-all duration-300 backdrop-blur-sm">
                Voir plus
              </button>
              */}
            </div>

            {/* Statistiques */}
            <div className="grid grid-cols-3 gap-4 pt-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">500+</div>
                <div className="text-sm text-gray-300">Familles aidées</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-white">24/7</div>
                <div className="text-sm text-gray-300">Support disponible</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-white">99%</div>
                <div className="text-sm text-gray-300">
                  Taux de satisfaction
                </div>
              </div>
            </div>
          </div>

          {/* ----------- COLONNE DROITE : CARTES INTERACTIVES ----------- */}
          <div className="relative -mt-4">
            {/* Animation de papillons au-dessus de la carte - MODIFIÉ */}
            <div className="flex justify-center mb-6">
              <div className="relative w-40 h-40 flex items-center justify-center">
                {/* Papillon principal au centre */}
                <div
                  className="absolute animate-flutter"
                  style={{ animationDuration: "3s", animationDelay: "0s" }}
                >
                  <svg
                    className="w-16 h-16 text-purple-400 drop-shadow-lg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 2C9.33 2 7 4.33 7 7c0 1.75 1.25 3 3 3s3-1.25 3-3c0-2.67-2.33-5-5-5zm0 2c1.67 0 3 1.33 3 3s-1.33 3-3 3-3-1.33-3-3 1.33-3 3-3zm-8 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm16 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm-8.5 2c-2.5 0-4.5 2-4.5 4.5s2 4.5 4.5 4.5 4.5-2 4.5-4.5-2-4.5-4.5-4.5zm0 2c1.5 0 2.5 1 2.5 2.5s-1 2.5-2.5 2.5-2.5-1-2.5-2.5 1-2.5 2.5-2.5z" />
                  </svg>
                </div>

                {/* Papillons qui volent autour */}
                <div className="absolute w-full h-full">
                  {/* Papillon bleu */}
                  <div
                    className="absolute top-2 left-2 animate-flutter"
                    style={{ animationDuration: "4s", animationDelay: "0.5s" }}
                  >
                    <svg
                      className="w-10 h-10 text-blue-400 opacity-80"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 2C9.33 2 7 4.33 7 7c0 1.75 1.25 3 3 3s3-1.25 3-3c0-2.67-2.33-5-5-5zm0 2c1.67 0 3 1.33 3 3s-1.33 3-3 3-3-1.33-3-3 1.33-3 3-3zm-8 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm16 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm-8.5 2c-2.5 0-4.5 2-4.5 4.5s2 4.5 4.5 4.5 4.5-2 4.5-4.5-2-4.5-4.5-4.5zm0 2c1.5 0 2.5 1 2.5 2.5s-1 2.5-2.5 2.5-2.5-1-2.5-2.5 1-2.5 2.5-2.5z" />
                    </svg>
                  </div>

                  {/* Papillon vert */}
                  <div
                    className="absolute bottom-2 right-2 animate-flutter"
                    style={{ animationDuration: "3.5s", animationDelay: "1s" }}
                  >
                    <svg
                      className="w-12 h-12 text-green-400 opacity-80"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 2C9.33 2 7 4.33 7 7c0 1.75 1.25 3 3 3s3-1.25 3-3c0-2.67-2.33-5-5-5zm0 2c1.67 0 3 1.33 3 3s-1.33 3-3 3-3-1.33-3-3 1.33-3 3-3zm-8 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm16 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm-8.5 2c-2.5 0-4.5 2-4.5 4.5s2 4.5 4.5 4.5 4.5-2 4.5-4.5-2-4.5-4.5-4.5zm0 2c1.5 0 2.5 1 2.5 2.5s-1 2.5-2.5 2.5-2.5-1-2.5-2.5 1-2.5 2.5-2.5z" />
                    </svg>
                  </div>

                  {/* Papillon rose */}
                  <div
                    className="absolute top-8 right-8 animate-flutter"
                    style={{ animationDuration: "5s", animationDelay: "0.2s" }}
                  >
                    <svg
                      className="w-8 h-8 text-pink-400 opacity-70"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 2C9.33 2 7 4.33 7 7c0 1.75 1.25 3 3 3s3-1.25 3-3c0-2.67-2.33-5-5-5zm0 2c1.67 0 3 1.33 3 3s-1.33 3-3 3-3-1.33-3-3 1.33-3 3-3zm-8 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm16 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm-8.5 2c-2.5 0-4.5 2-4.5 4.5s2 4.5 4.5 4.5 4.5-2 4.5-4.5-2-4.5-4.5-4.5zm0 2c1.5 0 2.5 1 2.5 2.5s-1 2.5-2.5 2.5-2.5-1-2.5-2.5 1-2.5 2.5-2.5z" />
                    </svg>
                  </div>

                  {/* Papillon jaune */}
                  <div
                    className="absolute bottom-8 left-8 animate-flutter"
                    style={{
                      animationDuration: "4.2s",
                      animationDelay: "0.8s",
                    }}
                  >
                    <svg
                      className="w-9 h-9 text-yellow-400 opacity-70"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 2C9.33 2 7 4.33 7 7c0 1.75 1.25 3 3 3s3-1.25 3-3c0-2.67-2.33-5-5-5zm0 2c1.67 0 3 1.33 3 3s-1.33 3-3 3-3-1.33-3-3 1.33-3 3-3zm-8 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm16 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c0 .5.5 1 1 1s1-.5 1-1-.5-1-1-1-1 .5-1 1zm-8.5 2c-2.5 0-4.5 2-4.5 4.5s2 4.5 4.5 4.5 4.5-2 4.5-4.5-2-4.5-4.5-4.5zm0 2c1.5 0 2.5 1 2.5 2.5s-1 2.5-2.5 2.5-2.5-1-2.5-2.5 1-2.5 2.5-2.5z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* Carte : Trouver votre support */}
              <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 cursor-pointer group">
                <div className="flex items-center space-x-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-green-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Phone className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-800 mb-2">
                      Trouver votre support
                    </h3>
                    <p className="text-gray-600 mb-4">
                      Connectez-vous aux professionnels de santé.
                    </p>
                    <div className="text-green-500 font-semibold flex items-center space-x-2">
                      <span>Commencer</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== ÉLÉMENTS DÉCORATIFS ==================== */}
      <div className="absolute top-20 right-20 w-32 h-32 bg-gradient-to-r from-purple-400/20 to-blue-400/20 rounded-full blur-xl"></div>
      <div className="absolute bottom-20 left-20 w-24 h-24 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full blur-xl"></div>

      {/* Products section extracted to a separate component */}
      {/**<ProductsList />**/}

      {/* Styles pour l'animation flutter des papillons - AJOUTÉ */}
      <style jsx>{`
        @keyframes flutter {
          0%,
          100% {
            transform: translateY(0) rotate(0deg);
          }
          25% {
            transform: translateY(-5px) rotate(-2deg);
          }
          50% {
            transform: translateY(-10px) rotate(0deg);
          }
          75% {
            transform: translateY(-5px) rotate(2deg);
          }
        }
        .animate-flutter {
          animation: flutter 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default Home;
