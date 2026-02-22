import admin from "firebase-admin";
import webpush from "web-push";
import serviceAccount from "../config/firebaseServiceAccount.json" assert { type: "json" };

// Initialize Firebase Admin (add your service account)
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// Web Push setup for browser notifications
if (
  process.env.VAPID_EMAIL &&
  process.env.VAPID_PUBLIC_KEY &&
  process.env.VAPID_PRIVATE_KEY
) {
  webpush.setVapidDetails(
    `mailto:${process.env.VAPID_EMAIL}`,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  );
  console.log("✅ Web Push initialized");
} else {
  console.warn("⚠ Web Push disabled - missing VAPID keys");
}

/**
 * Send push notification to user
 */
export const sendPushNotification = async ({
  userId,
  title,
  message,
  data = {},
  sound = "default",
  vibrate = true,
}) => {
  try {
    // 1. Try Firebase Cloud Messaging (mobile app)
    const userTokens = await getUserFCMTokens(userId); // Get from your DB
    if (userTokens.length > 0) {
      const fcmResponse = await admin.messaging().sendMulticast({
        tokens: userTokens,
        notification: {
          title,
          body: message,
        },
        data: {
          ...data,
          click_action: "FLUTTER_NOTIFICATION_CLICK",
        },
        android: {
          priority: "high",
          notification: {
            sound: sound === "silent" ? null : sound,
            channelId: "alarm_channel",
          },
        },
        apns: {
          payload: {
            aps: {
              sound: sound === "silent" ? null : sound,
              badge: 1,
            },
          },
        },
      });

      console.log(
        `FCM sent: ${fcmResponse.successCount} success, ${fcmResponse.failureCount} failed`,
      );
    }

    // 2. Try Web Push (browser notifications)
    const webPushSubscriptions = await getUserWebPushSubscriptions(userId);
    for (const subscription of webPushSubscriptions) {
      try {
        await webpush.sendNotification(
          subscription,
          JSON.stringify({
            title,
            body: message,
            icon: "/logo.png",
            badge: "/badge.png",
            tag: `alarm-${data.alarmId}`,
            requireInteraction: true,
            data,
            vibrate: vibrate ? [200, 100, 200] : undefined,
          }),
        );
      } catch (webPushError) {
        console.error("Web push failed:", webPushError);
        // Remove invalid subscription
        await removeWebPushSubscription(userId, subscription.endpoint);
      }
    }

    // 3. Fallback: Store in-app notification
    await createInAppNotification(userId, title, message, data);

    return { success: true, method: userTokens.length > 0 ? "fcm" : "web" };
  } catch (error) {
    console.error("Push notification error:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Send notification to specific socket (real-time)
 */
export const sendSocketNotification = (io, userId, notification) => {
  io.to(`user_${userId}`).emit("notification", notification);
};

// Helper functions (implement based on your DB)
const getUserFCMTokens = async (userId) => {
  // Return array of FCM tokens from your database
  return [];
};

const getUserWebPushSubscriptions = async (userId) => {
  // Return array of web push subscriptions from your database
  return [];
};

const removeWebPushSubscription = async (userId, endpoint) => {
  // Remove invalid subscription from DB
};

const createInAppNotification = async (userId, title, message, data) => {
  // Store notification in your database for in-app display
  // Create Notification model if needed
};

export default {
  sendPushNotification,
  sendSocketNotification,
};
