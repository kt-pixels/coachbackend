// backend/src/routes/dashboardRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getTodayStats,
  getWeightHistory,
  getHabitsDashboard,
} from "../controllers/dashboardController.js";

const router = express.Router();

// All routes protected
router.use(protect);

router.get("/today-stats", getTodayStats);
router.get("/weight-history", getWeightHistory);
router.get("/habits", getHabitsDashboard);

export default router;
