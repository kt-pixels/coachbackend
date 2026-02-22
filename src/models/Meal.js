// backend/src/models/Meal.js
import mongoose from "mongoose";

const mealItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Food item name is required"],
      trim: true,
    },
    quantity: {
      type: String,
      required: [true, "Quantity is required"],
      trim: true,
    },
    calories: {
      type: Number,
      min: [0, "Calories cannot be negative"],
      default: 0,
    },
    protein: {
      type: Number, // in grams
      min: [0, "Protein cannot be negative"],
      default: 0,
    },
    carbs: {
      type: Number, // in grams
      min: [0, "Carbs cannot be negative"],
      default: 0,
    },
    fats: {
      type: Number, // in grams
      min: [0, "Fats cannot be negative"],
      default: 0,
    },
  },
  { _id: true },
);

const mealSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Meal name is required"],
      trim: true,
      maxlength: [100, "Meal name cannot exceed 100 characters"],
    },
    type: {
      type: String,
      required: [true, "Meal type is required"],
      enum: {
        values: [
          "breakfast",
          "morning_snack",
          "lunch",
          "afternoon_snack",
          "dinner",
          "evening_snack",
          "pre_workout",
          "post_workout",
        ],
        message: "{VALUE} is not a valid meal type",
      },
    },
    scheduledTime: {
      type: String, // Format: "HH:mm" (24-hour)
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Please use HH:mm format"],
      required: [true, "Scheduled time is required"],
    },
    items: [mealItemSchema],
    totalCalories: {
      type: Number,
      default: 0,
      min: [0, "Total calories cannot be negative"],
    },
    totalProtein: {
      type: Number,
      default: 0,
      min: [0, "Total protein cannot be negative"],
    },
    totalCarbs: {
      type: Number,
      default: 0,
      min: [0, "Total carbs cannot be negative"],
    },
    totalFats: {
      type: Number,
      default: 0,
      min: [0, "Total fats cannot be negative"],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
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
mealSchema.pre("save", function (next) {
  if (this.items && this.items.length > 0) {
    this.totalCalories = this.items.reduce(
      (sum, item) => sum + (item.calories || 0),
      0,
    );
    this.totalProtein = this.items.reduce(
      (sum, item) => sum + (item.protein || 0),
      0,
    );
    this.totalCarbs = this.items.reduce(
      (sum, item) => sum + (item.carbs || 0),
      0,
    );
    this.totalFats = this.items.reduce(
      (sum, item) => sum + (item.fats || 0),
      0,
    );
  }
  next();
});

// Update totals when items are modified
mealSchema.pre("findOneAndUpdate", function (next) {
  const update = this.getUpdate();
  if (update.items) {
    update.totalCalories = update.items.reduce(
      (sum, item) => sum + (item.calories || 0),
      0,
    );
    update.totalProtein = update.items.reduce(
      (sum, item) => sum + (item.protein || 0),
      0,
    );
    update.totalCarbs = update.items.reduce(
      (sum, item) => sum + (item.carbs || 0),
      0,
    );
    update.totalFats = update.items.reduce(
      (sum, item) => sum + (item.fats || 0),
      0,
    );
  }
  next();
});

// Indexes for efficient querying
mealSchema.index({ user: 1, date: -1 });
mealSchema.index({ user: 1, type: 1 });
mealSchema.index({ user: 1, isCompleted: 1 });

const Meal = mongoose.model("Meal", mealSchema);

export default Meal;
