import { useCallback, useEffect, useRef, useState } from "react";
import { STORAGE_KEYS } from "../utils/constants.js";

const createWorkloadId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `wl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
};

const isValidWorkloadRecord = (item) => {
  if (!item || typeof item !== "object") return false;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.provider === "string" &&
    typeof item.model === "string" &&
    typeof item.monthlyRequests === "number" &&
    Number.isFinite(item.monthlyRequests) &&
    item.monthlyRequests > 0 &&
    typeof item.avgInputTokens === "number" &&
    Number.isFinite(item.avgInputTokens) &&
    item.avgInputTokens >= 0 &&
    typeof item.avgOutputTokens === "number" &&
    Number.isFinite(item.avgOutputTokens) &&
    item.avgOutputTokens >= 0 &&
    typeof item.taskType === "string" &&
    typeof item.qualityRequirement === "string" &&
    typeof item.cacheablePromptPercentage === "number" &&
    item.cacheablePromptPercentage >= 0 &&
    item.cacheablePromptPercentage <= 100 &&
    typeof item.batchEligiblePercentage === "number" &&
    item.batchEligiblePercentage >= 0 &&
    item.batchEligiblePercentage <= 100
  );
};

const readStoredWorkloads = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.WORKLOADS);
    if (!raw) {
      return { items: [], warning: null };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        items: [],
        warning:
          "Saved workload data had an unexpected format and was safely reset.",
      };
    }

    const validItems = parsed.filter(isValidWorkloadRecord);
    if (validItems.length !== parsed.length) {
      return {
        items: validItems,
        warning:
          "Some invalid saved workload entries were skipped when loading from local storage.",
      };
    }

    return { items: validItems, warning: null };
  } catch {
    return {
      items: [],
      warning:
        "Saved workload data in local storage was corrupted and could not be parsed. Starting fresh.",
    };
  }
};

export const useWorkloads = () => {
  const initialRef = useRef(null);
  if (initialRef.current === null) {
    initialRef.current = readStoredWorkloads();
  }

  const [workloads, setWorkloads] = useState(initialRef.current.items);
  const [storageWarning, setStorageWarning] = useState(
    initialRef.current.warning
  );
  const hasMountedRef = useRef(false);

  // Persist to localStorage only when workloads change after initial mount
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      // Only rewrite storage if we had to recover from corrupted/partial data
      if (initialRef.current.warning) {
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.WORKLOADS,
            JSON.stringify(workloads)
          );
        } catch {
          setStorageWarning(
            "Unable to save workloads to browser local storage (storage may be disabled or full)."
          );
        }
      }
      return;
    }

    try {
      window.localStorage.setItem(
        STORAGE_KEYS.WORKLOADS,
        JSON.stringify(workloads)
      );
    } catch {
      setStorageWarning(
        "Unable to save workloads to browser local storage (storage may be disabled or full)."
      );
    }
  }, [workloads]);

  const addWorkload = useCallback((data) => {
    const timestamp = new Date().toISOString();
    const newWorkload = {
      id: createWorkloadId(),
      name: data.name.trim(),
      provider: data.provider,
      model: data.model,
      monthlyRequests: Number(data.monthlyRequests),
      avgInputTokens: Number(data.avgInputTokens),
      avgOutputTokens: Number(data.avgOutputTokens),
      taskType: data.taskType,
      qualityRequirement: data.qualityRequirement,
      cacheablePromptPercentage: Number(data.cacheablePromptPercentage),
      batchEligiblePercentage: Number(data.batchEligiblePercentage),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    setWorkloads((prev) => [newWorkload, ...prev]);
    return newWorkload;
  }, []);

  const updateWorkload = useCallback((id, data) => {
    const timestamp = new Date().toISOString();
    setWorkloads((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              name: data.name.trim(),
              provider: data.provider,
              model: data.model,
              monthlyRequests: Number(data.monthlyRequests),
              avgInputTokens: Number(data.avgInputTokens),
              avgOutputTokens: Number(data.avgOutputTokens),
              taskType: data.taskType,
              qualityRequirement: data.qualityRequirement,
              cacheablePromptPercentage: Number(data.cacheablePromptPercentage),
              batchEligiblePercentage: Number(data.batchEligiblePercentage),
              updatedAt: timestamp,
            }
          : item
      )
    );
  }, []);

  const deleteWorkload = useCallback((id) => {
    setWorkloads((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAllWorkloads = useCallback(() => {
    setWorkloads([]);
    setStorageWarning(null);
    try {
      window.localStorage.removeItem(STORAGE_KEYS.WORKLOADS);
    } catch {
      // Ignore removal error if storage is blocked
    }
  }, []);

  const dismissStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  return {
    workloads,
    count: workloads.length,
    storageWarning,
    dismissStorageWarning,
    addWorkload,
    updateWorkload,
    deleteWorkload,
    clearAllWorkloads,
  };
};
