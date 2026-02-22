import express from "express";
import {
  addProgress,
  getProgress,
  getSingleProgress,
  deleteProgress,
  getWeeklyProgress,
  getProgressSummary,
} from "../controllers/progressController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * All progress routes are protected
 */
router.use(protect);

/**
 * @route   GET /api/progress/weekly
 * @desc    Get weekly progress data
 * @access  Private
 */
router.get("/weekly", getWeeklyProgress);

/**
 * @route   GET /api/progress/summary
 * @desc    Get progress summary
 * @access  Private
 */
router.get("/summary", getProgressSummary);

/**
 * @route   POST /api/progress
 * @desc    Add new progress entry
 * @access  Private
 */
router.post("/", addProgress);

/**
 * @route   GET /api/progress
 * @desc    Get all progress entries
 * @access  Private
 */
router.get("/", getProgress);

/**
 * @route   GET /api/progress/:id
 * @desc    Get single progress entry
 * @access  Private
 */
router.get("/:id", getSingleProgress);

/**
 * @route   DELETE /api/progress/:id
 * @desc    Delete progress entry
 * @access  Private
 */
router.delete("/:id", deleteProgress);

export default router;
