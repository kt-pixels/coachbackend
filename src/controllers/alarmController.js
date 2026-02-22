import Alarm from "../models/Alarm.js";

/**
 * @desc    Create new alarm
 * @route   POST /api/alarms
 * @access  Private
 */
export const createAlarm = async (req, res, next) => {
  try {
    const {
      name,
      type,
      time,
      days,
      timezone,
      sound,
      volume,
      vibrate,
      title,
      message,
      relatedMeal,
      relatedWorkout,
      relatedHabit,
      snoozeDuration,
    } = req.body;

    if (!name || !type || !time || !days || days.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Name, type, time and at least one day are required",
      });
    }

    const alarm = await Alarm.create({
      user: req.user.id,
      name: name.trim(),
      type,
      time,
      days,
      timezone,
      sound,
      volume,
      vibrate,
      title,
      message,
      relatedMeal,
      relatedWorkout,
      relatedHabit,
      snoozeDuration,
    });

    // Calculate next trigger
    alarm.stats.nextScheduled = alarm.calculateNextTrigger();
    await alarm.save();

    res.status(201).json({
      status: "success",
      message: "Alarm created successfully",
      data: {
        alarm: {
          ...alarm.toObject(),
          nextTrigger: alarm.calculateNextTrigger(),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all alarms for user
 * @route   GET /api/alarms
 * @access  Private
 */
export const getAlarms = async (req, res, next) => {
  try {
    const alarms = await Alarm.getUserAlarmsWithNextTrigger(req.user.id);

    res.status(200).json({
      status: "success",
      results: alarms.length,
      data: { alarms },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single alarm
 * @route   GET /api/alarms/:id
 * @access  Private
 */
export const getAlarm = async (req, res, next) => {
  try {
    const alarm = await Alarm.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!alarm) {
      return res.status(404).json({
        status: "error",
        message: "Alarm not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        alarm: {
          ...alarm.toObject(),
          nextTrigger: alarm.calculateNextTrigger(),
          isDue: alarm.shouldTrigger(),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update alarm
 * @route   PUT /api/alarms/:id
 * @access  Private
 */
export const updateAlarm = async (req, res, next) => {
  try {
    const alarm = await Alarm.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true, runValidators: true },
    );

    if (!alarm) {
      return res.status(404).json({
        status: "error",
        message: "Alarm not found",
      });
    }

    alarm.stats.nextScheduled = alarm.calculateNextTrigger();
    await alarm.save();

    res.status(200).json({
      status: "success",
      message: "Alarm updated successfully",
      data: {
        alarm: {
          ...alarm.toObject(),
          nextTrigger: alarm.calculateNextTrigger(),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle alarm enable/disable
 * @route   PATCH /api/alarms/:id/toggle
 * @access  Private
 */
export const toggleAlarm = async (req, res, next) => {
  try {
    const alarm = await Alarm.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!alarm) {
      return res.status(404).json({
        status: "error",
        message: "Alarm not found",
      });
    }

    alarm.isEnabled = !alarm.isEnabled;
    alarm.stats.nextScheduled = alarm.calculateNextTrigger();
    await alarm.save();

    res.status(200).json({
      status: "success",
      message: `Alarm ${alarm.isEnabled ? "enabled" : "disabled"} successfully`,
      data: {
        alarm,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete alarm
 * @route   DELETE /api/alarms/:id
 * @access  Private
 */
export const deleteAlarm = async (req, res, next) => {
  try {
    const alarm = await Alarm.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!alarm) {
      return res.status(404).json({
        status: "error",
        message: "Alarm not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Alarm deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
