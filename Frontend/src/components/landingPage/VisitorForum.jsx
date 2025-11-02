import React, { useState } from 'react';
import { Search, Heart, MessageSquare, Share2, Calendar, Eye, Filter, TrendingUp, Users, Lock } from 'lucide-react';

const VisitorForumPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Données simulées pour les publications publiques
  const publications = [
    {
      id: 1,
      author: 'Marie Dupont',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b1b8?w=40&h=40&fit=crop&crop=face',
      title: 'Les tendances du développement web en 2025',
      content: 'Cette année marque un tournant dans le développement web avec l\'émergence de nouvelles technologies qui révolutionnent notre façon de concevoir les applications. L\'intelligence artificielle s\'intègre de plus en plus dans nos workflows, permettant une productivité sans précédent...',
      image: 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?w=600&h=300&fit=crop',
      likes: 245,
      comments: 38,
      shares: 15,
      date: '2025-01-22',
      category: 'Développement',
      readTime: '5 min'
    },
    {
      id: 2,
      author: 'Jean Martin',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face',
      title: 'Guide complet : Optimisation des performances',
      content: 'L\'optimisation des performances est cruciale pour offrir une expérience utilisateur exceptionnelle. Dans ce guide, nous explorons les meilleures pratiques pour améliorer la vitesse de chargement, réduire la latence et optimiser les ressources...',
      image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=300&fit=crop',
      likes: 189,
      comments: 42,
      shares: 23,
      date: '2025-01-21',
      category: 'Performance',
      readTime: '8 min'
    },
    {
      id: 3,
      author: 'Sophie Laurent',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=40&h=40&fit=crop&crop=face',
      title: 'L\'avenir de l\'UX/UI Design',
      content: 'Le design d\'interface évolue constamment, poussé par les nouvelles technologies et les attentes changeantes des utilisateurs. Découvrons ensemble les tendances qui façonneront l\'expérience utilisateur de demain...',
      image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=600&h=300&fit=crop',
      likes: 156,
      comments: 28,
      shares: 19,
      date: '2025-01-20',
      category: 'Design',
      readTime: '6 min'
    },
    {
      id: 4,
      author: 'Pierre Durand',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face',
      title: 'Sécurité web : Les bonnes pratiques en 2025',
      content: 'La cybersécurité est plus importante que jamais. Avec l\'augmentation des cyberattaques, il est essentiel de connaître et d\'appliquer les meilleures pratiques de sécurité pour protéger nos applications et nos utilisateurs...',
      image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&h=300&fit=crop',
      likes: 203,
      comments: 35,
      shares: 28,
      date: '2025-01-19',
      category: 'Sécurité',
      readTime: '7 min'
    },
    {
      id: 5,
      author: 'Lucie Bernard',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=40&h=40&fit=crop&crop=face',
      title: 'Introduction aux APIs REST modernes',
      content: 'Les APIs REST constituent l\'épine dorsale de nos applications modernes. Apprenez à concevoir, développer et documenter des APIs robustes qui faciliteront l\'intégration et la maintenance de vos projets...',
      image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&h=300&fit=crop',
      likes: 134,
      comments: 22,
      shares: 12,
      date: '2025-01-18',
      category: 'API',
      readTime: '4 min'
    }
  ];

  const categories = ['all', 'Développement', 'Performance', 'Design', 'Sécurité', 'API'];

  const filteredPublications = publications.filter(pub => {
    const matchesSearch = pub.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         pub.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         pub.author.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || pub.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalStats = {
    publications: publications.length,
    members: 1247,
    totalLikes: publications.reduce((sum, pub) => sum + pub.likes, 0)
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Hero Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Forum de la Communauté
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Découvrez les dernières discussions, tutoriels et insights partagés par notre communauté de développeurs et designers passionnés.
            </p>
            
            {/* Stats */}
            <div className="flex items-center justify-center gap-8 mb-8">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{totalStats.publications}</div>
                <div className="text-sm text-gray-500">Publications</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{totalStats.members}</div>
                <div className="text-sm text-gray-500">Membres</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{totalStats.totalLikes}</div>
                <div className="text-sm text-gray-500">J'aime</div>
              </div>
            </div>

            {/* Call to Action */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 max-w-2xl mx-auto">
              <div className="flex items-center justify-center gap-3 mb-3">
                <Lock className="text-blue-600" size={20} />
                <span className="font-semibold text-blue-900">Rejoignez notre communauté</span>
              </div>
              <p className="text-blue-700 mb-4">
                Créez un compte pour publier, commenter et interagir avec la communauté
              </p>
              <div className="flex gap-3 justify-center">
                <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                  S'inscrire
                </button>
                <button className="px-6 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors font-medium">
                  Se connecter
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher des publications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
            />
          </div>
          
          <div className="flex items-center gap-3">
            <Filter className="text-gray-400" size={20} />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
            >
              <option value="all">Toutes les catégories</option>
              {categories.filter(cat => cat !== 'all').map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Publications Grid */}
        <div className="grid gap-8 lg:grid-cols-2">
          {filteredPublications.map((publication) => (
            <article key={publication.id} className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
              {publication.image && (
                <div className="relative">
                  <img
                    src={publication.image}
                    alt={publication.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-sm font-medium text-gray-800 rounded-full">
                      {publication.category}
                    </span>
                  </div>
                </div>
              )}
              
              <div className="p-6">
                {/* Author and Meta */}
                <div className="flex items-center gap-3 mb-4">
                  <img
                    src={publication.avatar}
                    alt={publication.author}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{publication.author}</div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Calendar size={14} />
                      {publication.date}
                      <span>•</span>
                      <Eye size={14} />
                      {publication.readTime} de lecture
                    </div>
                  </div>
                </div>

                {/* Title and Content */}
                <h2 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 hover:text-blue-600 transition-colors cursor-pointer">
                  {publication.title}
                </h2>
                <p className="text-gray-600 mb-4 line-clamp-3">
                  {publication.content}
                </p>

                {/* Stats */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2 text-gray-500">
                      <div className="flex items-center gap-1 text-red-500">
                        <Heart size={16} />
                        <span className="text-sm font-medium">{publication.likes}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-gray-500">
                      <div className="flex items-center gap-1 text-blue-500">
                        <MessageSquare size={16} />
                        <span className="text-sm font-medium">{publication.comments}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-gray-500">
                      <div className="flex items-center gap-1 text-green-500">
                        <Share2 size={16} />
                        <span className="text-sm font-medium">{publication.shares}</span>
                      </div>
                    </div>
                  </div>
                  
                  <button className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors font-medium">
                    Lire plus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* No Results */}
        {filteredPublications.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Search size={48} className="mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune publication trouvée</h3>
            <p className="text-gray-500">Essayez de modifier vos critères de recherche</p>
          </div>
        )}

        {/* Load More */}
        {filteredPublications.length > 0 && (
          <div className="text-center mt-12">
            <button className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 font-medium shadow-md hover:shadow-lg">
              Charger plus de publications
            </button>
          </div>
        )}
      </div>

      {/* Join Community Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center text-white">
            <TrendingUp size={48} className="mx-auto mb-6" />
            <h2 className="text-3xl font-bold mb-4">Prêt à rejoindre la conversation ?</h2>
            <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
              Devenez membre de notre communauté pour partager vos connaissances, poser des questions et connecter avec d'autres passionnés.
            </p>
            <div className="flex gap-4 justify-center">
              <button className="px-8 py-3 bg-white text-blue-600 rounded-xl hover:bg-gray-50 transition-colors font-bold shadow-lg">
                Créer un compte
              </button>
              <button className="px-8 py-3 border-2 border-white text-white rounded-xl hover:bg-white hover:text-blue-600 transition-all font-bold">
                En savoir plus
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisitorForumPage;