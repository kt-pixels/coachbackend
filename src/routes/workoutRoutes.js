import express from "express";
import {
  createWorkout,
  getWorkouts,
  getWorkout,
  updateWorkout,
  deleteWorkout,
  toggleWorkoutCompletion,
} from "../controllers/workoutController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * All workout routes are protected
 */
router.use(protect);

/**
 * @route   POST /api/workouts
 * @desc    Create new workout
 * @access  Private
 */
router.post("/", createWorkout);

/**
 * @route   GET /api/workouts
 * @desc    Get all workouts
 * @access  Private
 */
router.get("/", getWorkouts);

/**
 * @route   GET /api/workouts/:id
 * @desc    Get single workout
 * @access  Private
 */
router.get("/:id", getWorkout);

/**
 * @route   PUT /api/workouts/:id
 * @desc    Update workout
 * @access  Private
 */
router.put("/:id", updateWorkout);

/**
 * @route   PATCH /api/workouts/:id/complete
 * @desc    Toggle workout completion
 * @access  Private
 */
router.patch("/:id/complete", toggleWorkoutCompletion);

/**
 * @route   DELETE /api/workouts/:id
 * @desc    Delete workout
 * @access  Private
 */
router.delete("/:id", deleteWorkout);

export default router;
