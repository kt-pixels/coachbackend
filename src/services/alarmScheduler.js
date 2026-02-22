import cron from "node-cron";
import Alarm from "../models/Alarm.js";
import { sendPushNotification } from "./notificationService.js"; // New service

/**
 * Enhanced Alarm Scheduler
 * - Checks every minute for due alarms
 * - Sends push notifications
 * - Handles snooze functionality
 * - Tracks alarm statistics
 */

let isSchedulerRunning = false;
let activeJobs = new Map(); // Track active alarm jobs

export const initializeAlarmScheduler = () => {
  if (isSchedulerRunning) {
    console.log("Alarm scheduler already running");
    return;
  }

  console.log("🕐 Starting enhanced alarm scheduler...");

  // Run every minute (at second 0 for precision)
  cron.schedule("0 * * * * *", async () => {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes(),
    ).padStart(2, "0")}`;

    console.log(`⏰ Alarm check at ${currentTime}`);

    try {
      // Get all enabled alarms due for current time
      const dueAlarms = await Alarm.getDueAlarms();

      if (dueAlarms.length === 0) {
        console.log("✅ No alarms due at this time");
        return;
      }

      console.log(`🔔 Found ${dueAlarms.length} due alarms`);

      for (const alarm of dueAlarms) {
        await processAlarm(alarm, now);
      }
    } catch (error) {
      console.error("❌ Alarm scheduler error:", error.message);
    }
  });

  // Additional job: Clean up old notifications every hour
  cron.schedule("0 0 * * * *", async () => {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 30); // Keep 30 days history

      await Alarm.updateMany(
        {},
        {
          $pull: {
            notifications: {
              scheduledTime: { $lt: cutoffDate },
              status: { $in: ["sent", "delivered", "dismissed"] },
            },
          },
        },
      );

      console.log("🧹 Cleaned up old alarm notifications");
    } catch (error) {
      console.error("Cleanup error:", error.message);
    }
  });

  isSchedulerRunning = true;
  console.log("✅ Alarm scheduler initialized successfully");
};

/**
 * Process individual alarm
 */
const processAlarm = async (alarm, triggerTime) => {
  const jobId = `${alarm._id}-${triggerTime.getTime()}`;

  // Prevent duplicate processing
  if (activeJobs.has(jobId)) {
    console.log(`⏭️ Alarm ${alarm.name} already being processed`);
    return;
  }

  activeJobs.set(jobId, true);

  try {
    console.log(`🚨 Processing alarm: ${alarm.name} (${alarm.type})`);

    // 1. Record that we're sending
    await alarm.recordNotification("pending", "push");

    // 2. Send push notification
    const notificationResult = await sendPushNotification({
      userId: alarm.user._id || alarm.user,
      title: alarm.title || getDefaultTitle(alarm.type),
      message: alarm.message || getDefaultMessage(alarm),
      data: {
        alarmId: alarm._id,
        type: alarm.type,
        relatedMeal: alarm.relatedMeal,
        relatedWorkout: alarm.relatedWorkout,
        scheduledTime: alarm.time,
      },
      sound: alarm.sound,
      vibrate: alarm.vibrate,
    });

    // 3. Update status based on result
    if (notificationResult.success) {
      await alarm.recordNotification(
        "sent",
        notificationResult.method || "push",
      );
      console.log(`✅ Alarm ${alarm.name} notification sent successfully`);
    } else {
      await alarm.recordNotification("failed", "push");
      console.error(`❌ Failed to send notification for ${alarm.name}`);
    }

    // 4. Handle recurring alarms - update next trigger
    if (alarm.isRecurring) {
      alarm.stats.nextScheduled = alarm.calculateNextTrigger();
      await alarm.save();
      console.log(
        `🔄 Next occurrence scheduled for ${alarm.stats.nextScheduled}`,
      );
    }

    // 5. Emit real-time event (if using Socket.io)
    // io.to(`user_${alarm.user}`).emit('alarm_triggered', {
    //   alarmId: alarm._id,
    //   name: alarm.name,
    //   time: alarm.time,
    //   type: alarm.type
    // });
  } catch (error) {
    console.error(`💥 Error processing alarm ${alarm._id}:`, error.message);
    await alarm.recordNotification("failed", "push");
  } finally {
    // Clean up job tracking after 5 minutes
    setTimeout(() => {
      activeJobs.delete(jobId);
    }, 300000);
  }
};

/**
 * Get default title based on alarm type
 */
const getDefaultTitle = (type) => {
  const titles = {
    meal: "🍽️ Meal Time!",
    workout: "💪 Workout Time!",
    habit: "✅ Habit Reminder",
    water: "💧 Hydration Reminder",
    supplement: "💊 Supplement Time",
    sleep: "😴 Bedtime",
    wake_up: "⏰ Good Morning!",
    custom: "🔔 Reminder",
  };
  return titles[type] || "⏰ Alarm";
};

/**
 * Get default message based on alarm
 */
const getDefaultMessage = (alarm) => {
  if (alarm.relatedMeal) {
    return `Time for your ${alarm.name}! Don't forget to log it.`;
  }
  if (alarm.relatedWorkout) {
    return `Ready to crush your ${alarm.name}? Let's go!`;
  }
  return `Your ${alarm.name} is scheduled now.`;
};

/**
 * Manual trigger for testing
 */
export const triggerAlarmManually = async (alarmId) => {
  try {
    const alarm = await Alarm.findById(alarmId).populate("user");
    if (!alarm) throw new Error("Alarm not found");

    const now = new Date();
    await processAlarm(alarm, now);

    return { success: true, message: "Alarm triggered manually" };
  } catch (error) {
    console.error("Manual trigger error:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Stop scheduler (for testing or shutdown)
 */
export const stopAlarmScheduler = () => {
  // Note: node-cron doesn't support stopping individual jobs easily
  // This is mainly for testing purposes
  isSchedulerRunning = false;
  console.log("🛑 Alarm scheduler marked for stop");
};

export default {
  initializeAlarmScheduler,
  triggerAlarmManually,
  stopAlarmScheduler,
};
