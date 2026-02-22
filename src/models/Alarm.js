// backend/src/models/Alarm.js
import mongoose from "mongoose";

const alarmSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Alarm name is required"],
      trim: true,
      maxlength: [100, "Alarm name cannot exceed 100 characters"],
    },
    type: {
      type: String,
      required: [true, "Alarm type is required"],
      enum: {
        values: [
          "meal",
          "workout",
          "habit",
          "water",
          "supplement",
          "sleep",
          "wake_up",
          "custom",
        ],
        message: "{VALUE} is not a valid alarm type",
      },
    },
    // Time settings
    time: {
      type: String, // Format: "HH:mm" (24-hour)
      required: [true, "Alarm time is required"],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Please use HH:mm format"],
    },
    days: [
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
        required: [true, "At least one day must be selected"],
      },
    ],
    timezone: {
      type: String,
      default: "UTC",
    },
    // Status
    isEnabled: {
      type: Boolean,
      default: true,
    },
    isSnoozed: {
      type: Boolean,
      default: false,
    },
    snoozeDuration: {
      type: Number, // in minutes
      default: 5,
      min: [1, "Snooze duration must be at least 1 minute"],
      max: [60, "Snooze duration cannot exceed 60 minutes"],
    },
    // Sound and notification settings
    sound: {
      type: String,
      default: "default",
      enum: ["default", "gentle", "energetic", "silent", "vibrate"],
    },
    volume: {
      type: Number,
      default: 80,
      min: [0, "Volume must be at least 0"],
      max: [100, "Volume cannot exceed 100"],
    },
    vibrate: {
      type: Boolean,
      default: true,
    },
    // Notification content
    title: {
      type: String,
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, "Message cannot exceed 500 characters"],
    },
    // Related entities (optional links)
    relatedMeal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meal",
    },
    relatedWorkout: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workout",
    },
    relatedHabit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Habit",
    },
    // Notification history
    notifications: [
      {
        scheduledTime: {
          type: Date,
          required: true,
        },
        sentAt: {
          type: Date,
        },
        status: {
          type: String,
          enum: [
            "pending",
            "sent",
            "delivered",
            "failed",
            "dismissed",
            "snoozed",
          ],
          default: "pending",
        },
        deliveryMethod: {
          type: String,
          enum: ["push", "email", "sms", "in_app"],
          default: "in_app",
        },
        errorMessage: {
          type: String,
        },
      },
    ],
    // Statistics
    stats: {
      totalTriggers: {
        type: Number,
        default: 0,
      },
      lastTriggered: {
        type: Date,
      },
      nextScheduled: {
        type: Date,
      },
    },
  },
  {
    timestamps: true,
  },
);

// Method to calculate next trigger time
alarmSchema.methods.calculateNextTrigger = function () {
  if (!this.isEnabled || this.days.length === 0) return null;

  const now = new Date();
  const [hours, minutes] = this.time.split(":").map(Number);

  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const currentDayIndex = now.getDay();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // Find next available day
  let daysToAdd = 0;
  let found = false;

  // Check today first if time hasn't passed
  if (this.days.includes(dayNames[currentDayIndex])) {
    if (
      hours > currentHour ||
      (hours === currentHour && minutes > currentMinute)
    ) {
      found = true;
    }
  }

  // Look for next available day
  if (!found) {
    for (let i = 1; i <= 7; i++) {
      const checkDayIndex = (currentDayIndex + i) % 7;
      if (this.days.includes(dayNames[checkDayIndex])) {
        daysToAdd = i;
        found = true;
        break;
      }
    }
  }

  if (!found) return null;

  const nextDate = new Date(now);
  nextDate.setDate(now.getDate() + daysToAdd);
  nextDate.setHours(hours, minutes, 0, 0);

  return nextDate;
};

// Method to check if alarm should trigger now
alarmSchema.methods.shouldTrigger = function () {
  if (!this.isEnabled) return false;

  const now = new Date();
  const [alarmHours, alarmMinutes] = this.time.split(":").map(Number);

  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const currentDay = dayNames[now.getDay()];

  // Check if today is in days array
  if (!this.days.includes(currentDay)) return false;

  // Check if current time matches alarm time (within 1 minute window)
  const currentHours = now.getHours();
  const currentMinutes = now.getMinutes();

  return currentHours === alarmHours && currentMinutes === alarmMinutes;
};

// Method to record notification
alarmSchema.methods.recordNotification = async function (
  status = "pending",
  deliveryMethod = "in_app",
) {
  const now = new Date();

  this.notifications.push({
    scheduledTime: this.stats.nextScheduled || now,
    sentAt: status === "sent" ? now : undefined,
    status,
    deliveryMethod,
  });

  if (status === "sent" || status === "delivered") {
    this.stats.totalTriggers += 1;
    this.stats.lastTriggered = now;
  }

  // Update next scheduled
  this.stats.nextScheduled = this.calculateNextTrigger();

  return this.save();
};

// Static method to get all active alarms for current time
alarmSchema.statics.getDueAlarms = async function () {
  const now = new Date();
  const [currentHours, currentMinutes] = [now.getHours(), now.getMinutes()];
  const currentTime = `${String(currentHours).padStart(2, "0")}:${String(currentMinutes).padStart(2, "0")}`;

  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const currentDay = dayNames[now.getDay()];

  return this.find({
    isEnabled: true,
    time: currentTime,
    days: currentDay,
  }).populate("user", "name email");
};

// Static method to get user's alarms with next trigger info
alarmSchema.statics.getUserAlarmsWithNextTrigger = async function (userId) {
  const alarms = await this.find({ user: userId }).sort({ time: 1 });

  return alarms.map((alarm) => ({
    ...alarm.toObject(),
    nextTrigger: alarm.calculateNextTrigger(),
    isDue: alarm.shouldTrigger(),
  }));
};

// Indexes for efficient querying
alarmSchema.index({ user: 1, isEnabled: 1 });
alarmSchema.index({ time: 1, days: 1, isEnabled: 1 });
alarmSchema.index({ user: 1, type: 1 });

const Alarm = mongoose.model("Alarm", alarmSchema);

export default Alarm;
