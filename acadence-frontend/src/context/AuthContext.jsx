import { createContext, useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import API_BASE_URL from "../config";

export const AuthContext = createContext();

// Streaks and the calendar follow the learner's own day, not the server's.
axios.defaults.headers.common["X-Timezone-Offset"] = new Date().getTimezoneOffset();

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readUser);
  const [token, setToken] = useState(localStorage.getItem("token") || null);

  const saveSession = ({ token: newToken, user: newUser }) => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const signup = async (name, email, password) => {
    const { data } = await axios.post(`${API_BASE_URL}/api/users/register`, { name, email, password });
    saveSession(data);
    return data;
  };

  const loginUser = async (email, password) => {
    const { data } = await axios.post(`${API_BASE_URL}/api/users/login`, { email, password });
    saveSession(data);
    return data;
  };

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setToken(null);
  }, []);

  // An expired session logs out cleanly instead of leaving half-empty pages.
  useEffect(() => {
    const id = axios.interceptors.response.use(undefined, (error) => {
      if (error.response?.status === 401 && localStorage.getItem("token")) {
        logout();
        toast.error("Your session has expired. Please log in again.", { id: "session-expired" });
      }
      return Promise.reject(error);
    });
    return () => axios.interceptors.response.eject(id);
  }, [logout]);

  const refreshUser = useCallback(async () => {
    const currentToken = localStorage.getItem("token");
    if (!currentToken) return;
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/users/profile`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      // The learner may have logged out while this was loading.
      if (localStorage.getItem("token") !== currentToken) return;
      localStorage.setItem("user", JSON.stringify(data));
      setUser(data);
      return data;
    } catch (error) {
      console.error("Error refreshing user:", error.message);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, signup, loginUser, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};
