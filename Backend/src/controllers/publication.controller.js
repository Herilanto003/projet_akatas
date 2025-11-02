const { 
  createPublication, 
  getAllPublications, 
  getPublicationById, 
  updatePublication, 
  deletePublication,
  likePublication,
  unlikePublication,
  getCommentsByPublication
} = require("../services/publication.service");

// ✅ Création
const createPublicationController = async (req, res) => {
  try {
    const { description } = req.body;

    // récupérer id depuis token
    const userId = req.user?.id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "Utilisateur non authentifié",
      });
    }

    const images = req.files?.map((file) => `/uploads/publications/${file.filename}`).join(",") || "";

    const publication = await createPublication({
      description,
      images,
      utilisateurId: userId,
    });

    res.status(201).json({
      success: true,
      message: "Publication créée avec succès",
      data: publication,
    });
  } catch (error) {
    console.error("Create publication error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Récupérer toutes les publications
const getAllPublicationsController = async (req, res) => {
  try {
    const publications = await getAllPublications();
    res.status(200).json({
      success: true,
      message: "Publications récupérées avec succès",
      data: publications,
    });
  } catch (error) {
    console.error("Get publications error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Récupérer une publication
const getPublicationByIdController = async (req, res) => {
  try {
    const { id } = req.params;
    const publication = await getPublicationById(parseInt(id));
    if (!publication) {
      return res.status(404).json({ success: false, message: "Publication non trouvée" });
    }
    res.status(200).json({ success: true, data: publication });
  } catch (error) {
    console.error("Get publication error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Modifier
const updatePublicationController = async (req, res) => {
  try {
    const { id } = req.params;
    const { description } = req.body;
    const images = req.files?.map(file => `/uploads/publications/${file.filename}`).join(",") || null;

    const updatedPublication = await updatePublication(parseInt(id), {
      description,
      ...(images && { images }),
    });

    res.status(200).json({
      success: true,
      message: "Publication mise à jour avec succès",
      data: updatedPublication,
    });
  } catch (error) {
    console.error("Update publication error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Supprimer
const deletePublicationController = async (req, res) => {
  try {
    const { id } = req.params;
    await deletePublication(parseInt(id));
    res.status(200).json({ success: true, message: "Publication supprimée" });
  } catch (error) {
    console.error("Delete publication error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Like a publication
const likePublicationController = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const reaction = await likePublication(parseInt(id), userId);
    
    res.status(200).json({
      success: true,
      message: "Publication likée",
      data: reaction,
    });
  } catch (error) {
    console.error("Like publication error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Unlike a publication
const unlikePublicationController = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    await unlikePublication(parseInt(id), userId);
    
    res.status(200).json({
      success: true,
      message: "Like retiré",
    });
  } catch (error) {
    console.error("Unlike publication error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Get comments by publication
const getCommentsByPublicationController = async (req, res) => {
  try {
    const { id } = req.params;
    const comments = await getCommentsByPublication(parseInt(id));
    
    res.status(200).json({
      success: true,
      message: "Commentaires récupérés",
      data: comments,
    });
  } catch (error) {
    console.error("Get comments error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ✅ Export
module.exports = {
  createPublicationController,
  getAllPublicationsController,
  getPublicationByIdController,
  updatePublicationController,
  deletePublicationController,
  likePublicationController,
  unlikePublicationController,
  getCommentsByPublicationController
};