// backend/src/models/Habit.js
import mongoose from "mongoose";

const habitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Habit name is required"],
      trim: true,
      maxlength: [100, "Habit name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: [
          "nutrition",
          "exercise",
          "sleep",
          "hydration",
          "mental",
          "supplement",
          "other",
        ],
        message: "{VALUE} is not a valid category",
      },
    },
    icon: {
      type: String,
      default: "default",
    },
    color: {
      type: String,
      default: "#4F46E5",
    },
    frequency: {
      type: String,
      enum: ["daily", "weekly", "custom"],
      default: "daily",
    },
    targetDays: [
      {
        type: String,
        enum: [
          "monday",
          "tuesday",
          "wednesday",
          "thursday",
          "friday",
          "saturday",
          "sunday",
        ],
      },
    ],
    reminderTime: {
      type: String, // Format: "HH:mm"
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Please use HH:mm format"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    streak: {
      current: {
        type: Number,
        default: 0,
      },
      longest: {
        type: Number,
        default: 0,
      },
      lastCompleted: {
        type: Date,
      },
    },
    completions: [
      {
        date: {
          type: Date,
          required: true,
        },
        completed: {
          type: Boolean,
          default: true,
        },
        notes: {
          type: String,
          trim: true,
          maxlength: [200, "Notes cannot exceed 200 characters"],
        },
      },
    ],
    stats: {
      totalCompletions: {
        type: Number,
        default: 0,
      },
      completionRate: {
        type: Number,
        default: 0, // percentage
      },
      startDate: {
        type: Date,
        default: Date.now,
      },
    },
  },
  {
    timestamps: true,
  },
);

// Method to check if habit is completed for a specific date
habitSchema.methods.isCompletedOnDate = function (date) {
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);

  return this.completions.some((completion) => {
    const completionDate = new Date(completion.date);
    completionDate.setHours(0, 0, 0, 0);
    return (
      completionDate.getTime() === targetDate.getTime() && completion.completed
    );
  });
};

// Method to toggle completion for a date
habitSchema.methods.toggleCompletion = async function (date, notes = "") {
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);

  const existingIndex = this.completions.findIndex((completion) => {
    const completionDate = new Date(completion.date);
    completionDate.setHours(0, 0, 0, 0);
    return completionDate.getTime() === targetDate.getTime();
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (existingIndex > -1) {
    // Toggle existing
    const wasCompleted = this.completions[existingIndex].completed;
    this.completions[existingIndex].completed = !wasCompleted;

    if (!wasCompleted) {
      // Just completed
      this.stats.totalCompletions += 1;

      // Update streak
      const lastCompleted = this.streak.lastCompleted
        ? new Date(this.streak.lastCompleted)
        : null;
      if (lastCompleted) {
        lastCompleted.setHours(0, 0, 0, 0);
        const diffDays = Math.floor(
          (targetDate - lastCompleted) / (1000 * 60 * 60 * 24),
        );

        if (diffDays === 1) {
          this.streak.current += 1;
        } else if (diffDays > 1) {
          this.streak.current = 1;
        }
      } else {
        this.streak.current = 1;
      }

      this.streak.lastCompleted = targetDate;
      if (this.streak.current > this.streak.longest) {
        this.streak.longest = this.streak.current;
      }
    } else {
      // Just uncompleted
      this.stats.totalCompletions = Math.max(
        0,
        this.stats.totalCompletions - 1,
      );
      // Reset streak calculation (simplified - may need recalculation)
      this.streak.current = Math.max(0, this.streak.current - 1);
    }
  } else {
    // Add new completion
    this.completions.push({
      date: targetDate,
      completed: true,
      notes,
    });

    this.stats.totalCompletions += 1;

    // Update streak
    const lastCompleted = this.streak.lastCompleted
      ? new Date(this.streak.lastCompleted)
      : null;
    if (lastCompleted) {
      lastCompleted.setHours(0, 0, 0, 0);
      const diffDays = Math.floor(
        (targetDate - lastCompleted) / (1000 * 60 * 60 * 24),
      );

      if (diffDays === 1) {
        this.streak.current += 1;
      } else {
        this.streak.current = 1;
      }
    } else {
      this.streak.current = 1;
    }

    this.streak.lastCompleted = targetDate;
    if (this.streak.current > this.streak.longest) {
      this.streak.longest = this.streak.current;
    }
  }

  // Update completion rate
  const daysSinceStart = Math.max(
    1,
    Math.floor((today - this.stats.startDate) / (1000 * 60 * 60 * 24)),
  );
  this.stats.completionRate = Math.round(
    (this.stats.totalCompletions / daysSinceStart) * 100,
  );

  return this.save();
};

// Static method to get daily habits for a user
habitSchema.statics.getDailyHabits = async function (
  userId,
  date = new Date(),
) {
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);

  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const currentDay = dayNames[targetDate.getDay()];

  const habits = await this.find({
    user: userId,
    isActive: true,
    $or: [
      { frequency: "daily" },
      { frequency: "custom", targetDays: currentDay },
    ],
  });

  return habits.map((habit) => ({
    ...habit.toObject(),
    isCompletedToday: habit.isCompletedOnDate(targetDate),
    completedToday: habit.completions.find((c) => {
      const cDate = new Date(c.date);
      cDate.setHours(0, 0, 0, 0);
      return cDate.getTime() === targetDate.getTime();
    }),
  }));
};

// Indexes
habitSchema.index({ user: 1, category: 1 });
habitSchema.index({ user: 1, isActive: 1 });
habitSchema.index({ "completions.date": 1 });

const Habit = mongoose.model("Habit", habitSchema);

export default Habit;
