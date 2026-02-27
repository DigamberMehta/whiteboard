import axios from "axios";

const API_BASE = `${import.meta.env.VITE_BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("wb_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  googleAuth: (credential) => api.post("/auth/google", { credential }),
  getMe: () => api.get("/auth/me"),
};

// ─── Rooms ───────────────────────────────────────────────────────────────────
export const roomAPI = {
  create: (data) => api.post("/rooms", data),
  getMyRooms: () => api.get("/rooms"),
  getRoom: (roomId) => api.get(`/rooms/${roomId}`),
  joinRoom: (roomId) => api.post(`/rooms/${roomId}/join`),
  inviteUser: (data) =>
    api.post(`/rooms/${data.roomId}/invite`, { email: data.email }),
};

// ─── Google Drive ────────────────────────────────────────────────────────────
export const gdriveAPI = {
  getStatus: () => api.get("/gdrive/status"),
  getAuthUrl: (roomId) => api.get("/gdrive/auth-url", { params: { roomId } }),
  disconnect: () => api.delete("/gdrive/disconnect"),
  save: (data) => api.post("/gdrive/save", data),
};

export default api;
