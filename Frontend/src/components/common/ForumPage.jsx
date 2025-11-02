// src/pages/ForumPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  api,
  publicationsAPI,
  commentsAPI,
  reportsAPI,
  reactionsAPI,
} from "../../services/api";

// Icônes SVG en ligne
const AddIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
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

const ReportIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>
);

const SendIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

const ReplyIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
  </svg>
);

const DeleteIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const CameraIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

// Helpers
const API_ORIGIN = (api?.defaults?.baseURL || "").replace(/\/api\/?$/i, "") || "http://localhost:3001";

function parseImages(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const j = JSON.parse(raw);
    if (Array.isArray(j)) return j;
  } catch (_) {}
  return String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function toAbsoluteUploadURL(item) {
  if (!item) return null;
  let s = String(item).trim();
  s = s.replace(/\\/g, "/");
  if (/^(https?:)?\/\//i.test(s) || s.startsWith("data:")) return s;
  if (s.includes("/uploads/")) s = s.replace(/^.*?(\/uploads\/)/i, "$1");
  if (!s.startsWith("/uploads/")) s = "/uploads/" + s.replace(/^\/+/, "");
  return `${API_ORIGIN}${s}`;
}

function formatPublicationDate(input) {
  if (!input) return null;
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

// Composant ReactionBar
function ReactionBar({ publication, onReact, isDarkMode }) {
  const counts = publication.reactionCounts || {};
  const myType = publication.myReaction?.type || null;

  const ReactionButton = ({ type, Icon, label, active, count }) => (
    <button
      onClick={() => onReact(publication.id, type)}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105 ${
        active
          ? "bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg"
          : isDarkMode
          ? "bg-slate-700 text-slate-200 hover:bg-slate-600"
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

// Composant CommentItem
function CommentItem({ c, publicationId, replyTextMap, setReplyTextMap, onSubmitReply, onDelete, isDarkMode }) {
  const hasChildren = Array.isArray(c.replies) && c.replies.length > 0;
  const value = replyTextMap[c.id] || "";

  return (
    <div className={`mb-4 ${c.parentId ? `pl-6 border-l-2 ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}` : ''}`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900">
            {c.utilisateur?.prenom} {c.utilisateur?.nom}
          </span>
        </div>
        <button
          onClick={() => onDelete(c.id)}
          className={`p-1 ${isDarkMode ? 'text-slate-300 hover:text-rose-400 hover:bg-rose-900/20' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'} rounded-lg transition-all duration-300`}
          title="Supprimer mon commentaire"
        >
          <DeleteIcon />
        </button>
      </div>

      <p className={`${isDarkMode ? 'text-slate-100' : 'text-gray-800'} whitespace-pre-wrap leading-relaxed mb-3`}>
        {c.description}
      </p>

      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Répondre…"
          value={value}
          onChange={(e) => setReplyTextMap(s => ({ ...s, [c.id]: e.target.value }))}
          className={`flex-1 px-4 py-2 rounded-xl focus:ring-2 focus:ring-green-500 transition-all duration-300 ${isDarkMode ? 'bg-slate-700 text-slate-100 border-slate-600' : 'border border-gray-300 bg-white text-gray-900'}`}
        />
        <button
          onClick={() => onSubmitReply(publicationId, c.id)}
          disabled={!value?.trim()}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all duration-300 ${isDarkMode ? `border border-emerald-600 bg-emerald-600 text-white hover:brightness-90 disabled:border-slate-600 disabled:text-slate-400 disabled:bg-slate-700` : 'border border-green-500 text-green-600 hover:bg-green-50 hover:border-green-600 disabled:border-gray-300 disabled:text-gray-400 disabled:bg-gray-100'}`}
        >
          <ReplyIcon />
          Répondre
        </button>
      </div>

      {hasChildren && (
        <div className="mt-4 space-y-4">
          {c.replies.map((child) => (
            <CommentItem
              key={child.id}
              c={child}
              publicationId={publicationId}
              replyTextMap={replyTextMap}
              setReplyTextMap={setReplyTextMap}
              onSubmitReply={onSubmitReply}
              onDelete={onDelete}
              isDarkMode={isDarkMode}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Composant PublicationImages
function PublicationImages({ raw, isDarkMode }) {
  const list = parseImages(raw).map(toAbsoluteUploadURL).filter(Boolean);
  if (!list.length) return null;
  
  return (
    <div className="flex flex-wrap gap-3 mt-4">
      {list.map((src, i) => (
        <img
          key={src + i}
          src={src}
          alt={`publication-img-${i + 1}`}
          className={`w-36 h-36 object-cover rounded-2xl hover:scale-105 transition-transform duration-300 cursor-pointer ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      ))}
    </div>
  );
}

// Page principale
export default function ForumPage({ isDarkMode = false }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [publications, setPublications] = useState([]);
  const [usersById, setUsersById] = useState({});

  // États modales
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createForm, setCreateForm] = useState({ description: "", files: [] });

  const [reportModal, setReportModal] = useState({
    open: false,
    publicationId: null,
    raison: "",
    loading: false,
    error: "",
    success: "",
  });

  // États commentaires
  const [newComment, setNewComment] = useState({});
  const [replyText, setReplyText] = useState({});

  useEffect(() => {
    fetchPublications();
  }, []);

  // Theme helpers for dark mode vs light mode
  const pageBg = isDarkMode ? 'bg-slate-900' : 'bg-gradient-to-br from-green-50 via-white to-emerald-50';
  const panelBg = isDarkMode ? 'bg-slate-800/60 backdrop-blur-sm' : 'bg-white/80 backdrop-blur-sm';
  const panelBorder = isDarkMode ? 'border-slate-700' : 'border-green-100';
  const headingText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-slate-300' : 'text-gray-600';
  const contentText = isDarkMode ? 'text-slate-100' : 'text-gray-800';
  const inputClass = isDarkMode ? 'bg-slate-700 text-slate-100 border-slate-600' : 'bg-white text-gray-900 border-gray-300';
  const btnPrimary = 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white';
  const btnOutline = isDarkMode ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50';

  const ensureAuthor = useCallback(async (utilisateurId) => {
    if (!utilisateurId || usersById[utilisateurId]) return usersById[utilisateurId];
    try {
      const r = await api.get(`/users/${utilisateurId}`);
      const u = r?.data?.data || r?.data || null;
      if (u) {
        setUsersById(prev => ({ ...prev, [utilisateurId]: u }));
        return u;
      }
    } catch (_) {}
    return null;
  }, [usersById]);

  const fetchPublications = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await publicationsAPI.getAll();
      const baseList = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];

      const augmented = await Promise.all(
        baseList.map(async (p) => {
          let commentTree = [];
          let reactionCounts = {};
          let myReaction = null;
          let author = p.utilisateur || null;

          try {
            const cRes = await commentsAPI.getByPublication(p.id);
            commentTree = Array.isArray(cRes?.data) ? cRes.data : Array.isArray(cRes) ? cRes : [];
          } catch (e) {
            console.warn("commentsAPI.getByPublication error:", e?.message || e);
          }

          try {
            const countsRes = await reactionsAPI.countsForPublication(p.id);
            reactionCounts = countsRes?.data || countsRes || {};
          } catch (e) {
            console.warn("reaction counts error:", e?.message || e);
          }

          try {
            const meRes = await reactionsAPI.myOnPublication(p.id);
            myReaction = meRes?.data || null;
          } catch (e) {
            console.warn("my reaction error:", e?.message || e);
          }

          if (!author && p.utilisateurId) {
            author = await ensureAuthor(p.utilisateurId);
          }

          return { ...p, commentTree, reactionCounts, myReaction, author };
        })
      );

      setPublications(augmented);
    } catch (e) {
      setError(e?.message || "Impossible de charger les publications");
    } finally {
      setLoading(false);
    }
  };

  // Réactions
  const handleReaction = async (publicationId, type) => {
    try {
      await publicationsAPI.addReaction(publicationId, type);
      await refreshOnePublication(publicationId);
    } catch (e) {
      setFlash("❌ " + (e?.message || "Échec de la réaction"));
    }
  };

  const refreshOnePublication = async (publicationId) => {
    try {
      const [commentsPart, countsPart, myPart] = await Promise.all([
        commentsAPI
          .getByPublication(publicationId)
          .then(r => (Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : []))
          .catch(() => []),
        reactionsAPI
          .countsForPublication(publicationId)
          .then(j => j?.data || {})
          .catch(() => ({})),
        reactionsAPI
          .myOnPublication(publicationId)
          .then(j => j?.data || null)
          .catch(() => null),
      ]);

      setPublications(prev =>
        prev.map(p =>
          p.id === publicationId
            ? { ...p, commentTree: commentsPart, reactionCounts: countsPart, myReaction: myPart }
            : p
        )
      );
    } catch (e) {
      console.warn("refreshOnePublication error:", e?.message || e);
    }
  };

  // Commentaires
  const handleCreateComment = async (publicationId) => {
    const text = (newComment[publicationId] || "").trim();
    if (!text) return;
    try {
      await commentsAPI.create(publicationId, { description: text });
      setNewComment(s => ({ ...s, [publicationId]: "" }));
      await refreshOnePublication(publicationId);
    } catch (e) {
      setFlash("❌ " + (e?.message || "Échec de l'ajout du commentaire"));
    }
  };

  const handleReply = async (publicationId, parentId) => {
    const text = (replyText[parentId] || "").trim();
    if (!text) return;
    try {
      await commentsAPI.create(publicationId, { description: text, parentId });
      setReplyText(s => ({ ...s, [parentId]: "" }));
      await refreshOnePublication(publicationId);
    } catch (e) {
      setFlash("❌ " + (e?.message || "Échec de la réponse"));
    }
  };

  const handleDeleteComment = async (_publicationId, commentId) => {
    try {
      await commentsAPI.delete(commentId);
      await refreshOnePublication(_publicationId);
    } catch (e) {
      setFlash("❌ " + (e?.message || "Échec de la suppression"));
    }
  };

  // Signalements
  const openReport = (publicationId) =>
    setReportModal({ open: true, publicationId, raison: "", loading: false, error: "", success: "" });

  const closeReport = () => setReportModal(s => ({ ...s, open: false }));

  const submitReport = async () => {
    setReportModal(s => ({ ...s, loading: true, error: "", success: "" }));
    try {
      const { publicationId, raison } = reportModal;
      if (!raison.trim()) {
        setReportModal(s => ({ ...s, error: "Veuillez préciser une raison.", loading: false }));
        return;
      }
      await reportsAPI.create({ raison: raison.trim(), publicationId });
      setReportModal(s => ({ ...s, success: "✅ Signalement envoyé. Merci.", loading: false }));
    } catch (e) {
      setReportModal(s => ({ ...s, error: "❌ " + (e?.message || "Échec de l'envoi"), loading: false }));
    }
  };

  // Création publication
  const openCreate = () => {
    setCreateForm({ description: "", files: [] });
    setCreateError("");
    setCreateOpen(true);
  };

  const onPickFiles = (e) => {
    const files = Array.from(e.target.files || []);
    setCreateForm(s => ({ ...s, files }));
  };

  const submitCreate = async () => {
    setCreateLoading(true);
    setCreateError("");
    try {
      const desc = String(createForm.description || "").trim();
      if (!desc) {
        setCreateError("La description est obligatoire.");
        setCreateLoading(false);
        return;
      }
      const fd = new FormData();
      fd.append("description", desc);
      for (const f of createForm.files) fd.append("images", f, f.name);

      await publicationsAPI.create(fd);
      setCreateOpen(false);
      setFlash("✅ Publication créée avec succès !");
      await fetchPublications();
    } catch (e) {
      setCreateError("❌ " + (e?.message || "Échec de la création"));
    } finally {
      setCreateLoading(false);
    }
  };

  // Skeleton Loader
  const SkeletonLoader = () => (
    <div className="space-y-6">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-pulse">
          <div className="flex items-center justify-between mb-4">
            <div className="h-6 bg-gray-200 rounded w-32"></div>
            <div className="h-6 bg-gray-200 rounded w-8"></div>
          </div>
          <div className="space-y-2 mb-4">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded mb-4"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className={`min-h-screen ${pageBg} py-8 px-4 sm:px-6 lg:px-8`}>
        <div className="max-w-4xl mx-auto">
          <SkeletonLoader />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen ${pageBg} py-8 px-4 sm:px-6 lg:px-8`}>
        <div className="max-w-4xl mx-auto">
          <div className={`${isDarkMode ? 'bg-rose-900 border-rose-800 text-rose-200' : 'bg-red-100 border-red-200 text-red-700'} p-6 rounded-2xl mb-4`}>
            {error}
          </div>
          <button
            onClick={fetchPublications}
            className={`${btnPrimary} px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300`}
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${pageBg} py-8 px-4 sm:px-6 lg:px-8`}>
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 opacity-10' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 opacity-20'} rounded-full blur-lg animate-pulse`}></div>
              <div className={`relative p-4 rounded-2xl shadow-2xl ${isDarkMode ? 'bg-gradient-to-br from-emerald-600 to-emerald-700 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white'}`}>
                <AddIcon />
              </div>
            </div>
          </div>
          
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4">
            Forum Communautaire
          </h1>
          <p className={`${subText} text-lg max-w-2xl mx-auto`}>
            Échangez, partagez et interagissez avec la communauté
          </p>
        </div>

        {/* Flash Messages */}
        {flash && (
          <div className={`${btnPrimary} mb-6 p-4 rounded-2xl shadow-lg`}>
            <div className="flex items-center justify-between">
              <span>{flash}</span>
              <button onClick={() => setFlash("")} className="text-white hover:text-green-100">
                ×
              </button>
            </div>
          </div>
        )}

        {/* Create Button */}
        <div className="flex justify-end mb-8">
          <button
            onClick={openCreate}
            className={`${btnPrimary} px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2`}
          >
            <AddIcon />
            Nouvelle publication
          </button>
        </div>

        {/* Publications List */}
        <div className="space-y-6">
          {publications.map((p) => {
            const a = p.author || p.utilisateur || usersById[p.utilisateurId] || {};
            const authorName = [a.prenom, a.nom].filter(Boolean).join(" ").trim() || "Utilisateur";
            const when = formatPublicationDate(p.createdAt || p.created_at || p.date || p.createdOn);

            return (
              <div
                key={p.id}
                className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 group`}
              >
                {/* Publication Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-gradient-to-br from-emerald-600 to-emerald-500' : 'bg-gradient-to-br from-green-500 to-green-600'}`}>
                      <AddIcon />
                    </div>
                    <div>
                      <h3 className={`text-lg font-bold ${headingText}`}>
                        {authorName}
                      </h3>
                      {when && (
                        <p className={`text-sm ${subText}`}>
                          {when}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => openReport(p.id)}
                    className={`${isDarkMode ? 'p-2 text-slate-300 hover:text-rose-400 hover:bg-rose-900/20' : 'p-2 text-gray-500 hover:text-red-600 hover:bg-red-50'} rounded-lg transition-all duration-300`}
                    title="Signaler cette publication"
                  >
                    <ReportIcon />
                  </button>
                </div>

                {/* Publication Content */}
                <div className="mb-6">
                  <p className={`${contentText} whitespace-pre-wrap leading-relaxed mb-4`}>
                    {p.description}
                  </p>
                  
                  <PublicationImages raw={p.images} isDarkMode={isDarkMode} />
                </div>

                {/* Reactions */}
                <div className="mb-6">
                  <ReactionBar publication={p} onReact={handleReaction} isDarkMode={isDarkMode} />
                </div>

                <div className="border-t border-gray-200 pt-6">
                  {/* Comments Section */}
                  <h4 className={`text-lg font-semibold ${headingText} mb-4`}>
                    Commentaires
                  </h4>

                  {p.commentTree?.length ? (
                    <div className="space-y-4 mb-6">
                      {p.commentTree.map((c) => (
                        <CommentItem
                          key={c.id}
                          c={c}
                          publicationId={p.id}
                          replyTextMap={replyText}
                          setReplyTextMap={setReplyText}
                          onSubmitReply={handleReply}
                          onDelete={(commentId) => handleDeleteComment(p.id, commentId)}
                          isDarkMode={isDarkMode}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic mb-6">
                      Pas encore de commentaires.
                    </p>
                  )}

                  {/* New Comment Input */}
                  <div className="flex gap-3">
                    <input
                      type="text"
                      placeholder="Écrire un commentaire…"
                      value={newComment[p.id] || ""}
                      onChange={(e) => setNewComment(s => ({ ...s, [p.id]: e.target.value }))}
                      className={`flex-1 px-4 py-3 rounded-xl focus:ring-2 focus:ring-green-500 transition-all duration-300 ${inputClass}`}
                    />
                    <button
                      onClick={() => handleCreateComment(p.id)}
                      disabled={!newComment[p.id]?.trim()}
                      className={`${btnPrimary} px-6 py-3 rounded-xl font-semibold hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:transform-none flex items-center gap-2`}
                    >
                      <SendIcon />
                      Envoyer
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty State */}
        {publications.length === 0 && !loading && (
          <div className="text-center py-20">
            <div className="max-w-md mx-auto">
              <div className={`${isDarkMode ? 'w-24 h-24 bg-emerald-800' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200'} rounded-full flex items-center justify-center mx-auto mb-6`}>
                <AddIcon />
              </div>
              <h3 className={`text-2xl font-bold mb-2 ${headingText}`}>
                Aucune publication
              </h3>
              <p className={`${subText} mb-6`}>
                Soyez le premier à partager quelque chose avec la communauté !
              </p>
              <button
                onClick={openCreate}
                className={`${btnPrimary} px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300 flex items-center gap-2 mx-auto`}
              >
                <AddIcon />
                Créer une publication
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        {!loading && publications.length > 0 && (
          <div className={`text-center mt-12 pt-8 border-t ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
            <p className={`${subText} text-sm`}>
              {publications.length} publication{publications.length > 1 ? 's' : ''} affichée{publications.length > 1 ? 's' : ''} • 
              Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}

        {/* Report Modal */}
        {reportModal.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className={`${panelBg} rounded-2xl shadow-2xl w-full max-w-md border ${panelBorder}`}>
              <div className={`p-6 border-b ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
                <h2 className={`text-2xl font-bold ${headingText}`}>
                  Signaler la publication
                </h2>
              </div>
              
              <div className="p-6 space-y-4">
                {reportModal.error && (
                  <div className={`${isDarkMode ? 'bg-rose-900 border-rose-800 text-rose-200' : 'bg-red-100 border-red-200 text-red-700'} px-4 py-3 rounded-xl`}>
                    {reportModal.error}
                  </div>
                )}
                {reportModal.success && (
                  <div className={`${isDarkMode ? 'bg-emerald-900 border-emerald-800 text-emerald-200' : 'bg-green-100 border-green-200 text-green-700'} px-4 py-3 rounded-xl`}>
                    {reportModal.success}
                  </div>
                )}
                
                <div>
                  <label className={`block text-sm font-medium ${isDarkMode ? 'text-slate-200' : 'text-gray-700'} mb-2`}>
                    Raison du signalement
                  </label>
                  <textarea
                    value={reportModal.raison}
                    onChange={(e) => setReportModal(s => ({ ...s, raison: e.target.value }))}
                    rows={4}
                    className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-green-500 transition-all duration-300 ${inputClass}`}
                    placeholder="Expliquez la raison de votre signalement..."
                  />
                </div>
              </div>
              
              <div className={`p-6 border-t flex justify-end gap-3 ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
                <button
                  onClick={closeReport}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${btnOutline}`}
                >
                  Annuler
                </button>
                <button
                  onClick={submitReport}
                  disabled={reportModal.loading}
                  className={`${btnPrimary} px-6 py-3 rounded-xl font-semibold hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:transform-none`}
                >
                  {reportModal.loading ? "Envoi..." : "Envoyer le signalement"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Publication Modal */}
        {createOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className={`${panelBg} rounded-2xl shadow-2xl w-full max-w-2xl border ${panelBorder}`}>
              <div className={`p-6 border-b ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
                <h2 className={`text-2xl font-bold ${headingText}`}>
                  Nouvelle publication
                </h2>
              </div>
              
              <div className="p-6 space-y-4">
                {createError && (
                  <div className={`${isDarkMode ? 'bg-rose-900 border-rose-800 text-rose-200' : 'bg-red-100 border-red-200 text-red-700'} px-4 py-3 rounded-xl`}>
                    {createError}
                  </div>
                )}
                
                <div>
                  <label className={`block text-sm font-medium ${isDarkMode ? 'text-slate-200' : 'text-gray-700'} mb-2`}>
                    Description *
                  </label>
                  <textarea
                    value={createForm.description}
                    onChange={(e) => setCreateForm(s => ({ ...s, description: e.target.value }))}
                    rows={6}
                    className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-green-500 transition-all duration-300 ${inputClass}`}
                    placeholder="Partagez vos pensées, questions ou expériences avec la communauté..."
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-medium ${isDarkMode ? 'text-slate-200' : 'text-gray-700'} mb-2`}>
                    Images
                  </label>
                  <label className={`flex items-center gap-2 px-4 py-3 rounded-xl font-semibold hover:cursor-pointer transition-all duration-300 w-fit ${isDarkMode ? 'border border-emerald-600 text-emerald-200 hover:bg-emerald-800/20' : 'border border-green-500 text-green-600 hover:bg-green-50'}`}>
                    <CameraIcon />
                    Sélectionner des images
                    <input type="file" hidden multiple accept="image/*" onChange={onPickFiles} />
                  </label>
                  {createForm.files?.length > 0 && (
                    <p className={`${isDarkMode ? 'text-slate-300' : 'text-sm text-gray-600'} mt-2`}>
                      {createForm.files.length} fichier(s) sélectionné(s)
                    </p>
                  )}
                </div>
              </div>
              
              <div className={`p-6 border-t flex justify-end gap-3 ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
                <button
                  onClick={() => setCreateOpen(false)}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${btnOutline}`}
                >
                  Annuler
                </button>
                <button
                  onClick={submitCreate}
                  disabled={createLoading}
                  className={`${btnPrimary} px-6 py-3 rounded-xl font-semibold hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:transform-none`}
                >
                  {createLoading ? "Création..." : "Créer la publication"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}