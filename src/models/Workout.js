// backend/src/models/Workout.js
import mongoose from "mongoose";

const exerciseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Exercise name is required"],
      trim: true,
    },
    sets: {
      type: Number,
      required: [true, "Number of sets is required"],
      min: [1, "Sets must be at least 1"],
      max: [50, "Sets cannot exceed 50"],
    },
    reps: {
      type: Number,
      min: [1, "Reps must be at least 1"],
      max: [100, "Reps cannot exceed 100"],
    },
    duration: {
      type: Number, // in minutes
      min: [1, "Duration must be at least 1 minute"],
      max: [300, "Duration cannot exceed 300 minutes"],
    },
    weight: {
      type: Number, // in kg
      min: [0, "Weight cannot be negative"],
      max: [500, "Weight cannot exceed 500kg"],
    },
    restTime: {
      type: Number, // in seconds
      min: [0, "Rest time cannot be negative"],
      max: [600, "Rest time cannot exceed 600 seconds"],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [200, "Notes cannot exceed 200 characters"],
    },
  },
  { _id: true },
);

const workoutSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Workout name is required"],
      trim: true,
      maxlength: [100, "Workout name cannot exceed 100 characters"],
    },
    type: {
      type: String,
      required: [true, "Workout type is required"],
      enum: {
        values: [
          "strength",
          "cardio",
          "hiit",
          "yoga",
          "stretching",
          "sports",
          "other",
        ],
        message: "{VALUE} is not a valid workout type",
      },
    },
    scheduledDate: {
      type: Date,
      required: [true, "Scheduled date is required"],
      default: Date.now,
    },
    scheduledTime: {
      type: String, // Format: "HH:mm" (24-hour)
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Please use HH:mm format"],
    },
    duration: {
      type: Number, // total duration in minutes
      min: [1, "Duration must be at least 1 minute"],
      max: [300, "Duration cannot exceed 300 minutes"],
    },
    intensity: {
      type: String,
      enum: ["low", "moderate", "high", "very_high"],
      default: "moderate",
    },
    exercises: [exerciseSchema],
    totalExercises: {
      type: Number,
      default: 0,
    },
    estimatedCaloriesBurned: {
      type: Number,
      min: [0, "Calories cannot be negative"],
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
    completionDetails: {
      actualDuration: Number,
      actualExercises: Number,
      rating: {
        type: Number,
        min: [1, "Rating must be at least 1"],
        max: [5, "Rating cannot exceed 5"],
      },
      feedback: {
        type: String,
        trim: true,
        maxlength: [500, "Feedback cannot exceed 500 characters"],
      },
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringDays: [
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
  },
  {
    timestamps: true,
  },
);

// Calculate totals before saving
workoutSchema.pre("save", function (next) {
  if (this.exercises && this.exercises.length > 0) {
    this.totalExercises = this.exercises.length;

    // Calculate estimated calories (rough estimate based on intensity and duration)
    const intensityMultiplier = {
      low: 5,
      moderate: 8,
      high: 12,
      very_high: 15,
    };

    if (this.duration && this.intensity) {
      this.estimatedCaloriesBurned =
        this.duration * (intensityMultiplier[this.intensity] || 8);
    }
  }
  next();
});

// Indexes for efficient querying
workoutSchema.index({ user: 1, scheduledDate: -1 });
workoutSchema.index({ user: 1, type: 1 });
workoutSchema.index({ user: 1, isCompleted: 1 });
workoutSchema.index({ user: 1, scheduledDate: 1, isCompleted: 1 });

const Workout = mongoose.model("Workout", workoutSchema);

export default Workout;
