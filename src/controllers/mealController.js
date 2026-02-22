import Meal from "../models/Meal.js";
import Alarm from "../models/Alarm.js";
import { getNutritionInfo } from "../services/nutritionService.js";

// @desc    Create new meal with auto nutrition and alarm
// @route   POST /api/meals
// @access  Private
export const createMeal = async (req, res, next) => {
  try {
    const {
      name,
      type,
      scheduledTime,
      items,
      notes,
      date,
      isRecurring,
      recurringDays,
      enableAlarm = true, // New field
    } = req.body;

    // Validation
    if (!name || !type || !scheduledTime) {
      return res.status(400).json({
        status: "error",
        message: "Please provide name, type, and scheduled time",
      });
    }

    // Get nutrition info for each item
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFats = 0;

    const processedItems = await Promise.all(
      (items || []).map(async (item) => {
        if (!item.calories || item.calories === 0) {
          // Auto-fetch nutrition if not provided
          const nutrition = await getNutritionInfo(item.name);
          item.calories = nutrition.calories;
          item.protein = nutrition.protein;
          item.carbs = nutrition.carbs;
          item.fats = nutrition.fat;
        }

        totalCalories += item.calories || 0;
        totalProtein += item.protein || 0;
        totalCarbs += item.carbs || 0;
        totalFats += item.fats || 0;

        return item;
      }),
    );

    // Create meal
    const meal = await Meal.create({
      user: req.user.id,
      name: name.trim(),
      type,
      scheduledTime,
      items: processedItems,
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFats,
      notes: notes ? notes.trim() : "",
      date: date ? new Date(date) : new Date(),
      isRecurring: isRecurring || false,
      recurringDays: recurringDays || [],
    });

    // Create alarm if enabled
    let alarm = null;
    if (enableAlarm) {
      const mealDate = new Date(date || new Date());
      const [hours, minutes] = scheduledTime.split(":");
      mealDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      const dayNames = [
        "sunday",
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
      ];
      const dayOfWeek = dayNames[mealDate.getDay()];

      alarm = await Alarm.create({
        user: req.user.id,
        name: `Meal: ${name}`,
        type: "meal",
        time: scheduledTime,
        days: isRecurring ? recurringDays || [dayOfWeek] : [dayOfWeek],
        title: "Time to eat! 🍽️",
        message: `Your ${type.replace("_", " ")} "${name}" is ready! ${totalCalories} kcal | ${totalProtein}g protein`,
        relatedMeal: meal._id,
        sound: "gentle",
        vibrate: true,
      });

      // Calculate next trigger
      alarm.stats.nextScheduled = alarm.calculateNextTrigger();
      await alarm.save();
    }

    res.status(201).json({
      status: "success",
      message: "Meal created successfully",
      data: {
        meal,
        alarm,
        nutrition: {
          calories: totalCalories,
          protein: totalProtein,
          carbs: totalCarbs,
          fats: totalFats,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle meal completion and update progress
// @route   PATCH /api/meals/:id/complete
// @access  Private
export const toggleComplete = async (req, res, next) => {
  try {
    const meal = await Meal.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!meal) {
      return res.status(404).json({
        status: "error",
        message: "Meal not found",
      });
    }

    meal.isCompleted = !meal.isCompleted;
    meal.completedAt = meal.isCompleted ? new Date() : null;
    await meal.save();

    // Update user's daily progress (optional - can be calculated on frontend)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todaysMeals = await Meal.find({
      user: req.user.id,
      date: { $gte: today, $lt: tomorrow },
    });

    const progress = {
      totalMeals: todaysMeals.length,
      completedMeals: todaysMeals.filter((m) => m.isCompleted).length,
      totalCalories: todaysMeals.reduce(
        (sum, m) => sum + (m.totalCalories || 0),
        0,
      ),
      consumedCalories: todaysMeals
        .filter((m) => m.isCompleted)
        .reduce((sum, m) => sum + (m.totalCalories || 0), 0),
      completionRate:
        todaysMeals.length > 0
          ? Math.round(
              (todaysMeals.filter((m) => m.isCompleted).length /
                todaysMeals.length) *
                100,
            )
          : 0,
    };

    res.status(200).json({
      status: "success",
      message: `Meal marked as ${meal.isCompleted ? "completed" : "incomplete"}`,
      data: {
        meal,
        progress,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get today's summary with progress
// @route   GET /api/meals/today/summary
// @access  Private
export const getTodaySummary = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const meals = await Meal.find({
      user: req.user.id,
      date: { $gte: today, $lt: tomorrow },
    }).sort({ scheduledTime: 1 });

    // Calculate totals
    const summary = meals.reduce(
      (acc, meal) => {
        acc.totalCalories += meal.totalCalories || 0;
        acc.totalProtein += meal.totalProtein || 0;
        acc.totalCarbs += meal.totalCarbs || 0;
        acc.totalFats += meal.totalFats || 0;
        acc.completedMeals += meal.isCompleted ? 1 : 0;
        return acc;
      },
      {
        totalCalories: 0,
        totalProtein: 0,
        totalCarbs: 0,
        totalFats: 0,
        completedMeals: 0,
        totalMeals: meals.length,
      },
    );

    // Get upcoming alarms for today
    const alarms = await Alarm.find({
      user: req.user.id,
      type: "meal",
      "stats.nextScheduled": { $gte: today, $lt: tomorrow },
      isEnabled: true,
    }).sort({ time: 1 });

    res.status(200).json({
      status: "success",
      data: {
        date: today,
        meals,
        summary: {
          ...summary,
          completionRate:
            meals.length > 0
              ? Math.round((summary.completedMeals / meals.length) * 100)
              : 0,
          caloriesRemaining: 3000 - summary.totalCalories, // User's target
        },
        upcomingAlarms: alarms,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all meals for user
// @route   GET /api/meals
// @access  Private
export const getMeals = async (req, res, next) => {
  try {
    const { date, type, startDate, endDate, limit = 50, page = 1 } = req.query;

    // Build query
    const query = { user: req.user.id };

    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);

      query.date = {
        $gte: targetDate,
        $lt: nextDay,
      };
    } else if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    if (type) {
      query.type = type;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const meals = await Meal.find(query)
      .sort({ date: -1, scheduledTime: 1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await Meal.countDocuments(query);

    res.status(200).json({
      status: "success",
      results: meals.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: {
        meals,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single meal
// @route   GET /api/meals/:id
// @access  Private
export const getMeal = async (req, res, next) => {
  try {
    const meal = await Meal.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!meal) {
      return res.status(404).json({
        status: "error",
        message: "Meal not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        meal,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update meal
// @route   PUT /api/meals/:id
// @access  Private
export const updateMeal = async (req, res, next) => {
  try {
    const {
      name,
      type,
      scheduledTime,
      items,
      notes,
      date,
      isRecurring,
      recurringDays,
      isCompleted,
    } = req.body;

    // Build update object
    const updateFields = {};
    if (name) updateFields.name = name.trim();
    if (type) updateFields.type = type;
    if (scheduledTime) {
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(scheduledTime)) {
        return res.status(400).json({
          status: "error",
          message: "Invalid time format. Use HH:mm",
        });
      }
      updateFields.scheduledTime = scheduledTime;
    }
    if (items) updateFields.items = items;
    if (notes !== undefined) updateFields.notes = notes.trim();
    if (date) updateFields.date = new Date(date);
    if (isRecurring !== undefined) updateFields.isRecurring = isRecurring;
    if (recurringDays) updateFields.recurringDays = recurringDays;

    // Handle completion status
    if (isCompleted !== undefined) {
      updateFields.isCompleted = isCompleted;
      if (isCompleted) {
        updateFields.completedAt = new Date();
      } else {
        updateFields.completedAt = null;
      }
    }

    const meal = await Meal.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      updateFields,
      { new: true, runValidators: true },
    );

    if (!meal) {
      return res.status(404).json({
        status: "error",
        message: "Meal not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Meal updated successfully",
      data: {
        meal,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete meal
// @route   DELETE /api/meals/:id
// @access  Private
export const deleteMeal = async (req, res, next) => {
  try {
    const meal = await Meal.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!meal) {
      return res.status(404).json({
        status: "error",
        message: "Meal not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Meal deleted successfully",
      data: {
        meal,
      },
    });
  } catch (error) {
    next(error);
  }
};
