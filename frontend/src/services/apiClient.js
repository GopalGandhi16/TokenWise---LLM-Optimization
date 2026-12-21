import axios from "axios";
import { API_BASE_URL } from "../utils/constants.js";

if (
  import.meta.env?.PROD &&
  !import.meta.env?.VITE_API_URL?.trim()
) {
  console.warn(
    "[TokenWise] VITE_API_URL is not set in this production build. Falling back to localhost API URL."
  );
}

export const DEFAULT_API_TIMEOUT_MS = 30_000;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_API_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isTimeout =
      error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
    const isNetworkError =
      !error.response && !isTimeout && error.message === "Network Error";

    const message =
      error.response?.data?.message ||
      (isTimeout
        ? "Request timed out while contacting the TokenWise API."
        : isNetworkError
          ? "Unable to reach the TokenWise API. Ensure the backend server is running and CORS allows this origin."
          : error.message || "An unexpected API error occurred.");

    const wrappedError = new Error(message);
    wrappedError.response = error.response;
    wrappedError.code = error.response?.data?.code || error.code;
    wrappedError.isTimeout = isTimeout;
    wrappedError.isNetworkError = isNetworkError;
    return Promise.reject(wrappedError);
  }
);

export default apiClient;
