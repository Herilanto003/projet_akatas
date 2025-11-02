import React from "react";
import {
  Refresh as RefreshIcon,
  Search as SearchIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Event as EventIcon,
  FilterList as FilterIcon,
  Group as GroupIcon
} from "@mui/icons-material";
import { practiciensAPI } from '../../services/api';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001';

function fmtDate(dt) {
  if (!dt) return "—";
  const d = new Date(dt);
  return d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

function getStatusColor(status) {
  if (!status) return "default";
  const stat = status.toLowerCase();
  if (stat.includes("confirm") || stat.includes("termin") || stat.includes("ouvert")) return "success";
  if (stat.includes("annul") || stat.includes("refus")) return "error";
  if (stat.includes("attente") || stat.includes("planif")) return "warning";
  return "primary";
}

function getStatusStyles(status) {
  const color = getStatusColor(status);
  const baseStyles = "font-semibold rounded-lg text-xs px-2 py-1";
  
  switch (color) {
    case "success":
      return `${baseStyles} bg-green-100 text-green-800`;
    case "warning":
      return `${baseStyles} bg-yellow-100 text-yellow-800`;
    case "error":
      return `${baseStyles} bg-red-100 text-red-800`;
    case "primary":
      return `${baseStyles} bg-blue-100 text-blue-800`;
    default:
      return `${baseStyles} bg-gray-100 text-gray-500 border border-gray-300`;
  }
}

function getPhotoUrl(photo) {
  if (!photo) return "";
  if (/^https?:\/\//i.test(photo)) return photo;
  if (photo.startsWith('/uploads/')) return `${API_ORIGIN}${photo}`;
  return `${API_ORIGIN}/uploads/${photo}`;
}

export default function PracticienPatientsPage({ isDarkMode = false }) {
  const [q, setQ] = React.useState("");
  const [allRows, setAllRows] = React.useState([]);
  const [rows, setRows] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  // Theme helpers
  const rootClass = isDarkMode ? 'max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 text-gray-100' : 'max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8';

  const highlightPanelClass = isDarkMode
    ? 'relative bg-gradient-to-br from-green-700 via-green-800 to-green-800 text-white rounded-2xl p-8 mb-8 overflow-hidden'
    : 'relative bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white rounded-2xl p-8 mb-8 overflow-hidden';

  const controlsPanelClass = isDarkMode
    ? 'bg-gray-800 rounded-2xl border border-gray-700 mb-6 overflow-visible'
    : 'bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border border-gray-200 mb-6 overflow-visible';

  const inputClass = isDarkMode
    ? 'pl-10 pr-4 py-2 w-80 border border-gray-600 rounded-xl bg-gray-900 text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-green-400 transition-colors'
    : 'pl-10 pr-4 py-2 w-80 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors';

  const controlBtnClass = isDarkMode
    ? 'p-2 border border-gray-600 rounded-xl bg-gray-700 hover:bg-gray-600 hover:border-green-500 transition-colors text-gray-200'
    : 'p-2 border border-gray-300 rounded-xl bg-white hover:bg-gray-50 hover:border-green-500 transition-colors';

  const tablePanelClass = isDarkMode
    ? 'bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden'
    : 'bg-white rounded-2xl border border-gray-200 overflow-hidden';

  const tableHeaderClass = isDarkMode ? 'bg-gray-900 border-b-2 border-gray-700' : 'bg-gray-50 border-b-2 border-gray-200';

  const rowClass = isDarkMode ? 'border-b border-gray-700 hover:bg-gray-800 transition-all duration-200' : 'border-b border-gray-100 hover:bg-green-50 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-100 last:border-b-0';

  const nameClass = isDarkMode ? 'font-semibold text-gray-100' : 'font-semibold text-gray-800';
  const smallText = isDarkMode ? 'text-sm text-gray-300' : 'text-sm text-gray-600';

  const adjustBadge = (cls) => {
    if (!isDarkMode) return cls;
    return cls
      .replace('bg-green-100 text-green-800', 'bg-green-800 text-green-200')
      .replace('bg-yellow-100 text-yellow-800', 'bg-yellow-800 text-yellow-200')
      .replace('bg-red-100 text-red-800', 'bg-red-800 text-red-200')
      .replace('bg-blue-100 text-blue-800', 'bg-blue-800 text-blue-200')
      .replace('bg-gray-100 text-gray-500', 'bg-gray-700 text-gray-200');
  };

  React.useEffect(() => { load(); }, []);
  React.useEffect(() => {
    if (!q) {
      setRows(allRows);
    } else {
      const qLower = q.toLowerCase();
      setRows(
        allRows.filter((p) => {
          const u = p.utilisateur || {};
          return (
            (u.nom || '').toLowerCase().includes(qLower) ||
            (u.prenom || '').toLowerCase().includes(qLower) ||
            (u.email || '').toLowerCase().includes(qLower) ||
            (u.telephone || '').toLowerCase().includes(qLower)
          );
        })
      );
    }
  }, [q, allRows]);

  async function load() {
    setLoading(true);
    try {
      const r = await practiciensAPI.myPatients();
      const data = r?.data || r;
      setAllRows(Array.isArray(data) ? data : []);
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      setAllRows([]);
      setRows([]);
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const getInitials = (prenom, nom) => {
    return ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase() || <PersonIcon />;
  };

  return (
    <div className={rootClass}>
      {/* Header Section */}
      <div className={highlightPanelClass}>
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full" />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center space-x-4">
            <div className={isDarkMode ? 'p-2 bg-white/10 rounded-xl flex' : 'p-2 bg-white/20 rounded-xl flex'}>
              <GroupIcon className="text-3xl" />
            </div>
            <div>
              <h1 className="text-4xl font-bold">Mes Patients</h1>
              <p className={isDarkMode ? 'text-xl text-gray-200' : 'text-xl opacity-90'}>Gérez et consultez les informations de vos patients</p>
            </div>
          </div>
          <div className="w-16 h-1 bg-white rounded-full" />
        </div>
      </div>

      {/* Search and Controls */}
      <div className={controlsPanelClass}>
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-4 sm:space-y-0">
            <div>
              <h2 className={isDarkMode ? 'text-xl font-semibold text-gray-100 mb-2' : 'text-xl font-semibold text-gray-800 mb-2'}>Liste des Patients</h2>
              <p className={isDarkMode ? 'text-gray-300 text-sm' : 'text-gray-600 text-sm'}>
                {loading ? "Chargement..." : `${rows.length} patient(s) trouvé(s)`}
              </p>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <SearchIcon className={isDarkMode ? 'text-gray-400 h-5 w-5' : 'text-gray-500 h-5 w-5'} />
                </div>
                <input
                  type="text"
                  placeholder="Rechercher un patient..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className={inputClass}
                />
              </div>
              <button
                className={controlBtnClass}
                title="Filtres"
              >
                <FilterIcon className={isDarkMode ? 'text-gray-200 h-5 w-5' : 'text-gray-600 h-5 w-5'} />
              </button>
              <button
                onClick={() => load(q)}
                disabled={loading}
                className={controlBtnClass + (loading ? ' disabled:bg-gray-700' : '')}
                title="Actualiser"
              >
                <RefreshIcon className={isDarkMode ? 'text-gray-200 h-5 w-5' : 'text-gray-600 h-5 w-5'} />
              </button>
            </div>
          </div>
        </div>
        
        {loading && (
          <div className="h-1 bg-gray-200 rounded-b-2xl overflow-hidden">
            <div className="h-full bg-green-500 animate-pulse" />
          </div>
        )}
      </div>

      {/* Patients Table */}
      <div className={tablePanelClass}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={tableHeaderClass}>
                <th className="px-6 py-4 text-left">
                  <div className="flex items-center space-x-1">
                    <PersonIcon className={isDarkMode ? 'text-green-400 h-5 w-5' : 'text-green-600 h-5 w-5'} />
                    <span className={isDarkMode ? 'font-semibold text-gray-100' : 'font-semibold text-gray-800'}>Patient</span>
                  </div>
                </th>
                <th className="px-6 py-4 text-left">
                  <div className="flex items-center space-x-1">
                    <EmailIcon className={isDarkMode ? 'text-green-400 h-5 w-5' : 'text-green-600 h-5 w-5'} />
                    <span className={isDarkMode ? 'font-semibold text-gray-100' : 'font-semibold text-gray-800'}>Email</span>
                  </div>
                </th>
                <th className="px-6 py-4 text-left">
                  <div className="flex items-center space-x-1">
                    <PhoneIcon className={isDarkMode ? 'text-green-400 h-5 w-5' : 'text-green-600 h-5 w-5'} />
                    <span className={isDarkMode ? 'font-semibold text-gray-100' : 'font-semibold text-gray-800'}>Téléphone</span>
                  </div>
                </th>
                <th className="px-6 py-4 text-left">
                  <div className="flex items-center space-x-1">
                    <EventIcon className={isDarkMode ? 'text-green-400 h-5 w-5' : 'text-green-600 h-5 w-5'} />
                    <span className={isDarkMode ? 'font-semibold text-gray-100' : 'font-semibold text-gray-800'}>Dernier RDV</span>
                  </div>
                </th>
                <th className="px-6 py-4 text-left">Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center space-y-4">
                      <div className={isDarkMode ? 'p-4 bg-gray-700 rounded-xl flex' : 'p-4 bg-gray-50 rounded-xl flex'}>
                        <PersonIcon className={isDarkMode ? 'text-5xl text-gray-300' : 'text-5xl text-gray-400'} />
                      </div>
                      <h3 className={isDarkMode ? 'text-gray-200 text-xl font-semibold' : 'text-gray-600 text-xl font-semibold'}>Aucun patient trouvé</h3>
                      <p className={isDarkMode ? 'text-gray-300 text-center max-w-md' : 'text-gray-500 text-center max-w-md'}>
                        {q ? "Essayez avec d'autres termes de recherche" : "Commencez à ajouter des patients"}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
              
              {rows.map((p, index) => {
                const u = p.utilisateur || {};
                return (
                  <tr 
                    key={p.id}
                    className={rowClass}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-4">
                        <div 
                          className={"w-11 h-11 rounded-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 flex items-center justify-center text-white font-semibold text-base"}
                          style={{
                            backgroundImage: getPhotoUrl(u.photo) ? `url(${getPhotoUrl(u.photo)})` : '',
                            backgroundSize: 'cover',
                            backgroundPosition: 'center'
                          }}
                        >
                          {!getPhotoUrl(u.photo) && getInitials(u.prenom, u.nom)}
                        </div>
                        <div>
                          <p className={nameClass}>
                            {`${u.prenom || ""} ${u.nom || ""}`.trim() || `Patient #${p.id}`}
                          </p>
                          {u.dateNaissance && (
                            <p className={smallText}>
                              Né(e) le {new Date(u.dateNaissance).toLocaleDateString('fr-FR')}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4">
                      {u.email ? (
                        <button
                          onClick={() => window.location.href = `mailto:${u.email}`}
                          className={isDarkMode ? 'text-gray-200 hover:text-green-300 hover:underline transition-colors cursor-pointer' : 'text-gray-700 hover:text-green-600 hover:underline transition-colors cursor-pointer'}
                          title="Envoyer un email"
                        >
                          {u.email}
                        </button>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    
                    <td className="px-6 py-4">
                      {u.telephone ? (
                        <button
                          onClick={() => window.location.href = `tel:${u.telephone}`}
                          className={isDarkMode ? 'text-gray-200 hover:text-green-300 hover:underline transition-colors cursor-pointer' : 'text-gray-700 hover:text-green-600 hover:underline transition-colors cursor-pointer'}
                          title="Appeler"
                        >
                          {u.telephone}
                        </button>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    
                    <td className="px-6 py-4">
                      <p className={`font-medium ${p.lastRdv ? (isDarkMode ? 'text-gray-100' : 'text-gray-800') : 'text-gray-400'}`}>
                        {fmtDate(p.lastRdv)}
                      </p>
                      {p.lastRdv && (
                        <p className={isDarkMode ? 'text-xs text-gray-300' : 'text-xs text-gray-600'}>Dernière consultation</p>
                      )}
                    </td>
                    
                    <td className="px-6 py-4">
                      {p.lastRdvStatut ? (
                        <span className={adjustBadge(getStatusStyles(p.lastRdvStatut))}>
                          {p.lastRdvStatut}
                        </span>
                      ) : (
                        <span className={isDarkMode ? 'px-2 py-1 rounded-lg border border-gray-600 text-gray-300 bg-gray-700 text-xs' : 'px-2 py-1 rounded-lg border border-gray-300 text-gray-500 bg-gray-50 text-xs'}>
                          Aucun RDV
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Stats */}
      {!loading && rows.length > 0 && (
        <div className="mt-6 text-center">
          <p className={isDarkMode ? 'text-sm text-gray-300' : 'text-sm text-gray-600'}>
            {rows.length} patient(s) • Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
          </p>
        </div>
      )}
    </div>
  );
}