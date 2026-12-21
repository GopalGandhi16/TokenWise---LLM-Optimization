import { useCallback, useEffect, useRef, useState } from "react";
import { checkApiHealth, isTimeoutError } from "../services/healthService.js";

export const useApiHealth = () => {
  const [state, setState] = useState({
    status: "checking", // "checking" | "online" | "timeout" | "offline"
    data: null,
    error: null,
    errorType: null, // null | "timeout" | "network" | "http"
    attempt: 1,
    latencyMs: null,
    checkedAt: null,
  });

  const activeRequestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const runCheck = useCallback(async () => {
    const requestId = activeRequestIdRef.current + 1;
    activeRequestIdRef.current = requestId;

    setState((prev) => ({
      ...prev,
      status: "checking",
      error: null,
      errorType: null,
      attempt: 1,
    }));

    try {
      const result = await checkApiHealth({
        onRetry: ({ attempt }) => {
          if (!mountedRef.current || activeRequestIdRef.current !== requestId) {
            return;
          }
          setState((prev) => ({
            ...prev,
            status: "checking",
            attempt,
          }));
        },
      });

      if (!mountedRef.current || activeRequestIdRef.current !== requestId) {
        return;
      }

      setState({
        status: "online",
        data: result.data,
        error: null,
        errorType: null,
        attempt: result.attempts ?? 1,
        latencyMs: result.latencyMs,
        checkedAt: new Date().toLocaleTimeString(),
      });
    } catch (err) {
      if (!mountedRef.current || activeRequestIdRef.current !== requestId) {
        return;
      }

      const timedOut = isTimeoutError(err);

      setState({
        status: timedOut ? "timeout" : "offline",
        data: null,
        error: err.message || "Failed to connect to the backend API.",
        errorType: timedOut ? "timeout" : err.response ? "http" : "network",
        attempt: 1,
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
