"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";

type Me = {
  id: string; name: string; email: string; role_slug: string; role_name: string;
  permissions: string[]; status: string;
};

type AuthCtx = {
  user: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Me>;
  logout: () => void;
  has: (perm: string) => boolean;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = window.localStorage.getItem("sw_access_token");
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then(setUser)
      .catch(() => {
        window.localStorage.removeItem("sw_access_token");
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const { access_token, refresh_token } = await authApi.login(email, password);
    window.localStorage.setItem("sw_access_token", access_token);
    window.localStorage.setItem("sw_refresh_token", refresh_token);
    const me = await authApi.me();
    setUser(me);
    return me;
  };

  const logout = () => {
    window.localStorage.removeItem("sw_access_token");
    window.localStorage.removeItem("sw_refresh_token");
    setUser(null);
  };

  const has = (perm: string) => !!user && (user.permissions.includes("admin:*") || user.permissions.includes(perm));

  return <Ctx.Provider value={{ user, loading, login, logout, has }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** Redirects to `to` if not logged in, or logged in but missing `perm`. */
export function useRequireAuth(perm?: string, to = "/login") {
  const { user, loading, has } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(to);
      return;
    }
    if (perm && !has(perm)) {
      router.replace("/dashboard/crm");
    }
  }, [loading, user, perm]);

  return { user, loading };
}
