import express from "express";
import {
  createHabit,
  getHabits,
  getDailyHabits,
  getHabit,
  updateHabit,
  toggleHabit,
  deleteHabit,
} from "../controllers/habitController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * All habit routes are protected
 */
router.use(protect);

/**
 * @route   GET /api/habits/daily
 * @desc    Get daily habits
 * @access  Private
 */
router.get("/daily", getDailyHabits);

/**
 * @route   POST /api/habits
 * @desc    Create new habit
 * @access  Private
 */
router.post("/", createHabit);

/**
 * @route   GET /api/habits
 * @desc    Get all habits
 * @access  Private
 */
router.get("/", getHabits);

/**
 * @route   GET /api/habits/:id
 * @desc    Get single habit
 * @access  Private
 */
router.get("/:id", getHabit);

/**
 * @route   PUT /api/habits/:id
 * @desc    Update habit
 * @access  Private
 */
router.put("/:id", updateHabit);

/**
 * @route   PATCH /api/habits/:id/toggle
 * @desc    Toggle habit completion
 * @access  Private
 */
router.patch("/:id/toggle", toggleHabit);

/**
 * @route   DELETE /api/habits/:id
 * @desc    Delete habit
 * @access  Private
 */
router.delete("/:id", deleteHabit);

export default router;
