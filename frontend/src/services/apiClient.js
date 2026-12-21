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

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      (error.code === "ECONNABORTED"
        ? "Request timed out while contacting the TokenWise API."
        : error.message === "Network Error"
          ? "Unable to reach the TokenWise API. Ensure the backend server is running."
          : error.message || "An unexpected API error occurred.");

    const wrappedError = new Error(message);
    wrappedError.response = error.response;
    wrappedError.code = error.response?.data?.code || error.code;
    return Promise.reject(wrappedError);
  }
);

export default apiClient;
