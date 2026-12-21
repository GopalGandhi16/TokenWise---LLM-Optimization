import 'dotenv/config';
import app from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, () => {
  console.log(
    `[Server] TokenWise API running on http://localhost:${env.port} (${env.nodeEnv})`
  );
  console.log(`[Server] Allowed frontend origin(s): ${env.allowedOrigins.join(", ")}`);
});

// Connect to MongoDB asynchronously so API availability does not depend on DB startup
connectDB();

const shutdown = async (signal) => {
  console.log(`[Server] Received ${signal}. Closing server gracefully...`);
  server.close(async () => {
    try {
      await disconnectDB();
    } catch (error) {
      console.error(`[MongoDB] Error during disconnect: ${error.message}`);
    }
    console.log("[Server] Shutdown complete.");
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  console.error("[Server] Unhandled promise rejection:", reason);
});
