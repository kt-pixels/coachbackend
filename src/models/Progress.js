// backend/src/models/Progress.js
import mongoose from "mongoose";

const progressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
      index: true,
    },
    weight: {
      type: Number, // in kg
      required: [true, "Weight is required"],
      min: [20, "Weight must be at least 20kg"],
      max: [500, "Weight cannot exceed 500kg"],
    },
    bodyFat: {
      type: Number, // percentage
      min: [0, "Body fat cannot be negative"],
      max: [100, "Body fat cannot exceed 100%"],
    },
    muscleMass: {
      type: Number, // in kg
      min: [0, "Muscle mass cannot be negative"],
      max: [200, "Muscle mass cannot exceed 200kg"],
    },
    measurements: {
      chest: { type: Number, min: 0 }, // cm
      waist: { type: Number, min: 0 }, // cm
      hips: { type: Number, min: 0 }, // cm
      arms: { type: Number, min: 0 }, // cm
      thighs: { type: Number, min: 0 }, // cm
      calves: { type: Number, min: 0 }, // cm
    },
    photos: [
      {
        url: {
          type: String,
          trim: true,
        },
        angle: {
          type: String,
          enum: ["front", "back", "side", "other"],
        },
        takenAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
    },
    mood: {
      type: String,
      enum: ["terrible", "bad", "neutral", "good", "excellent"],
    },
    energyLevel: {
      type: Number,
      min: [1, "Energy level must be at least 1"],
      max: [10, "Energy level cannot exceed 10"],
    },
    sleepQuality: {
      type: Number,
      min: [1, "Sleep quality must be at least 1"],
      max: [10, "Sleep quality cannot exceed 10"],
    },
    // Calculated fields (auto-populated)
    weightChange: {
      type: Number,
      default: 0, // difference from previous entry
    },
    totalWeightChange: {
      type: Number,
      default: 0, // difference from first entry
    },
    daysSinceStart: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

// Calculate weight changes before saving
progressSchema.pre("save", async function (next) {
  try {
    // Find previous entry
    const previousEntry = await this.constructor
      .findOne({ user: this.user, date: { $lt: this.date } })
      .sort({ date: -1 });

    if (previousEntry) {
      this.weightChange = this.weight - previousEntry.weight;
    }

    // Find first entry to calculate total change
    const firstEntry = await this.constructor
      .findOne({ user: this.user })
      .sort({ date: 1 });

    if (firstEntry) {
      this.totalWeightChange = this.weight - firstEntry.weight;
      const diffTime = Math.abs(this.date - firstEntry.date);
      this.daysSinceStart = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Static method to get weekly progress
progressSchema.statics.getWeeklyProgress = async function (userId, weeks = 4) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - weeks * 7);

  return this.find({
    user: userId,
    date: { $gte: startDate, $lte: endDate },
  })
    .sort({ date: 1 })
    .select("date weight bodyFat measurements weightChange");
};

// Static method to get progress summary
progressSchema.statics.getProgressSummary = async function (userId) {
  const entries = await this.find({ user: userId }).sort({ date: 1 });

  if (entries.length === 0) {
    return null;
  }

  const firstEntry = entries[0];
  const lastEntry = entries[entries.length - 1];
  const totalChange = lastEntry.weight - firstEntry.weight;

  // Calculate weekly averages
  const weeklyData = [];
  let currentWeek = [];
  let weekNumber = 1;

  entries.forEach((entry, index) => {
    currentWeek.push(entry);

    if (currentWeek.length === 7 || index === entries.length - 1) {
      const avgWeight =
        currentWeek.reduce((sum, e) => sum + e.weight, 0) / currentWeek.length;
      weeklyData.push({
        week: weekNumber,
        averageWeight: Math.round(avgWeight * 10) / 10,
        entries: currentWeek.length,
      });
      currentWeek = [];
      weekNumber++;
    }
  });

  return {
    totalEntries: entries.length,
    startWeight: firstEntry.weight,
    currentWeight: lastEntry.weight,
    totalChange: Math.round(totalChange * 10) / 10,
    percentageChange: Math.round((totalChange / firstEntry.weight) * 1000) / 10,
    durationDays: lastEntry.daysSinceStart || 0,
    weeklyAverages: weeklyData,
    latestEntry: lastEntry,
  };
};

// Indexes for efficient querying
progressSchema.index({ user: 1, date: -1 });
progressSchema.index({ user: 1, date: 1 });

const Progress = mongoose.model("Progress", progressSchema);

export default Progress;
