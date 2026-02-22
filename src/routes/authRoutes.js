import express from "express";
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  uploadProfileImage,
  removeProfileImage,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import upload, { handleUploadError } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected routes
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.put("/password", protect, changePassword);

// Image routes with error handling
router.post(
  "/upload-image",
  protect,
  upload.single("image"),
  handleUploadError,
  uploadProfileImage,
);
router.delete("/remove-image", protect, removeProfileImage);

export default router;
