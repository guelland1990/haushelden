import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import { clearToken, getToken, saveToken } from "./token";

export type Me = {
  id: number;
  name: string;
  role: "PARENT" | "CHILD";
  household: { id: number; name: string; inviteCode: string };
};

type Status = "loading" | "loggedOut" | "loggedIn";

type AuthContextValue = {
  status: Status;
  me: Me | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [me, setMe] = useState<Me | null>(null);

  async function loadMe() {
    try {
      setMe(await api<Me>("/auth/me"));
      setStatus("loggedIn");
    } catch {
      await clearToken();
      setMe(null);
      setStatus("loggedOut");
    }
  }

  useEffect(() => {
    (async () => {
      if (await getToken()) await loadMe();
      else setStatus("loggedOut");
    })();
  }, []);

  async function login(email: string, password: string) {
    const res = await api<{ token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    await saveToken(res.token);
    await loadMe();
  }

  async function logout() {
    await clearToken();
    setMe(null);
    setStatus("loggedOut");
  }

  return (
    <AuthContext.Provider value={{ status, me, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth muss innerhalb von AuthProvider verwendet werden");
  return ctx;
}