import Workout from "../models/Workout.js";

/**
 * @desc    Create new workout
 * @route   POST /api/workouts
 * @access  Private
 */
export const createWorkout = async (req, res, next) => {
  try {
    const {
      name,
      type,
      scheduledDate,
      scheduledTime,
      duration,
      intensity,
      exercises,
      notes,
      isRecurring,
      recurringDays,
    } = req.body;

    if (!name || !type) {
      return res.status(400).json({
        status: "error",
        message: "Workout name and type are required",
      });
    }

    const workout = await Workout.create({
      user: req.user.id,
      name: name.trim(),
      type,
      scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
      scheduledTime,
      duration,
      intensity,
      exercises: exercises || [],
      notes,
      isRecurring: isRecurring || false,
      recurringDays: recurringDays || [],
    });

    res.status(201).json({
      status: "success",
      message: "Workout created successfully",
      data: { workout },
    });
  } catch (error) {
    next(error);
  }
};

// backend/src/controllers/workoutController.js - UPDATE getWorkouts function

/**
 * @desc    Get all workouts
 * @route   GET /api/workouts
 * @access  Private
 */
export const getWorkouts = async (req, res, next) => {
  try {
    const { startDate, endDate, type, completed } = req.query;

    const query = { user: req.user.id };

    if (type) query.type = type;
    if (completed !== undefined) query.isCompleted = completed === "true";

    // Date filtering with proper parsing
    if (startDate || endDate) {
      query.scheduledDate = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.scheduledDate.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.scheduledDate.$lte = end;
      }
    }

    const workouts = await Workout.find(query).sort({
      scheduledDate: 1,
      scheduledTime: 1,
    });

    res.status(200).json({
      status: "success",
      results: workouts.length,
      data: { workouts },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single workout
 * @route   GET /api/workouts/:id
 * @access  Private
 */
export const getWorkout = async (req, res, next) => {
  try {
    const workout = await Workout.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!workout) {
      return res.status(404).json({
        status: "error",
        message: "Workout not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: { workout },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update workout
 * @route   PUT /api/workouts/:id
 * @access  Private
 */
export const updateWorkout = async (req, res, next) => {
  try {
    const workout = await Workout.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true, runValidators: true },
    );

    if (!workout) {
      return res.status(404).json({
        status: "error",
        message: "Workout not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Workout updated successfully",
      data: { workout },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle workout completion
 * @route   PATCH /api/workouts/:id/complete
 * @access  Private
 */
export const toggleWorkoutCompletion = async (req, res, next) => {
  try {
    const workout = await Workout.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!workout) {
      return res.status(404).json({
        status: "error",
        message: "Workout not found",
      });
    }

    workout.isCompleted = !workout.isCompleted;
    workout.completedAt = workout.isCompleted ? new Date() : null;
    await workout.save();

    res.status(200).json({
      status: "success",
      message: `Workout marked as ${
        workout.isCompleted ? "completed" : "incomplete"
      }`,
      data: { workout },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete workout
 * @route   DELETE /api/workouts/:id
 * @access  Private
 */
export const deleteWorkout = async (req, res, next) => {
  try {
    const workout = await Workout.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!workout) {
      return res.status(404).json({
        status: "error",
        message: "Workout not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Workout deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
