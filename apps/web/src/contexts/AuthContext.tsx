"use client";

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";
import {
  authClient,
  type AuthenticatedUser,
  type SessionPrincipal,
  type UniversityMembershipItem,
  type OtpRequestResponse,
  AuthApiError,
} from "../lib/auth/client";

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated" | "error";

export interface AuthContextValue {
  user: AuthenticatedUser | null;
  principal: SessionPrincipal | null;
  memberships: UniversityMembershipItem[];
  status: AuthStatus;
  error: string | null;
  token: string | null;
  login: (input: { email: string; password: string }) => Promise<void>;
  requestOtp: (input: { email: string }) => Promise<OtpRequestResponse>;
  verifyOtp: (input: { email: string; code: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SESSION_TOKEN_KEY = "eventflow_session_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [principal, setPrincipal] = useState<SessionPrincipal | null>(null);
  const [memberships, setMemberships] = useState<UniversityMembershipItem[]>([]);
  const [status, setStatus] = useState<AuthStatus>("initializing");
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      try {
        return localStorage.getItem(SESSION_TOKEN_KEY);
      } catch {
        return null;
      }
    }
    return null;
  });

  const refreshPromiseRef = useRef<Promise<void> | null>(null);

  const refreshSession = useCallback(async (): Promise<void> => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const task = (async () => {
      try {
        const storedToken =
          token ||
          (typeof window !== "undefined" ? localStorage.getItem(SESSION_TOKEN_KEY) : null);
        const me = await authClient.getMe(storedToken || undefined);
        setUser(me.user);
        setPrincipal(me.principal);
        setMemberships(me.memberships || []);
        setStatus("authenticated");
        setError(null);
      } catch (err: any) {
        if (err instanceof AuthApiError && (err.status === 401 || err.status === 403)) {
          setUser(null);
          setPrincipal(null);
          setMemberships([]);
          setToken(null);
          if (typeof window !== "undefined") {
            try {
              localStorage.removeItem(SESSION_TOKEN_KEY);
              sessionStorage.removeItem(SESSION_TOKEN_KEY);
            } catch {}
          }
          setStatus("unauthenticated");
        } else {
          // If the server is unreachable or offline, do not claim user is permanently unauthenticated
          setStatus((prev) => (prev === "initializing" ? "unauthenticated" : prev));
          setError(err.message || "Failed to reach identity service");
        }
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = task;
    return task;
  }, [token]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (input: { email: string; password: string }): Promise<void> => {
    setError(null);
    try {
      const res = await authClient.login(input);
      setToken(res.token);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(SESSION_TOKEN_KEY, res.token);
        } catch {}
      }
      setUser(res.user);
      setPrincipal(res.principal);
      setStatus("authenticated");

      // Fetch full memberships list via me
      try {
        const me = await authClient.getMe(res.token);
        setMemberships(me.memberships || []);
      } catch {
        // Fallback to basic state from login response
      }
    } catch (err: any) {
      const message = err.message || "Invalid credentials or account inactive";
      setError(message);
      throw err;
    }
  };

  const requestOtp = async (input: { email: string }): Promise<OtpRequestResponse> => {
    setError(null);
    try {
      return await authClient.requestOtp(input);
    } catch (err: any) {
      const message = err.message || "Failed to generate verification OTP";
      setError(message);
      throw err;
    }
  };

  const verifyOtp = async (input: { email: string; code: string }): Promise<void> => {
    setError(null);
    try {
      const res = await authClient.verifyOtp(input);
      setToken(res.token);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(SESSION_TOKEN_KEY, res.token);
        } catch {}
      }
      setUser(res.user);
      setPrincipal(res.principal);
      setStatus("authenticated");

      try {
        const me = await authClient.getMe(res.token);
        setMemberships(me.memberships || []);
      } catch {
        // Fallback
      }
    } catch (err: any) {
      const message = err.message || "Invalid or expired verification code";
      setError(message);
      throw err;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await authClient.logout(token || undefined);
    } catch {
      // Clean up client state regardless of server reachability
    } finally {
      setUser(null);
      setPrincipal(null);
      setMemberships([]);
      setToken(null);
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem(SESSION_TOKEN_KEY);
          sessionStorage.removeItem(SESSION_TOKEN_KEY);
        } catch {}
      }
      setStatus("unauthenticated");
      setError(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        principal,
        memberships,
        status,
        error,
        token,
        login,
        requestOtp,
        verifyOtp,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function useOptionalAuth(): AuthContextValue | null {
  const context = useContext(AuthContext);
  return context ?? null;
}

