/**
 * Centralized API Client for Kaevrix
 * Handles base URL discovery, authorization token injection, error handling, and JSON parsing.
 */

import { storageService } from "./storageService";

export const getBackendUrl = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname)) {
      return `http://${hostname === "localhost" ? "127.0.0.1" : hostname}:5000`;
    }
  }
  return "";
};

export const BACKEND_URL = getBackendUrl();

/**
 * Enhanced fetch wrapper with automatic auth token and error handling
 */
async function request(endpoint, options = {}) {
  const baseUrl = getBackendUrl();
  const url = endpoint.startsWith("http") ? endpoint : `${baseUrl}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const token = storageService.getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === "object" && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);

  // Parse JSON response if available
  let data;
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const error = new Error(
      (data && typeof data === "object" && (data.message || data.error)) ||
      `HTTP Error ${response.status}: ${response.statusText}`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const apiClient = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: "GET" }),
  post: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "POST", body }),
  put: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PUT", body }),
  patch: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PATCH", body }),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: "DELETE" }),
  getBackendUrl,
};

export default apiClient;
