// src/pages/PublicationManagement.jsx
import React, { useEffect, useState, useMemo } from "react";
import { publicationsAPI, commentsAPI, reportsAPI } from "../../services/api";

// URL absolue pour /uploads/... (VITE_API_URL = http://localhost:3001/api en dev)
const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/api$/, '');
const fullUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads/')) return `${API_ORIGIN}${path}`;
  if (path.startsWith('uploads/')) return `${API_ORIGIN}/${path}`;
  // assume filename
  return `${API_ORIGIN}/uploads/${path}`;
};

// Icônes SVG en ligne
const AddIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const EditIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);

const DeleteIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const LikeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
  </svg>
);

const LoveIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const DislikeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018c.163 0 .326.02.485.06L17 4m-7 10v5a2 2 0 002 2h.095c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m-7 0H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
  </svg>
);

const CommentIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);


const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const RefreshIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

// Composant ReactionBar avec le nouveau design
function ReactionBar({ publication, onReact }) {
  const counts = publication.reactionCounts || {};
  const myType = publication.myReaction?.type || null;

  const ReactionButton = ({ type, Icon, label, active, count }) => (
    <button
      onClick={() => onReact(publication.id, type)}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105 ${
        active 
          ? "bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg" 
          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
      }`}
    >
      <Icon />
      <span>{count ?? 0}</span>
      <span className="sr-only">{label}</span>
    </button>
  );

  return (
    <div className="flex items-center gap-4">
      <ReactionButton
        type="like"
        Icon={LikeIcon}
        label="J'aime"
        active={myType === "like"}
        count={counts.like}
      />
      <ReactionButton
        type="love"
        Icon={LoveIcon}
        label="J'adore"
        active={myType === "love"}
        count={counts.love}
      />
      <ReactionButton
        type="dislike"
        Icon={DislikeIcon}
        label="Je n'aime pas"
        active={myType === "dislike"}
        count={counts.dislike}
      />
      
      <div className="ml-auto text-sm text-gray-600 font-medium">
        Total: {counts.total ?? (counts.like || 0) + (counts.love || 0) + (counts.dislike || 0)}
      </div>
    </div>
  );
}

export default function PublicationManagement({ isDarkMode = false }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [publications, setPublications] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // États pour les modales
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ description: "", images: "" });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ id: null, description: "", images: "" });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Signalements
  const [reportsOpen, setReportsOpen] = useState(false);
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");

  useEffect(() => {
    fetchPublications();
  }, []);

  useEffect(() => {
    if (reportsOpen) fetchReports();
  }, [reportsOpen]);

  const fetchReports = async () => {
    setReportsLoading(true);
    setReportsError("");
    try {
      const res = await reportsAPI.getAll();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setReports(list);
    } catch (e) {
      setReportsError(e?.message || 'Impossible de charger les signalements');
    } finally {
      setReportsLoading(false);
    }
  };

  const fetchPublications = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await publicationsAPI.getAll();
      const baseList = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];

      const augmented = await Promise.all(
        baseList.map(async (p) => {
          let reactionCounts = {};
          let myReaction = null;
          let commentCount = 0;

          try {
            const countsRes = await fetch(`/api/reactions/publication/${p.id}/counts`, {
              credentials: "include",
              headers: { "Content-Type": "application/json" },
            }).then((r) => r.json());
            reactionCounts = countsRes?.data || countsRes || {};
          } catch {}

          try {
            const meRes = await fetch(`/api/reactions/publication/${p.id}/me`, {
              credentials: "include",
              headers: { "Content-Type": "application/json" },
            }).then((r) => r.json());
            myReaction = meRes?.data || null;
          } catch {}

          try {
            const cRes = await commentsAPI.getByPublication(p.id);
            const tree = Array.isArray(cRes?.data) ? cRes.data : Array.isArray(cRes) ? cRes : [];
            const countTree = (nodes) =>
              nodes.reduce((n, node) => n + 1 + (Array.isArray(node.replies) ? countTree(node.replies) : 0), 0);
            commentCount = countTree(tree);
          } catch {}

          return { ...p, reactionCounts, myReaction, commentCount };
        })
      );

      setPublications(augmented);
      // fetch reports to compute reported count quickly
      try {
        const r = await reportsAPI.getAll();
        const rList = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : [];
        const reportedSet = new Set(rList.map(rr => rr.publicationId));
        // attach temporary flag on publications
        setPublications(prev => prev.map(p => ({ ...p, reported: reportedSet.has(p.id) })));
      } catch (e) {}
    } catch (e) {
      setError(e?.message || "Impossible de charger les publications");
    } finally {
      setLoading(false);
    }
  };

  // Filtrage des publications
  const filteredPublications = useMemo(() => {
    if (!searchQuery.trim()) return publications;
    const query = searchQuery.toLowerCase();
    return publications.filter(pub => 
      pub.description?.toLowerCase().includes(query) ||
      pub.images?.toLowerCase().includes(query) ||
      `publication #${pub.id}`.includes(query)
    );
  }, [publications, searchQuery]);

  // Statistiques
  const stats = useMemo(() => ({
    total: publications.length,
    withImages: publications.filter(p => p.images).length,
    withComments: publications.filter(p => p.commentCount > 0).length,
    withReactions: publications.filter(p => (p.reactionCounts?.total || 0) > 0).length,
    reported: publications.filter(p => p.reported).length,
  }), [publications]);

  const handleReaction = async (publicationId, type) => {
    try {
      await publicationsAPI.addReaction(publicationId, type);
      await refreshOnePublication(publicationId);
    } catch (e) {
      setFlash(e?.message || "Échec de la réaction");
    }
  };

  const refreshOnePublication = async (publicationId) => {
    try {
      const [counts, me] = await Promise.all([
        fetch(`/api/reactions/publication/${publicationId}/counts`, {
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        })
          .then((r) => r.json())
          .then((j) => j?.data || {})
          .catch(() => ({})),
        fetch(`/api/reactions/publication/${publicationId}/me`, {
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        })
          .then((r) => r.json())
          .then((j) => j?.data || null)
          .catch(() => null),
      ]);

      setPublications((prev) =>
        prev.map((p) => (p.id === publicationId ? { ...p, reactionCounts: counts, myReaction: me } : p))
      );
    } catch {}
  };

  // Création
  const openCreate = () => {
    setCreateForm({ description: "", images: "" });
    setCreateError("");
    setCreateOpen(true);
  };

  const submitCreate = async () => {
    setCreateLoading(true);
    setCreateError("");
    try {
      const payload = {
        description: String(createForm.description || "").trim(),
        images: String(createForm.images || "").trim(),
      };
      if (!payload.description) {
        setCreateError("La description est obligatoire.");
        setCreateLoading(false);
        return;
      }
      await publicationsAPI.create(payload);
      setCreateOpen(false);
      setFlash("✅ Publication créée avec succès !");
      await fetchPublications();
    } catch (e) {
      setCreateError(e?.message || "Échec de la création");
    } finally {
      setCreateLoading(false);
    }
  };

  // Édition
  const openEdit = (p) => {
    setEditForm({ id: p.id, description: p.description || "", images: p.images || "" });
    setEditError("");
    setEditOpen(true);
  };

  const submitEdit = async () => {
    setEditLoading(true);
    setEditError("");
    try {
      const { id, description, images } = editForm;
      const payload = { description: String(description || "").trim(), images: String(images || "").trim() };
      if (!payload.description) {
        setEditError("La description est obligatoire.");
        setEditLoading(false);
        return;
      }
      await publicationsAPI.update(id, payload);
      setEditOpen(false);
      setFlash("✅ Publication mise à jour avec succès !");
      await fetchPublications();
    } catch (e) {
      setEditError(e?.message || "Échec de la mise à jour");
    } finally {
      setEditLoading(false);
    }
  };

  // Suppression
  const removePublication = async (id) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette publication ?")) return;
    try {
      await publicationsAPI.remove(id);
      setFlash("✅ Publication supprimée avec succès !");
      await fetchPublications();
    } catch (e) {
      setFlash(e?.message || "Échec de la suppression");
    }
  };

  // Reports actions
  const deleteReport = async (id) => {
    if (!window.confirm('Supprimer ce signalement ?')) return;
    try {
      await reportsAPI.delete(id);
      setFlash('✅ Signalement supprimé');
      await fetchReports();
    } catch (e) {
      setFlash(e?.message || 'Échec lors de la suppression du signalement');
    }
  };

  const deletePublicationFromReport = async (publicationId, reportId) => {
    if (!window.confirm('Supprimer la publication signalée et le signalement associé ?')) return;
    try {
      await publicationsAPI.delete(publicationId);
      if (reportId) await reportsAPI.delete(reportId);
      setFlash('✅ Publication et signalement supprimés');
      setReportsOpen(false);
      await fetchPublications();
    } catch (e) {
      setFlash(e?.message || 'Échec lors de la suppression');
    }
  };

  const viewPublicationFromReport = (publicationId) => {
    // Scroll to the publication card in the list, if present
    const el = document.querySelector(`[data-publication-id=\"pub-${publicationId}\"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-4', 'ring-amber-400');
      setTimeout(() => el.classList.remove('ring-4','ring-amber-400'), 2500);
      setReportsOpen(false);
    } else {
      setFlash('Publication non trouvée dans la liste. Actualisez.');
    }
  };

  // Skeleton Loader
  const SkeletonLoader = () => (
    <div className="space-y-6">
      {[...Array(4)].map((_, i) => (
        <div key={i} className={`${isDarkMode ? 'bg-gray-800 border border-gray-700 text-gray-200' : 'bg-white rounded-2xl border border-gray-100'} p-6 shadow-sm animate-pulse rounded-2xl`}>
          <div className="flex items-center justify-between mb-4">
            <div className="h-6 bg-gray-200 rounded w-32"></div>
            <div className="flex gap-2">
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
            </div>
          </div>
          <div className="space-y-2 mb-4">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded"></div>
        </div>
      ))}
    </div>
  );

  // Theme helpers
  const pageBg = isDarkMode
    ? 'min-h-screen bg-gradient-to-br from-neutral-900 via-slate-900 to-neutral-800 text-gray-100 py-8 px-4 sm:px-6 lg:px-8'
    : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8';
  const containerPanel = isDarkMode ? 'bg-gray-800/60 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 shadow-lg' : 'bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-6 shadow-lg';
  const statPanel = isDarkMode ? 'bg-gray-800/60 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-700' : 'bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-green-100';
  const headingText = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-300' : 'text-gray-600';
  const inputBg = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-white';
  const inputBorder = isDarkMode ? 'border border-gray-600 focus:ring-0 focus:border-emerald-400' : 'border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500';
  const primaryBtn = isDarkMode ? 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-700 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white';
  const cardBg = isDarkMode ? 'bg-gray-800/60 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 shadow-lg' : 'bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-6 shadow-lg';
  const mutedBg = isDarkMode ? 'bg-gray-700' : 'bg-green-100';

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={pageBg}>
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 rounded-full blur-lg opacity-20 animate-pulse ${isDarkMode ? 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700'}`}></div>
              <div className={`relative p-4 rounded-2xl shadow-2xl ${isDarkMode ? 'bg-emerald-800/20' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700'}`}>
                <EditIcon />
              </div>
            </div>
          </div>
          
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4">
            Gestion des Publications
          </h1>
          <p className={`${subText} text-lg max-w-2xl mx-auto`}>
            Gérez et modérez l'ensemble des publications de votre plateforme
          </p>
        </div>
        {/* Search and Actions */}
        <div className={`${containerPanel} mb-8`}>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2">
                  <SearchIcon />
                </div>
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher par description, images ou ID..."
                  className={`w-full pl-12 pr-4 py-3 rounded-xl transition-all duration-300 ${inputBg} ${inputBorder}`}
                />
              </div>
            </div>
            
            <div className="flex gap-4">
              <button 
                onClick={fetchPublications}
                className={`flex-1 py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 ${primaryBtn}`}
              >
                <RefreshIcon />
                Actualiser
              </button>
              
              <button 
                onClick={openCreate}
                className={`flex-1 py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 ${primaryBtn}`}
              >
                <AddIcon />
                Nouvelle
              </button>
              
              <button
                onClick={() => setReportsOpen(true)}
                className={`py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 ${isDarkMode ? 'bg-red-700 text-white' : 'bg-red-100 text-red-600'}`}
              >
                🔔 Signalements
              </button>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Publications</p>
                <p className="text-3xl font-bold text-green-600">{stats.total}</p>
              </div>
              <div className="p-2 rounded-xl bg-green-100">
                <EditIcon />
              </div>
            </div>
          </div>
          
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avec Images</p>
                <p className="text-3xl font-bold text-blue-600">{stats.withImages}</p>
              </div>
              <div className="p-2 rounded-xl bg-blue-100">
                <LikeIcon />
              </div>
            </div>
          </div>
          
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avec Commentaires</p>
                <p className="text-3xl font-bold text-purple-600">{stats.withComments}</p>
              </div>
              <div className="p-2 rounded-xl bg-purple-100">
                <CommentIcon />
              </div>
            </div>
          </div>
          
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avec Réactions</p>
                <p className="text-3xl font-bold text-orange-600">{stats.withReactions}</p>
              </div>
              <div className="p-2 rounded-xl bg-orange-100">
                <LoveIcon />
              </div>
            </div>
          </div>
          
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Signalées</p>
                <p className="text-3xl font-bold text-red-600">{stats.reported}</p>
              </div>
              <div className="p-2 rounded-xl bg-red-100">
                🔔
              </div>
            </div>
          </div>
        </div>

        {/* Flash Messages */}
        {flash && (
          <div className={`mb-6 p-4 rounded-2xl shadow-lg ${primaryBtn}`}>
            <div className="flex items-center justify-between">
              <span className={`${isDarkMode ? 'text-gray-900 font-medium' : 'text-white'}`}>{flash}</span>
              <button onClick={() => setFlash("")} className={`${isDarkMode ? 'text-gray-200 hover:text-gray-100' : 'text-white hover:text-green-100'}`}>
                ×
              </button>
            </div>
          </div>
        )}

        {/* Reports Modal */}
        {reportsOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center p-4 z-50 overflow-auto">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl mt-12">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Signalements</h2>
                <div className="flex items-center gap-2">
                  <button onClick={() => setReportsOpen(false)} className="px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200">Fermer</button>
                </div>
              </div>
              <div className="p-6">
                {reportsLoading ? (
                  <p>Chargement...</p>
                ) : reportsError ? (
                  <p className="text-red-600">{reportsError}</p>
                ) : reports.length === 0 ? (
                  <p>Aucun signalement</p>
                ) : (
                  <div className="space-y-4">
                    {reports.map((r) => (
                      <div key={r.id} className="p-4 rounded-xl border flex items-start justify-between">
                        <div>
                          <p className="font-semibold">Signalement #{r.id} — Publication #{r.publicationId}</p>
                          <p className="text-sm text-gray-600">Raison: {r.raison || '—'}</p>
                          <p className="text-xs text-gray-500 mt-1">Par utilisateur #{r.utilisateurId} • {new Date(r.createdAt).toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => viewPublicationFromReport(r.publicationId)} className="px-3 py-2 rounded-lg bg-emerald-500 text-white">Voir</button>
                          <button onClick={() => deleteReport(r.id)} className="px-3 py-2 rounded-lg bg-yellow-500 text-white">Supprimer signalement</button>
                          <button onClick={() => deletePublicationFromReport(r.publicationId, r.id)} className="px-3 py-2 rounded-lg bg-red-600 text-white">Supprimer publication</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Publications List */}
        {loading ? (
          <SkeletonLoader />
        ) : filteredPublications.length === 0 ? (
          <div className="text-center py-20">
            <div className="max-w-md mx-auto">
              <div className="w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-6">
                <EditIcon />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {searchQuery ? "Aucune publication trouvée" : "Aucune publication"}
              </h3>
              <p className="text-gray-600 mb-6">
                {searchQuery ? "Aucune publication ne correspond à vos critères de recherche." : "Commencez par créer votre première publication."}
              </p>
              {searchQuery ? (
                <button
                  onClick={() => setSearchQuery("")}
                  className="bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                >
                  Voir toutes les publications
                </button>
              ) : (
                <button
                  onClick={openCreate}
                  className="bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300 flex items-center gap-2 mx-auto"
                >
                  <AddIcon />
                  Créer une publication
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredPublications.map((publication) => (
              <div
                key={publication.id}
                data-publication-id={`pub-${publication.id}`}
                className={cardBg + ' hover:shadow-xl transform hover:scale-105 transition-all duration-300 group'}
              >
                {/* Publication Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${isDarkMode ? 'bg-gradient-to-br from-emerald-700 to-emerald-600' : 'bg-gradient-to-br from-green-500 to-green-600'}`}>
                      <EditIcon />
                    </div>
                    <div>
                      <h3 className={`text-xl font-bold ${headingText}`}>
                        Publication #{publication.id}
                      </h3>
                      <p className={`text-sm ${subText}`}>
                        Créée le {formatDate(publication.createdAt)}
                      </p>
                      <p className={`text-sm ${subText}`}>
                        Auteur: Utilisateur #{publication.utilisateurId}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Commentaires</p>
                      <p className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent">
                        {publication.commentCount ?? 0}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEdit(publication)}
                        className={`p-2 rounded-lg transform hover:scale-105 transition-all duration-300 ${isDarkMode ? 'bg-blue-900 text-blue-200 hover:bg-blue-800' : 'bg-blue-100 text-blue-600 hover:bg-blue-200'}`}
                        title="Modifier"
                      >
                        <EditIcon />
                      </button>
                      <button
                        onClick={() => removePublication(publication.id)}
                        className={`p-2 rounded-lg transform hover:scale-105 transition-all duration-300 ${isDarkMode ? 'bg-red-900 text-red-200 hover:bg-red-800' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                        title="Supprimer"
                      >
                        <DeleteIcon />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Publication Content */}
                <div className="mb-6">
                  <p className={`whitespace-pre-wrap leading-relaxed ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                    {publication.description}
                  </p>
                  
                  {publication.images && (
                    <div className={`${isDarkMode ? 'mt-4 p-4 bg-gray-700 rounded-xl' : 'mt-4 p-4 bg-gray-50 rounded-xl'}`}>
                      <p className={`text-sm font-semibold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>Images associées:</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {(() => {
                          // publication.images can be comma-separated string or JSON array
                          let imgs = [];
                          try {
                            if (Array.isArray(publication.images)) imgs = publication.images;
                            else if (String(publication.images).trim().startsWith('[')) imgs = JSON.parse(publication.images);
                            else imgs = String(publication.images).split(',').map(s => s.trim()).filter(Boolean);
                          } catch (e) { imgs = String(publication.images).split(',').map(s => s.trim()).filter(Boolean); }

                          return imgs.map((img, idx) => (
                            <div key={idx} className="w-full h-36 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border">
                              <img src={fullUrl(img)} alt={`pub-${publication.id}-${idx}`} className="w-full h-full object-cover" onError={(e)=>{e.target.style.opacity=0.6}} />
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  )}
                </div>

                {/* Reactions */}
                <div className="border-t border-gray-200 pt-6">
                  <ReactionBar publication={publication} onReact={handleReaction} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        {!loading && filteredPublications.length > 0 && (
          <div className="text-center mt-12 pt-8 border-t border-gray-200">
            <p className="text-gray-600 text-sm">
              {filteredPublications.length} publication{filteredPublications.length > 1 ? 's' : ''} affichée{filteredPublications.length > 1 ? 's' : ''} • 
              Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}

        {/* Modal de création */}
        {createOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent">
                  Nouvelle Publication
                </h2>
              </div>
              
              <div className="p-6 space-y-4">
                {createError && (
                  <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                    {createError}
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    value={createForm.description}
                    onChange={(e) => setCreateForm(s => ({ ...s, description: e.target.value }))}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                    placeholder="Saisissez le contenu de votre publication..."
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Images (chemins séparés par des virgules)
                  </label>
                  <input
                    type="text"
                    value={createForm.images}
                    onChange={(e) => setCreateForm(s => ({ ...s, images: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                    placeholder="image1.jpg, image2.png..."
                  />
                </div>
              </div>
              
              <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setCreateOpen(false)}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300"
                >
                  Annuler
                </button>
                <button
                  onClick={submitCreate}
                  disabled={createLoading}
                  className="bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:transform-none"
                >
                  {createLoading ? "Création..." : "Créer la publication"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal d'édition */}
        {editOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent">
                  Modifier la Publication #{editForm.id}
                </h2>
              </div>
              
              <div className="p-6 space-y-4">
                {editError && (
                  <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                    {editError}
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm(s => ({ ...s, description: e.target.value }))}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                    placeholder="Saisissez le contenu de votre publication..."
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Images (chemins séparés par des virgules)
                  </label>
                  <input
                    type="text"
                    value={editForm.images}
                    onChange={(e) => setEditForm(s => ({ ...s, images: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
                    placeholder="image1.jpg, image2.png..."
                  />
                </div>
              </div>
              
              <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setEditOpen(false)}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300"
                >
                  Annuler
                </button>
                <button
                  onClick={submitEdit}
                  disabled={editLoading}
                  className="bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:transform-none"
                >
                  {editLoading ? "Mise à jour..." : "Enregistrer les modifications"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}