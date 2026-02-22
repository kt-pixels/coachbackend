// backend/src/routes/weightLogRoutes.js
import express from "express";
import {
  createWeightLog,
  getWeightLogs,
  getLatestWeight,
  updateWeightLog,
  deleteWeightLog,
} from "../controllers/weightLogController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", createWeightLog);
router.get("/", getWeightLogs);
router.get("/latest", getLatestWeight);
router.put("/:id", updateWeightLog);
router.delete("/:id", deleteWeightLog);

export default router;
