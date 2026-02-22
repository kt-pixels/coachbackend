// backend/src/models/WeightLog.js
import mongoose from "mongoose";

const weightLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    weight: {
      type: Number,
      required: [true, "Weight is required"],
      min: [20, "Weight must be at least 20kg"],
      max: [500, "Weight cannot exceed 500kg"],
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [200, "Notes cannot exceed 200 characters"],
    },
    measuredAt: {
      type: String, // "morning", "afternoon", "evening"
      enum: ["morning", "afternoon", "evening"],
      default: "morning",
    },
  },
  {
    timestamps: true,
  },
);

// Index for efficient date-based queries
weightLogSchema.index({ user: 1, date: -1 });

// Ensure only one weight entry per day per user (optional - remove if multiple entries per day allowed)
weightLogSchema.index({ user: 1, date: 1 }, { unique: false });

const WeightLog = mongoose.model("WeightLog", weightLogSchema);

export default WeightLog;
