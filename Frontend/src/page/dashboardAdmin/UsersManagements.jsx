import React, { useEffect, useState } from "react";
import { usersAPI } from "../../services/api";
import { Edit, Trash2, AlertCircle, RefreshCw, Plus, X, Eye, EyeOff, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

const emptyForm = {
  nom: "",
  prenom: "",
  email: "",
  telephone: "",
  role: "patient",
  motDePasse: "",
};

export default function UserManagement({ isDarkMode = false }) {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [authError, setAuthError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const navigate = useNavigate();

  // Theme helpers
  const pageBg = isDarkMode
    ? 'min-h-screen bg-gradient-to-br from-neutral-900 via-slate-900 to-neutral-800 text-gray-100 p-6 relative overflow-hidden'
    : 'min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-100 p-6 relative overflow-hidden';
  const headerBg = isDarkMode ? 'bg-emerald-800/20 text-gray-100 rounded-3xl p-8 shadow-2xl' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 text-white rounded-3xl p-8 shadow-2xl';
  const containerPanel = isDarkMode ? 'mb-8 bg-gray-800/60 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-gray-700' : 'mb-8 bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border-2 border-indigo-100';
  const inputBg = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-white';
  const inputBorder = isDarkMode ? 'border border-gray-600 rounded-2xl focus:ring-0 focus:border-emerald-400' : 'border-2 border-indigo-200 rounded-2xl focus:ring-4 focus:ring-indigo-300 focus:border-indigo-500';
  const tableBg = isDarkMode ? 'overflow-hidden bg-gray-800/60 backdrop-blur-sm shadow-2xl rounded-3xl border border-gray-700' : 'overflow-hidden bg-white/90 backdrop-blur-sm shadow-2xl rounded-3xl border-2 border-indigo-100';
  const primaryBtn = isDarkMode ? 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-700 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white';
  const headingText = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-300' : 'text-blue-100';

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchTerm, selectedRole]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      setAuthError(false);

      const res = await usersAPI.getAll();
      console.log("Réponse backend (users):", res);

      if (res.success && res.data) {
        if (Array.isArray(res.data)) {
          setUsers(res.data);
        } else if (res.data.users) {
          setUsers(res.data.users);
        } else {
          setUsers([]);
        }
      } else {
        setError(res.message || "Impossible de charger les utilisateurs");
      }
    } catch (err) {
      console.error("Erreur récupération users:", err);

      if (err.response?.status === 401 || err.response?.status === 403) {
        setAuthError(true);
        setError("Accès refusé. Permissions insuffisantes.");
      } else {
        setError(err.response?.data?.message || "Erreur serveur");
      }
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;

    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.prenom.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.telephone.includes(searchTerm)
      );
    }

    if (selectedRole !== "all") {
      filtered = filtered.filter(user => user.role === selectedRole);
    }

    setFilteredUsers(filtered);
  };

  const openModal = (user = null) => {
    setEditUser(user);
    setForm(
      user
        ? { ...user, motDePasse: "" }
        : { ...emptyForm }
    );
    setShowPassword(false);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditUser(null);
    setForm(emptyForm);
    setShowPassword(false);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleRoleFilter = (role) => {
    setSelectedRole(role);
  };

  const handleSubmit = async (e) => {
    console.log("handleSubmit appelé");
    e.preventDefault();
    
    if (!editUser && !form.motDePasse) {
      alert("Le mot de passe est requis pour créer un utilisateur");
      return;
    }

    try {
      if (editUser) {
        const payload = { ...form };
        if (!payload.motDePasse) delete payload.motDePasse;
        const res = await usersAPI.updateUser(editUser.id, payload);
        if (res.success) {
          setUsers(users.map(u => u.id === editUser.id ? { ...u, ...payload } : u));
          closeModal();
        } else {
          alert(res.message || "Erreur lors de la modification");
        }
      } else {
        console.log("Payload envoyé à l'API pour création :", form);
        const res = await usersAPI.createUser(form);
        console.log("Réponse de l'API:", res);
        
        if (res.success && res.data) {
          setUsers([...users, res.data]);
          closeModal();
        } else {
          alert(res.message || "Erreur lors de la création");
        }
      }
    } catch (err) {
      console.error("Erreur détaillée:", err);
      alert(err.response?.data?.message || err.message || "Erreur serveur détaillée");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Voulez-vous vraiment supprimer cet utilisateur ?")) {
      return;
    }
    try {
      const res = await usersAPI.deleteUser(id);
      if (res.success) {
        setUsers(users.filter((u) => u.id !== id));
      } else {
        alert(res.message || "Erreur lors de la suppression");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Erreur serveur");
    }
  };

  const getRoleStyle = (role) => {
    switch (role) {
      case "admin":
        return "bg-gradient-to-r from-red-500 to-pink-500 text-white border-0 shadow-lg";
      case "practicien":
        return "bg-gradient-to-r from-blue-500 to-cyan-500 text-white border-0 shadow-lg";
      case "patient":
        return "bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0 shadow-lg";
      default:
        return "bg-gray-100 text-gray-700 border border-gray-200";
    }
  };

  const getRoleButtonStyle = (role) => {
    return selectedRole === role 
      ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg scale-105" 
      : "bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200 hover:border-green-300";
  };

  if (loading) {
    return (
      <div className={pageBg + ' flex justify-center items-center'}>
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="relative">
            <RefreshCw className={`w-16 h-16 mx-auto mb-4 ${isDarkMode ? 'text-emerald-300' : 'text-blue-600'} animate-spin`} />
            <div className="absolute inset-0 w-16 h-16 mx-auto animate-ping">
              <RefreshCw className={`w-16 h-16 ${isDarkMode ? 'text-emerald-600' : 'text-blue-400'} opacity-40`} />
            </div>
          </div>
          <p className={`${isDarkMode ? 'text-gray-200' : 'text-gray-700'} font-semibold text-xl animate-pulse`}>Chargement des utilisateurs...</p>
        </motion.div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className={pageBg}>
        <motion.div 
          className="max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className={isDarkMode ? 'bg-gray-800 rounded-3xl shadow-2xl p-8 text-center border-4 border-red-700' : 'bg-white rounded-3xl shadow-2xl p-8 text-center border-4 border-red-200'}>
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <AlertCircle className={`w-20 h-20 mx-auto mb-6 ${isDarkMode ? 'text-red-400' : 'text-red-500'}`} />
            </motion.div>
            <h3 className={`text-2xl font-bold mb-3 ${isDarkMode ? 'text-red-300' : 'text-red-800'}`}>Erreur d'authentification</h3>
            <p className={`${isDarkMode ? 'text-red-200' : 'text-red-600'} mb-6 text-lg`}>{error}</p>
            <button
              onClick={() => navigate('/login')}
              className={isDarkMode ? 'px-8 py-3 rounded-2xl bg-red-700 text-white hover:bg-red-600 transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-110 transform font-bold' : 'bg-gradient-to-r from-red-600 to-pink-600 text-white px-8 py-3 rounded-2xl hover:from-red-700 hover:to-pink-700 transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-110 transform font-bold'}
            >
              Se connecter
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={pageBg}>
        <motion.div 
          className="max-w-2xl mx-auto"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className={isDarkMode ? 'bg-gray-800 rounded-3xl shadow-2xl p-8 text-center border-4 border-yellow-700' : 'bg-white rounded-3xl shadow-2xl p-8 text-center border-4 border-yellow-200'}>
            <AlertCircle className={`w-20 h-20 mx-auto mb-6 animate-bounce ${isDarkMode ? 'text-yellow-300' : 'text-yellow-500'}`} />
            <h3 className={`text-2xl font-bold mb-3 ${isDarkMode ? 'text-yellow-300' : 'text-yellow-800'}`}>Erreur</h3>
            <p className={`${isDarkMode ? 'text-yellow-200' : 'text-yellow-700'} mb-6 text-lg`}>{error}</p>
            <button
              onClick={fetchUsers}
              className={isDarkMode ? 'px-8 py-3 rounded-2xl bg-yellow-700 text-white hover:bg-yellow-600 transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-110 transform flex items-center justify-center mx-auto font-bold' : 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-8 py-3 rounded-2xl hover:from-yellow-600 hover:to-orange-600 transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-110 transform flex items-center justify-center mx-auto font-bold'}
            >
              <RefreshCw className="w-5 h-5 mr-2" />
              Réessayer
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={pageBg}>
      {/* Particules de fond animées */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000 top-20 right-20"></div>
        <div className={`${isDarkMode ? 'absolute w-96 h-96 bg-gray-700 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-4000 bottom-20' : 'absolute w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000 bottom-20'}`}></div>
      </div>

      <div className="max-w-7xl mx-auto relative">
        {/* Header */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className={headerBg + ' hover:shadow-3xl transition-all duration-500 animate-gradient-x'}>
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <motion.h2
                  className="text-4xl font-extrabold mb-2"
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  Gestion des utilisateurs
                </motion.h2>
                <motion.p
                  className={`${subText} text-lg`}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  Administrez votre équipe et vos patients
                </motion.p>
              </div>
              
              <motion.div 
                className="flex space-x-3"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
              >
                <button
                  onClick={fetchUsers}
                  className={`${isDarkMode ? 'bg-gray-700/40 text-gray-100 hover:bg-gray-600/40' : 'bg-white/20 text-white hover:bg-white/30'} px-5 py-3 rounded-2xl transition-all duration-300 flex items-center shadow-lg hover:shadow-xl hover:scale-110 transform`}
                >
                  <RefreshCw className="w-5 h-5 mr-2" />
                  Actualiser
                </button>
                
                <button
                  onClick={() => openModal()}
                  className={`${isDarkMode ? 'bg-gray-700 text-gray-100 hover:bg-gray-600' : 'bg-white text-indigo-600 hover:bg-gray-50'} px-6 py-3 rounded-2xl transition-all duration-300 flex items-center shadow-xl hover:shadow-2xl hover:scale-110 transform font-bold`}
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Nouvel utilisateur
                </button>
                
                <span className="bg-white text-indigo-600 px-5 py-3 rounded-2xl text-sm font-bold shadow-lg animate-pulse-slow">
                  {filteredUsers.length} utilisateur{filteredUsers.length !== 1 ? 's' : ''}
                </span>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* Barre de recherche et filtres */}
        <motion.div 
          className={containerPanel}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Barre de recherche */}
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-indigo-500 transition-all duration-300 group-focus-within:scale-110" />
              <input
                type="text"
                placeholder="Rechercher par nom, prénom ou téléphone..."
                value={searchTerm}
                onChange={handleSearchChange}
                className={`w-full pl-12 pr-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300 hover:shadow-lg transform hover:-translate-y-1`}
              />
            </div>

            {/* Filtres par rôle */}
            <div className="flex space-x-2 flex-wrap gap-2">
              {["all", "patient", "practicien", "admin"].map((role, index) => (
                <motion.button
                  key={role}
                  onClick={() => handleRoleFilter(role)}
                  className={`px-5 py-3 rounded-2xl transition-all duration-300 font-semibold hover:scale-110 transform ${getRoleButtonStyle(role)}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 + index * 0.1 }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {role === "all" ? "Tous" : role === "patient" ? "Patients" : role === "practicien" ? "Practiciens" : "Admins"}
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Tableau utilisateurs */}
        <motion.div 
          className={tableBg}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-indigo-100 to-purple-100">
                  {["Nom", "Prénom", "Email", "Téléphone", "Rôle", "Actions"].map((header, index) => (
                      <motion.th
                      key={header}
                      className={`p-4 font-bold text-left ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + index * 0.05 }}
                    >
                      {header}
                    </motion.th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user, index) => (
                      <motion.tr
                        key={user.id}
                        className={`${isDarkMode ? 'border-b border-gray-700 hover:bg-gray-700/30' : 'border-b border-indigo-100 hover:bg-indigo-50/50'} transition-all duration-300 cursor-pointer`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        whileHover={{ scale: 1.01, backgroundColor: "rgba(224, 231, 255, 0.3)" }}
                      >
                        <td className={`p-4 font-semibold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{user.nom}</td>
                        <td className={`p-4 font-semibold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{user.prenom}</td>
                        <td className={`p-4 font-medium ${isDarkMode ? 'text-emerald-300 hover:text-emerald-200' : 'text-blue-600 hover:text-blue-700'} transition-colors`}>{user.email}</td>
                        <td className={`p-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{user.telephone || "N/A"}</td>
                        <td className="p-4">
                          <motion.span
                            className={`px-4 py-2 rounded-full text-xs font-bold ${getRoleStyle(user.role)} inline-block`}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            {user.role}
                          </motion.span>
                        </td>
                        <td className="p-4">
                          <div className="flex justify-center gap-3">
                            <motion.button
                              className={`${isDarkMode ? 'text-emerald-300 hover:text-emerald-200 hover:bg-gray-700' : 'text-blue-500 hover:text-blue-700 hover:bg-blue-100'} transition-colors p-3 rounded-2xl shadow-md hover:shadow-lg`}
                              onClick={() => openModal(user)}
                              title="Modifier l'utilisateur"
                              whileHover={{ scale: 1.2, rotate: 5 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <Edit size={20} />
                            </motion.button>

                            <motion.button
                              className={`${isDarkMode ? 'text-red-300 hover:text-red-200 hover:bg-gray-700' : 'text-red-500 hover:text-red-700 hover:bg-red-100'} transition-colors p-3 rounded-2xl shadow-md hover:shadow-lg disabled:opacity-50`}
                              onClick={() => handleDelete(user.id)}
                              title="Supprimer l'utilisateur"
                              disabled={user.role === "admin"}
                              whileHover={{ scale: 1.2, rotate: -5 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <Trash2 size={20} />
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="p-12 text-center">
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col items-center"
                          >
                            <motion.div
                              animate={{ y: [0, -10, 0] }}
                              transition={{ repeat: Infinity, duration: 2 }}
                            >
                              <AlertCircle className={`w-16 h-16 mb-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-400'}`} />
                            </motion.div>
                            <p className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-gray-100' : 'text-gray-700'}`}>Aucun utilisateur trouvé</p>
                            <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                              {searchTerm || selectedRole !== "all" 
                                ? "Aucun résultat pour votre recherche. Essayez d'autres termes." 
                                : "Les utilisateurs apparaîtront ici une fois inscrits."}
                            </p>
                          </motion.div>
                      </td>
                    </tr>
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Modal création/édition */}
        <AnimatePresence>
          {modalOpen && (
            <motion.div 
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div 
                className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative overflow-hidden"
                initial={{ scale: 0.8, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.8, y: 50 }}
                transition={{ type: "spring", damping: 25 }}
              >
                {/* Header du modal */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 animate-gradient-x opacity-50"></div>
                  <div className="relative flex items-center justify-between">
                    <h3 className="text-2xl font-extrabold">
                      {editUser ? "Modifier l'utilisateur" : "Créer un utilisateur"}
                    </h3>
                    <motion.button
                      className="text-white hover:text-indigo-200 transition-colors p-2"
                      onClick={closeModal}
                      whileHover={{ rotate: 90, scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <X size={24} />
                    </motion.button>
                  </div>
                </div>

                {/* Formulaire */}
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                  {[
                    { label: "Nom", name: "nom", type: "text" },
                    { label: "Prénom", name: "prenom", type: "text" },
                    { label: "Email", name: "email", type: "email" },
                    { label: "Téléphone", name: "telephone", type: "tel" },
                  ].map((field, index) => (
                    <motion.div
                      key={field.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <label className={`block text-sm font-bold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>{field.label}</label>
                      <input
                        type={field.type}
                        name={field.name}
                        value={form[field.name]}
                        onChange={handleChange}
                        required
                        className={`w-full px-4 py-3 rounded-2xl transition-all duration-300 hover:shadow-md ${inputBg} ${inputBorder}`}
                      />
                    </motion.div>
                  ))}

                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <label className={`block text-sm font-bold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>Rôle</label>
                    <select
                      name="role"
                      value={form.role}
                      onChange={handleChange}
                      required
                      className={`w-full px-4 py-3 rounded-2xl transition-all duration-300 ${inputBg} ${inputBorder}`}
                    >
                      <option value="patient">Patient</option>
                      <option value="practicien">Practicien</option>
                      <option value="admin">Admin</option>
                    </select>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                      <label className={`block text-sm font-bold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                      Mot de passe {editUser ? "(laisser vide pour ne pas changer)" : "*"}
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="motDePasse"
                        value={form.motDePasse}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 pr-12 rounded-2xl transition-all duration-300 ${inputBg} ${inputBorder}`}
                        required={!editUser}
                        placeholder={editUser ? "Laisser vide pour ne pas changer" : "Entrez le mot de passe"}
                      />
                      <motion.button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600 transition-colors p-1"
                        onClick={() => setShowPassword((v) => !v)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </motion.button>
                    </div>
                  </motion.div>

                  <motion.div 
                    className="flex justify-end gap-3 pt-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                  >
                    <motion.button
                      type="button"
                      onClick={closeModal}
                      className={`px-6 py-3 rounded-2xl transition-all duration-300 font-semibold shadow-md hover:shadow-lg ${isDarkMode ? 'bg-gray-700 text-gray-100 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300'}`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Annuler
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={handleSubmit}
                      className={`px-8 py-3 rounded-2xl text-white transition-all duration-300 font-bold shadow-xl hover:shadow-2xl ${isDarkMode ? 'bg-gradient-to-r from-indigo-800 to-purple-800 hover:from-indigo-700 hover:to-purple-700' : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700'}`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {editUser ? "Enregistrer" : "Créer"}
                    </motion.button>
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style jsx>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          25% {
            transform: translate(20px, -50px) scale(1.1);
          }
          50% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          75% {
            transform: translate(50px, 50px) scale(1.05);
          }
        }

        @keyframes gradient-x {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }

        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradient-x 3s ease infinite;
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }

        .animate-pulse-slow {
          animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: .8;
          }
        }
      `}</style>
    </div>
  );
}