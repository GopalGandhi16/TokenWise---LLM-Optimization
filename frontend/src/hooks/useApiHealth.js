import { useCallback, useEffect, useState } from "react";
import { checkApiHealth } from "../services/healthService.js";

export const useApiHealth = () => {
  const [state, setState] = useState({
    status: "checking", // "checking" | "online" | "offline"
    data: null,
    error: null,
    latencyMs: null,
    checkedAt: null,
  });

  const runCheck = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      status: "checking",
      error: null,
    }));

    try {
      const result = await checkApiHealth();
      setState({
        status: "online",
        data: result.data,
        error: null,
        latencyMs: result.latencyMs,
        checkedAt: new Date().toLocaleTimeString(),
      });
    } catch (err) {
      setState({
        status: "offline",
        data: null,
        error: err.message || "Failed to connect to the backend API.",
        latencyMs: null,
        checkedAt: new Date().toLocaleTimeString(),
      });
    }
  }, []);

  useEffect(() => {
    runCheck();
  }, [runCheck]);

  return {
    ...state,
    isLoading: state.status === "checking",
    recheck: runCheck,
  };
};
