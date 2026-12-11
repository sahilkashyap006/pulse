
import { createContext, useContext, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("pulse_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(
    () => localStorage.getItem("pulse_token")
  );

  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const accessToken = response.data.accessToken;

    if (!accessToken) {
      throw new Error("Access token missing from server response");
    }

    const userData = response.data.user || { email };

    localStorage.setItem("pulse_token", accessToken);
    localStorage.setItem("pulse_user", JSON.stringify(userData));

    setToken(accessToken);
    setUser(userData);
  };

  const register = async (email, password) => {
    await api.post("/auth/register", {
      email,
      password,
    });

    return login(email, password);
  };

  const logout = () => {
    localStorage.removeItem("pulse_token");
    localStorage.removeItem("pulse_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, token, login, register, logout, isAuthenticated: !!token }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
