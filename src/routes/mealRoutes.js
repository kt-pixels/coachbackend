import express from "express";
import {
  createMeal,
  getMeals,
  getMeal,
  updateMeal,
  deleteMeal,
  toggleComplete,
  getTodaySummary,
} from "../controllers/mealController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * All routes below are protected
 */
router.use(protect);

/**
 * @route   GET /api/meals/today/summary
 * @desc    Get today's meals with nutrition summary
 * @access  Private
 */
router.get("/today/summary", getTodaySummary);

/**
 * @route   POST /api/meals
 * @desc    Create new meal
 * @access  Private
 */
router.post("/", createMeal);

/**
 * @route   GET /api/meals
 * @desc    Get all meals (with filters & pagination)
 * @access  Private
 */
router.get("/", getMeals);

/**
 * @route   GET /api/meals/:id
 * @desc    Get single meal
 * @access  Private
 */
router.get("/:id", getMeal);

/**
 * @route   PUT /api/meals/:id
 * @desc    Update meal
 * @access  Private
 */
router.put("/:id", updateMeal);

/**
 * @route   PATCH /api/meals/:id/complete
 * @desc    Toggle meal completion
 * @access  Private
 */
router.patch("/:id/complete", toggleComplete);

/**
 * @route   DELETE /api/meals/:id
 * @desc    Delete meal
 * @access  Private
 */
router.delete("/:id", deleteMeal);

export default router;
