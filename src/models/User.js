// backend/src/models/User.js
import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema(
  {
    profileImage: {
      type: String,
      default: null,
    },
    name: {
      type: String,
      required: [true, "Please provide a name"],
      trim: true,
      maxlength: [50, "Name cannot be more than 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Please provide an email"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email",
      ],
    },
    password: {
      type: String,
      required: [true, "Please provide a password"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    age: {
      type: Number,
      min: [13, "Age must be at least 13"],
      max: [120, "Age cannot exceed 120"],
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", ""],
    },
    height: {
      type: Number, // in cm
      min: [50, "Height must be at least 50cm"],
      max: [300, "Height cannot exceed 300cm"],
    },
    currentWeight: {
      type: Number, // in kg
      min: [20, "Weight must be at least 20kg"],
      max: [500, "Weight cannot exceed 500kg"],
    },
    targetWeight: {
      type: Number, // in kg
      min: [20, "Target weight must be at least 20kg"],
      max: [500, "Target weight cannot exceed 500kg"],
    },
    activityLevel: {
      type: String,
      enum: ["sedentary", "light", "moderate", "active", "very_active", ""],
    },
    dietaryPreference: {
      type: String,
      enum: ["vegetarian", "vegan", "non-vegetarian", "eggetarian", ""],
    },
    healthConditions: [
      {
        type: String,
        trim: true,
      },
    ],
    allergies: [
      {
        type: String,
        trim: true,
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    dailyCalorieTarget: {
      type: Number,
      default: 3000,
      min: [1000, "Daily calories must be at least 1000"],
      max: [10000, "Daily calories cannot exceed 10000"],
    },

    dailyWaterTarget: {
      type: Number,
      default: 8, // glasses
      min: [1, "Water target must be at least 1 glass"],
      max: [20, "Water target cannot exceed 20 glasses"],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Virtual for weight to gain
userSchema.virtual("weightToGain").get(function () {
  if (this.currentWeight && this.targetWeight) {
    return this.targetWeight - this.currentWeight;
  }
  return null;
});

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });

// Hash password before saving
userSchema.pre("save", async function (next) {
  // Only hash if password is modified
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update last login
userSchema.methods.updateLastLogin = async function () {
  this.lastLogin = new Date();
  return this.save({ validateBeforeSave: false });
};

const User = mongoose.model("User", userSchema);

export default User;
