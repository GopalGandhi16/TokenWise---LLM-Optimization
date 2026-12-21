/**
 * Pure presentation mapper for separating Backend API status from MongoDB Atlas status.
 *
 * IMPORTANT: Never report MongoDB as "Unavailable" or "Disconnected" solely because
 * the backend health request timed out or could not be reached. Database state is
 * only known when the backend actually responds with a health payload.
 */
export const getHealthDisplayState = ({
  status = "checking",
  data = null,
  attempt = 1,
} = {}) => {
  const isLoading = status === "checking";
  const isOnline = status === "online";
  const isTimeout = status === "timeout";
  const rawDbStatus =
    typeof data?.database === "string" ? data.database.trim().toLowerCase() : "";

  const apiBadge = isLoading
    ? attempt > 1
      ? { label: "Waking up...", variant: "amber", pulse: true }
      : { label: "Checking...", variant: "slate", pulse: true }
    : isOnline
      ? { label: "Online", variant: "emerald", pulse: false }
      : isTimeout
        ? { label: "Timed Out", variant: "amber", pulse: false }
        : { label: "Offline", variant: "rose", pulse: false };

  let dbBadge;
  if (isLoading) {
    dbBadge = { label: "Checking...", variant: "slate", pulse: true };
  } else if (!isOnline) {
    // Request never received a backend health payload (timeout / network / CORS / 5xx)
    dbBadge = { label: "Unknown", variant: "slate", pulse: false };
  } else if (rawDbStatus === "connected") {
    dbBadge = { label: "Connected", variant: "emerald", pulse: false };
  } else if (rawDbStatus === "connecting") {
    dbBadge = { label: "Connecting", variant: "amber", pulse: true };
  } else if (rawDbStatus === "disconnected") {
    dbBadge = { label: "Disconnected", variant: "amber", pulse: false };
  } else if (rawDbStatus === "disconnecting") {
    dbBadge = { label: "Disconnecting", variant: "amber", pulse: false };
  } else {
    dbBadge = { label: "Unknown", variant: "slate", pulse: false };
  }

  return {
    isLoading,
    isOnline,
    isTimeout,
    dbStatus: rawDbStatus || "unknown",
    isDbConnected: isOnline && rawDbStatus === "connected",
    apiBadge,
    dbBadge,
  };
};
