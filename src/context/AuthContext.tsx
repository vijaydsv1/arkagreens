import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as api from "@/lib/api";

interface AuthContextValue {
  user: api.AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<api.AuthUser>;
  signup: (name: string, email: string, password: string) => Promise<api.AuthUser>;
  logout: () => Promise<void>;
  updateProfile: (name: string) => Promise<api.AuthUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .fetchMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const loggedInUser = await api.login({ email, password });
    setUser(loggedInUser);
    return loggedInUser;
  }

  async function signup(name: string, email: string, password: string) {
    const newUser = await api.signup({ name, email, password });
    setUser(newUser);
    return newUser;
  }

  async function logout() {
    await api.logout();
    setUser(null);
  }

  async function updateProfile(name: string) {
    const updatedUser = await api.updateMyProfile({ name });
    setUser(updatedUser);
    return updatedUser;
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
