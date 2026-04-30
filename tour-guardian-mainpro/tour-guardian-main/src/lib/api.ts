const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export async function apiRequest<T = any>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export const authApi = {
  sendOtp: (email: string) =>
    apiRequest("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  verifyOtp: (email: string, otp: string, ecEmail: string) =>
    apiRequest("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp, ecEmail }),
    }),
};

export const alertsApi = {
  triggerSos: (data: {
    userEmail: string;
    ecEmail: string;
    location: { lat: number; lng: number };
    batteryScore: number;
    alertType?: string;
    alertData?: any;
  }) =>
    apiRequest("/alerts/sos", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateLocation: (data: {
    userEmail: string;
    location: { lat: number; lng: number };
    batteryScore: number;
  }) =>
    apiRequest("/alerts/location", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateLocationBulk: (data: {
    userEmail: string;
    locations: { location: { lat: number; lng: number }; timestamp: string }[];
    batteryScore: number;
  }) =>
    apiRequest("/alerts/location/bulk", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getLiveSos: (guardianCode: string) =>
    apiRequest(`/alerts/live-sos/${guardianCode}`, {
      method: "GET",
    }),

  getWebSocketUrl: (guardianCode: string) => {
    // Convert http:// to ws:// and https:// to wss://
    const wsBase = API_BASE.replace(/^http/, 'ws');
    return `${wsBase}/alerts/ws/live-sos/${guardianCode}`;
  }
};
