// backend/src/controllers/dashboardController.js
import User from "../models/User.js";
import Meal from "../models/Meal.js";
import Workout from "../models/Workout.js";
import WeightLog from "../models/WeightLog.js";
import Habit from "../models/Habit.js";
import Alarm from "../models/Alarm.js";

// Helper to get today's date range
const getTodayRange = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return { today, tomorrow };
};

// @desc    Get complete today's stats
// @route   GET /api/dashboard/today-stats
// @access  Private
export const getTodayStats = async (req, res, next) => {
  try {
    const { today, tomorrow } = getTodayRange();
    const userId = req.user.id;

    // Get user for targets
    const user = await User.findById(userId);

    // Fetch all today's data in parallel
    const [meals, workouts, habits] = await Promise.all([
      Meal.find({
        user: userId,
        date: { $gte: today, $lt: tomorrow },
      }).sort({ scheduledTime: 1 }),

      Workout.find({
        user: userId,
        scheduledDate: { $gte: today, $lt: tomorrow },
      }).sort({ scheduledTime: 1 }),

      Habit.find({ user: userId, isActive: true }),
    ]);

    // Calculate totals
    const caloriesConsumed = meals.reduce(
      (sum, meal) => sum + (meal.totalCalories || 0),
      0,
    );
    const proteinConsumed = meals.reduce(
      (sum, meal) => sum + (meal.totalProtein || 0),
      0,
    );

    const caloriesBurned = workouts.reduce(
      (sum, w) => sum + (w.caloriesBurned || 0),
      0,
    );

    const completedMeals = meals.filter((m) => m.isCompleted).length;
    const completedWorkouts = workouts.filter((w) => w.isCompleted).length;
    const completedHabits = habits.filter((h) => h.isCompletedOn(today)).length;

    // Get upcoming alarms
    const alarms = await Alarm.find({
      user: userId,
      isEnabled: true,
      "stats.nextScheduled": { $gte: today, $lt: tomorrow },
    }).sort({ time: 1 });

    res.status(200).json({
      status: "success",
      data: {
        date: today,
        nutrition: {
          caloriesConsumed,
          proteinConsumed,
          targetCalories: user.dailyCalorieTarget || 3000,
        },
        meals: meals.map((m) => ({
          _id: m._id,
          name: m.name,
          type: m.type,
          scheduledTime: m.scheduledTime,
          totalCalories: m.totalCalories,
          totalProtein: m.totalProtein,
          isCompleted: m.isCompleted,
        })),
        workouts: workouts.map((w) => ({
          _id: w._id,
          name: w.name,
          isCompleted: w.isCompleted,
        })),
        habits: {
          completed: completedHabits,
          total: habits.length,
        },
        summary: {
          completedMeals,
          totalMeals: meals.length,
          completedWorkouts,
          totalWorkouts: workouts.length,
        },
        upcomingAlarms: alarms,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get weight history
// @route   GET /api/dashboard/weight-history
// @access  Private
export const getWeightHistory = async (req, res, next) => {
  try {
    const { range = "7d" } = req.query;
    const days = parseInt(range) || 7;
    const userId = req.user.id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const history = await WeightLog.find({
      user: userId,
      date: { $gte: startDate },
    }).sort({ date: 1 });

    const user = await User.findById(userId).select(
      "targetWeight currentWeight",
    );

    res.status(200).json({
      status: "success",
      data: {
        history: history.map((h) => ({
          date: h.date.toISOString().split("T")[0],
          weight: h.weight,
        })),
        target: user.targetWeight,
        current: user.currentWeight,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get habits dashboard data
// @route   GET /api/dashboard/habits
// @access  Private
export const getHabitsDashboard = async (req, res, next) => {
  try {
    const { today } = getTodayRange();
    const userId = req.user.id;

    const habits = await Habit.find({ user: userId, isActive: true });

    const habitsData = habits.map((habit) => ({
      _id: habit._id,
      name: habit.name,
      streak: habit.streak,
      completedToday: habit.isCompletedOn(today),
    }));

    res.status(200).json({
      status: "success",
      data: {
        habits: habitsData,
        summary: {
          total: habits.length,
          completedToday: habitsData.filter((h) => h.completedToday).length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
