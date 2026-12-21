import mongoose from "mongoose";
import { env } from "./env.js";

const PLACEHOLDER_URI = "your_mongodb_connection_string";

const READY_STATE_MAP = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) {
    return;
  }

  mongoose.connection.on("connected", () => {
    console.log("[MongoDB] Status: connected");
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[MongoDB] Status: disconnected");
  });

  mongoose.connection.on("error", (error) => {
    console.error(`[MongoDB] Connection error: ${error.message}`);
  });

  listenersRegistered = true;
};

export const getDatabaseStatus = () => {
  return READY_STATE_MAP[mongoose.connection.readyState] || "disconnected";
};

export const isMongoUriConfigured = () => {
  const uri = env.mongodbUri.trim();
  return Boolean(uri && uri !== PLACEHOLDER_URI);
};

export const connectDB = async () => {
  registerConnectionListeners();

  if (!isMongoUriConfigured()) {
    console.warn(
      "[MongoDB] MONGODB_URI is not configured. Running API without database connection."
    );
    return { connected: false, reason: "missing_uri" };
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return { connected: true };
  } catch (error) {
    console.error(
      `[MongoDB] Unable to connect to MongoDB Atlas: ${error.message}`
    );
    console.warn(
      "[MongoDB] API server will stay running. Check MONGODB_URI and Atlas network access."
    );
    return { connected: false, reason: "connection_failed" };
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
