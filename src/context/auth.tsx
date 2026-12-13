import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type { IntegrationConfig } from "@/services/integrations";

export type User = { id: string; name: string; email: string; createdAt: string; isAdmin: boolean };

type AuthCtx = {
  user: User | null;
  loading: boolean;
  config: IntegrationConfig;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);
const NO_CONFIG: IntegrationConfig = { ai: false, shopify: false, shopifySignupUrl: "https://www.shopify.com/free-trial" };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<IntegrationConfig>(NO_CONFIG);

  useEffect(() => {
    Promise.allSettled([api<{ user: User | null }>("/auth/me"), api<IntegrationConfig>("/config")]).then(([me, cfg]) => {
      if (me.status === "fulfilled") setUser(me.value.user);
      if (cfg.status === "fulfilled") setConfig(cfg.value);
      setLoading(false);
    });
  }, []);

  // Re-read the server config after signing in, so a page opened while the server was down doesn't keep stale "Not connected" states.
  const refreshConfig = useCallback(() => api<IntegrationConfig>("/config").then(setConfig).catch(() => undefined), []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const { user } = await api<{ user: User }>("/auth/register", { body: { name, email, password } });
    setUser(user);
    refreshConfig();
  }, [refreshConfig]);

  const login = useCallback(async (email: string, password: string) => {
    const { user } = await api<{ user: User }>("/auth/login", { body: { email, password } });
    setUser(user);
    refreshConfig();
  }, [refreshConfig]);

  const logout = useCallback(async () => {
    await api("/auth/logout", { body: {} }).catch(() => undefined);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, config, register, login, logout }), [user, loading, config, register, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export const useConfig = () => useAuth().config;
