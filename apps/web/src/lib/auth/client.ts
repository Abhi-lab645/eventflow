/**
 * EventFlow Authentication API Client
 * Wires strictly to backend endpoints mounted at /api/auth
 */

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  accountStatus: string;
  isSuperadmin: boolean;
}

export interface SessionPrincipal {
  userId: string;
  activeUniversityId: string;
  activeCampusId?: string | null;
  activeDepartmentId?: string | null;
  activeMembershipId: string;
  isSuperadmin: boolean;
  roles: string[];
  permissions: string[];
}

export interface UniversityMembershipItem {
  id: string;
  universityId: string;
  userId: string;
  campusId?: string | null;
  departmentId?: string | null;
  membershipNumber?: string | null;
  membershipStatus: string;
  university: {
    id: string;
    name: string;
    slug: string;
  };
  campus?: {
    id: string;
    name: string;
  } | null;
  department?: {
    id: string;
    name: string;
    code: string;
  } | null;
  roles: {
    role: {
      id: string;
      code: string;
      name: string;
    };
  }[];
}

export interface AuthSuccessResponse {
  status: "ok";
  token: string;
  bearerHeader: string;
  user: AuthenticatedUser;
  principal: SessionPrincipal;
}

export interface MeResponse {
  status: "ok";
  user: AuthenticatedUser;
  principal: SessionPrincipal;
  memberships: UniversityMembershipItem[];
}

export interface OtpRequestResponse {
  status: "ok";
  message: string;
  expiresAt: string;
  code?: string; // Present in non-production environments for testing
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    correlationId?: string;
    details?: unknown;
  };
}

export class AuthApiError extends Error {
  code: string;
  status: number;
  correlationId?: string;

  constructor(message: string, code = "AUTH_ERROR", status = 400, correlationId?: string) {
    super(message);
    this.name = "AuthApiError";
    this.code = code;
    this.status = status;
    this.correlationId = correlationId;
  }
}

/**
 * Base fetcher sending cookies with credentials: "include"
 */
async function fetchAuth<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = endpoint.startsWith("http") ? endpoint : endpoint;

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  if (typeof window !== "undefined" && !headers.has("Authorization")) {
    try {
      const storedToken = localStorage.getItem("eventflow_session_token");
      if (storedToken) {
        headers.set("Authorization", `Bearer ${storedToken}`);
      }
    } catch {}
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") || "";
  let data: any = null;

  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errorPayload = data?.error;
    const message = errorPayload?.message || response.statusText || "Authentication request failed";
    const code = errorPayload?.code || `HTTP_${response.status}`;
    const correlationId = errorPayload?.correlationId || response.headers.get("x-correlation-id") || undefined;
    throw new AuthApiError(message, code, response.status, correlationId);
  }

  return data as T;
}

export const authClient = {
  /**
   * POST /api/auth/login
   */
  async login(input: { email: string; password: string; ttlSeconds?: number }): Promise<AuthSuccessResponse> {
    return fetchAuth<AuthSuccessResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  /**
   * POST /api/auth/otp/request
   */
  async requestOtp(input: { email: string; purpose?: string; ttlMinutes?: number }): Promise<OtpRequestResponse> {
    return fetchAuth<OtpRequestResponse>("/api/auth/otp/request", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  /**
   * POST /api/auth/otp/verify
   */
  async verifyOtp(input: { email: string; code: string; purpose?: string; ttlSeconds?: number }): Promise<AuthSuccessResponse> {
    return fetchAuth<AuthSuccessResponse>("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  /**
   * GET /api/auth/me
   */
  async getMe(bearerToken?: string): Promise<MeResponse> {
    const headers: Record<string, string> = {};
    if (bearerToken) {
      headers["Authorization"] = `Bearer ${bearerToken}`;
    }
    return fetchAuth<MeResponse>("/api/auth/me", {
      method: "GET",
      headers,
    });
  },

  /**
   * POST /api/auth/logout
   */
  async logout(bearerToken?: string): Promise<{ status: "ok"; message: string }> {
    const headers: Record<string, string> = {};
    if (bearerToken) {
      headers["Authorization"] = `Bearer ${bearerToken}`;
    }
    return fetchAuth<{ status: "ok"; message: string }>("/api/auth/logout", {
      method: "POST",
      headers,
    });
  },
};

