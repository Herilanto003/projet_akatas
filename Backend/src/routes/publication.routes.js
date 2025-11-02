const express = require("express");
const { body } = require("express-validator");
const {
  createPublicationController,
  getAllPublicationsController,
  getPublicationByIdController,
  updatePublicationController,
  deletePublicationController,
  likePublicationController,
  unlikePublicationController,
  getCommentsByPublicationController
} = require("../controllers/publication.controller");

const { authenticate } = require("../middleware/auth.middleware");
const uploadPublication = require("../middleware/uploadPublication.middleware");

const router = express.Router();

/**
 * @route   POST /api/publications
 * @desc    Create a new publication (avec plusieurs images)
 * @access  Private
 */
router.post(
  "/",
  authenticate,
  uploadPublication.array("images", 5), // max 5 images
  [
    body("description").notEmpty().withMessage("Description is required")
  ],
  createPublicationController
);

router.get("/", getAllPublicationsController);
router.get("/:id", getPublicationByIdController);
router.put(
  "/:id",
  authenticate,
  uploadPublication.array("images", 5),
  updatePublicationController
);
router.delete("/:id", authenticate, deletePublicationController);

// Nouvelles routes pour les likes et commentaires
router.post("/:id/like", authenticate, likePublicationController);
router.delete("/:id/like", authenticate, unlikePublicationController);
router.get("/:id/comments", getCommentsByPublicationController);

module.exports = router;