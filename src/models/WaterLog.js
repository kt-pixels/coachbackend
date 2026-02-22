// backend/src/models/WaterLog.js (Optional - for water tracking)
import mongoose from "mongoose";

const waterLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    amount: {
      type: Number, // in ml
      required: true,
      min: [0, "Amount cannot be negative"],
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

waterLogSchema.index({ user: 1, date: -1 });

const WaterLog = mongoose.model("WaterLog", waterLogSchema);

export default WaterLog;
