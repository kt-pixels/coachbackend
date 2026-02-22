import Progress from "../models/Progress.js";

/**
 * @desc    Add new progress entry
 * @route   POST /api/progress
 * @access  Private
 */
export const addProgress = async (req, res, next) => {
  try {
    const {
      date,
      weight,
      bodyFat,
      muscleMass,
      measurements,
      notes,
      mood,
      energyLevel,
      sleepQuality,
    } = req.body;

    if (!weight) {
      return res.status(400).json({
        status: "error",
        message: "Weight is required",
      });
    }

    const progress = await Progress.create({
      user: req.user.id,
      date: date ? new Date(date) : new Date(),
      weight,
      bodyFat,
      muscleMass,
      measurements,
      notes,
      mood,
      energyLevel,
      sleepQuality,
    });

    res.status(201).json({
      status: "success",
      message: "Progress entry added successfully",
      data: { progress },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all progress entries
 * @route   GET /api/progress
 * @access  Private
 */
export const getProgress = async (req, res, next) => {
  try {
    const { startDate, endDate, limit = 50 } = req.query;

    const query = { user: req.user.id };

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const progressEntries = await Progress.find(query)
      .sort({ date: -1 })
      .limit(Number(limit));

    res.status(200).json({
      status: "success",
      results: progressEntries.length,
      data: { progress: progressEntries },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single progress entry
 * @route   GET /api/progress/:id
 * @access  Private
 */
export const getSingleProgress = async (req, res, next) => {
  try {
    const progress = await Progress.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!progress) {
      return res.status(404).json({
        status: "error",
        message: "Progress entry not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: { progress },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete progress entry
 * @route   DELETE /api/progress/:id
 * @access  Private
 */
export const deleteProgress = async (req, res, next) => {
  try {
    const progress = await Progress.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!progress) {
      return res.status(404).json({
        status: "error",
        message: "Progress entry not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Progress entry deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get weekly progress
 * @route   GET /api/progress/weekly
 * @access  Private
 */
export const getWeeklyProgress = async (req, res, next) => {
  try {
    const { weeks = 4 } = req.query;

    const data = await Progress.getWeeklyProgress(req.user.id, Number(weeks));

    res.status(200).json({
      status: "success",
      data: { weeklyProgress: data },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get progress summary
 * @route   GET /api/progress/summary
 * @access  Private
 */
export const getProgressSummary = async (req, res, next) => {
  try {
    const summary = await Progress.getProgressSummary(req.user.id);

    if (!summary) {
      return res.status(404).json({
        status: "error",
        message: "No progress data found",
      });
    }

    res.status(200).json({
      status: "success",
      data: { summary },
    });
  } catch (error) {
    next(error);
  }
};
