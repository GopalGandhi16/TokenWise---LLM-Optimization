import { getDatabaseStatus, isMongoUriConfigured } from "../config/db.js";
import { env } from "../config/env.js";

export const getHealth = (req, res) => {
  const databaseStatus = getDatabaseStatus();
  const isConnected = databaseStatus === "connected";

  const payload = {
    success: true,
    message: "TokenWise API is running",
    database: databaseStatus,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  };

  if (!isConnected) {
    payload.databaseNote = isMongoUriConfigured()
      ? "MongoDB is currently unreachable or disconnected. API remains operational."
      : "MONGODB_URI is not configured yet. API remains operational without database.";
  }

  return res.status(200).json(payload);
};
