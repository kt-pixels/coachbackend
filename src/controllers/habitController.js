import Habit from "../models/Habit.js";

/**
 * @desc    Create new habit
 * @route   POST /api/habits
 * @access  Private
 */
export const createHabit = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      icon,
      color,
      frequency,
      targetDays,
      reminderTime,
    } = req.body;

    if (!name || !category) {
      return res.status(400).json({
        status: "error",
        message: "Habit name and category are required",
      });
    }

    const habit = await Habit.create({
      user: req.user.id,
      name: name.trim(),
      description,
      category,
      icon,
      color,
      frequency,
      targetDays,
      reminderTime,
    });

    res.status(201).json({
      status: "success",
      message: "Habit created successfully",
      data: { habit },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all habits
 * @route   GET /api/habits
 * @access  Private
 */
export const getHabits = async (req, res, next) => {
  try {
    const habits = await Habit.find({ user: req.user.id }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      status: "success",
      results: habits.length,
      data: { habits },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get daily habits
 * @route   GET /api/habits/daily
 * @access  Private
 */
export const getDailyHabits = async (req, res, next) => {
  try {
    const { date } = req.query;

    const habits = await Habit.getDailyHabits(
      req.user.id,
      date ? new Date(date) : new Date(),
    );

    res.status(200).json({
      status: "success",
      data: { habits },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single habit
 * @route   GET /api/habits/:id
 * @access  Private
 */
export const getHabit = async (req, res, next) => {
  try {
    const habit = await Habit.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!habit) {
      return res.status(404).json({
        status: "error",
        message: "Habit not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: { habit },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update habit
 * @route   PUT /api/habits/:id
 * @access  Private
 */
export const updateHabit = async (req, res, next) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true, runValidators: true },
    );

    if (!habit) {
      return res.status(404).json({
        status: "error",
        message: "Habit not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Habit updated successfully",
      data: { habit },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle habit completion for a date
 * @route   PATCH /api/habits/:id/toggle
 * @access  Private
 */
export const toggleHabit = async (req, res, next) => {
  try {
    const { date, notes } = req.body;

    const habit = await Habit.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!habit) {
      return res.status(404).json({
        status: "error",
        message: "Habit not found",
      });
    }

    await habit.toggleCompletion(date ? new Date(date) : new Date(), notes);

    res.status(200).json({
      status: "success",
      message: "Habit completion toggled",
      data: { habit },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete habit
 * @route   DELETE /api/habits/:id
 * @access  Private
 */
export const deleteHabit = async (req, res, next) => {
  try {
    const habit = await Habit.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!habit) {
      return res.status(404).json({
        status: "error",
        message: "Habit not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Habit deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
