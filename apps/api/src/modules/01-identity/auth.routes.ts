import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import {
  VerificationPurpose,
  MembershipStatus,
  withTenantContext,
  withUserContext,
} from "@eventflow/db";
import { IdentityResolver } from "../../core/identity.resolver";
import {
  AuthService,
  SESSION_COOKIE_NAME,
  InvalidCredentialsError,
  UserAccountLockedOrInactiveError,
  VerificationTokenInvalidError,
  VerificationTokenExpiredError,
  UserNotFoundError,
  NoActiveMembershipError,
} from "./auth.service";

// =============================================================
// ZOD VALIDATION SCHEMAS
// =============================================================

export const LoginInputSchema = z.object({
  email: z.string().email("Valid university email address is required"),
  password: z.string().min(1, "Password is required"),
  ttlSeconds: z.number().int().positive().optional(),
});

export const RequestOtpInputSchema = z.object({
  email: z.string().email("Valid university email address is required"),
  purpose: z.nativeEnum(VerificationPurpose).optional(),
  ttlMinutes: z.number().int().positive().optional(),
});

export const VerifyOtpInputSchema = z.object({
  email: z.string().email("Valid university email address is required"),
  code: z.string().min(4).max(10, "Verification code must be between 4 and 10 characters"),
  purpose: z.nativeEnum(VerificationPurpose).optional(),
  ttlSeconds: z.number().int().positive().optional(),
});

export const SwitchMembershipInputSchema = z.object({
  membershipId: z.string().uuid("Target membership ID must be a valid UUID"),
});

export const SwitchUniversityInputSchema = z.object({
  universityId: z.string().uuid("Target university ID must be a valid UUID"),
});

export const RequestMagicLinkInputSchema = z.object({
  email: z.string().email("Valid university email address is required"),
  redirectUrl: z.string().url().optional(),
  purpose: z.nativeEnum(VerificationPurpose).optional(),
  ttlMinutes: z.number().int().positive().optional(),
});

export const VerifyMagicLinkInputSchema = z.object({
  token: z.string().min(10, "Token is required"),
  email: z.string().email().optional(),
  purpose: z.nativeEnum(VerificationPurpose).optional(),
  ttlSeconds: z.number().int().positive().optional(),
});

export const UpdateProfileInputSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  phone: z.string().max(25).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
  avatarUrl: z.string().max(1000).optional().nullable(),
});

export const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters long"),
});

// =============================================================
// TOKEN EXTRACTION HELPER
// =============================================================

/**
 * Extracts session token from Authorization header (Bearer), HTTP-only cookie,
 * or custom x-session-token header.
 */
export function extractSessionToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (authHeader && authHeader.trim().length > 0) {
    return authHeader.trim();
  }
  const cookieToken = (req as any).cookies?.[SESSION_COOKIE_NAME];
  if (cookieToken && typeof cookieToken === "string" && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }
  const customHeader = req.headers["x-session-token"];
  if (customHeader) {
    if (Array.isArray(customHeader)) {
      return customHeader[0]?.trim() || null;
    }
    return customHeader.trim();
  }
  return null;
}

// =============================================================
// AUTH ROUTES FACTORY
// =============================================================

/**
 * Creates Express Router providing all authentication and session endpoints:
 * - POST /api/auth/login
 * - POST /api/auth/otp/request
 * - POST /api/auth/otp/verify
 * - POST /api/auth/logout
 * - GET  /api/auth/me
 * - POST /api/auth/switch-membership (updates UserSession.activeMembershipId)
 */
export function createAuthRoutes(): Router {
  const router = Router();

  /**
   * POST /login (POST /api/auth/login)
   * Authenticates user via email and password, establishing an HTTP-only session cookie
   * and returning Bearer token header + user/principal payload.
   */
  router.post("/login", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = LoginInputSchema.parse(req.body);
      const result = await AuthService.loginWithPassword({
        email: parsed.email,
        password: parsed.password,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
        ttlSeconds: parsed.ttlSeconds,
      });

      AuthService.attachSessionCookie(res, result);

      res.status(200).json({
        status: "ok",
        token: result.rawToken,
        bearerHeader: result.bearerHeader,
        user: result.user,
        principal: result.principal,
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /otp/request (POST /api/auth/otp/request)
   * Generates a 6-digit numeric login/verification code via VerificationToken.
   */
  router.post(
    "/otp/request",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = RequestOtpInputSchema.parse(req.body);
        const result = await AuthService.requestOtp({
          email: parsed.email,
          purpose: parsed.purpose,
          ttlMinutes: parsed.ttlMinutes,
        });

        res.status(200).json({
          status: "ok",
          message: "Verification OTP generated successfully",
          expiresAt: result.expiresAt,
          // Expose raw code in non-production environments for automated testing/CLI
          ...(process.env.NODE_ENV !== "production" ? { code: result.rawCode } : {}),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /otp/verify (POST /api/auth/otp/verify)
   * Verifies an OTP code, consumes the single-use token, and establishes a UserSession.
   */
  router.post(
    "/otp/verify",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = VerifyOtpInputSchema.parse(req.body);
        const result = await AuthService.verifyOtp({
          email: parsed.email,
          code: parsed.code,
          purpose: parsed.purpose,
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
          ttlSeconds: parsed.ttlSeconds,
        });

        AuthService.attachSessionCookie(res, result);

        res.status(200).json({
          status: "ok",
          token: result.rawToken,
          bearerHeader: result.bearerHeader,
          user: result.user,
          principal: result.principal,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /logout (POST /api/auth/logout)
   * Revokes the active session in PostgreSQL, purges the in-memory principal cache,
   * and clears the HTTP-only cookie.
   */
  router.post("/logout", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractSessionToken(req);
      if (token) {
        await AuthService.logout(token);
      }
      AuthService.clearSessionCookie(res);

      res.status(200).json({
        status: "ok",
        message: "Logged out successfully",
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /me (GET /api/auth/me)
   * Protected endpoint returning active User, SessionPrincipal, and available UniversityMemberships.
   */
  router.get(
    "/me",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal;
        const user = (req as any).user;

        // A tenant transaction cannot include a user's memberships from other
        // universities in one relational query: RLS correctly hides those
        // university rows. Resolve the self-owned membership keys first, then
        // project each membership inside its own tenant context.
        const membershipKeys = await withUserContext(principal.userId, (tx) =>
          tx.universityMembership.findMany({
            where: {
              userId: principal.userId,
              membershipStatus: MembershipStatus.ACTIVE,
              leftAt: null,
            },
            select: { id: true, universityId: true },
            orderBy: { createdAt: "asc" },
          }),
        );
        const memberships = (
          await Promise.all(
            membershipKeys.map(({ id, universityId }) =>
              withTenantContext(
                universityId,
                (tx) =>
                  tx.universityMembership.findFirst({
                    where: { id, userId: principal.userId, universityId },
                    include: {
                      university: { select: { id: true, name: true, slug: true } },
                      campus: { select: { id: true, name: true } },
                      department: { select: { id: true, name: true, code: true } },
                      roles: {
                        include: { role: { select: { id: true, code: true, name: true } } },
                      },
                    },
                  }),
                { userId: principal.userId, membershipId: id },
              ),
            ),
          )
        ).filter((membership): membership is NonNullable<typeof membership> => membership !== null);

        res.status(200).json({
          status: "ok",
          principal,
          user,
          memberships,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /switch-membership (POST /api/auth/switch-membership)
   * Updates UserSession.activeMembershipId directly to switch active campus, department,
   * roles, and permissions across university memberships.
   */
  router.post(
    "/switch-membership",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = SwitchMembershipInputSchema.parse(req.body);
        const principal = (req as any).principal;
        const currentToken = extractSessionToken(req);

        if (!currentToken) {
          res.status(401).json({
            error: "Unauthorized",
            message: "Active session token required",
          });
          return;
        }

        const result = await AuthService.switchActiveMembership(
          principal.userId,
          parsed.membershipId,
          currentToken,
        );

        AuthService.attachSessionCookie(res, result);

        res.status(200).json({
          status: "ok",
          message: "Active membership switched successfully",
          activeMembershipId: result.session.activeMembershipId,
          principal: result.principal,
          user: result.user,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /switch-university (POST /api/auth/switch-university)
   * Convenience route for switching by universityId.
   */
  router.post(
    "/switch-university",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = SwitchUniversityInputSchema.parse(req.body);
        const principal = (req as any).principal;
        const currentToken = extractSessionToken(req);

        if (!currentToken) {
          res.status(401).json({
            error: "Unauthorized",
            message: "Active session token required",
          });
          return;
        }

        const result = await AuthService.switchActiveUniversity(
          principal.userId,
          parsed.universityId,
          currentToken,
        );

        AuthService.attachSessionCookie(res, result);

        res.status(200).json({
          status: "ok",
          message: "Active university switched successfully",
          activeMembershipId: result.session.activeMembershipId,
          principal: result.principal,
          user: result.user,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /magic-link/request (POST /api/auth/magic-link/request)
   * Generates a single-use Magic Link.
   */
  router.post(
    "/magic-link/request",
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = RequestMagicLinkInputSchema.parse(req.body);
        const result = await AuthService.requestMagicLink({
          email: parsed.email,
          redirectUrl: parsed.redirectUrl,
          purpose: parsed.purpose,
          ttlMinutes: parsed.ttlMinutes,
        });

        res.status(200).json({
          status: "ok",
          message: "Magic link generated successfully",
          expiresAt: result.expiresAt,
          ...(process.env.NODE_ENV !== "production"
            ? { magicLinkUrl: result.magicLinkUrl, token: result.rawToken }
            : {}),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET & POST /magic-link/verify (GET/POST /api/auth/magic-link/verify)
   * Verifies a Magic Link token and establishes an active UserSession.
   */
  const handleMagicLinkVerify = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const payload = {
        token: req.query.token || req.body?.token,
        email: req.query.email || req.body?.email,
        purpose: req.query.purpose || req.body?.purpose,
        ttlSeconds: req.query.ttlSeconds ? Number(req.query.ttlSeconds) : req.body?.ttlSeconds,
      };

      const parsed = VerifyMagicLinkInputSchema.parse(payload);
      const result = await AuthService.verifyMagicLink({
        token: parsed.token,
        email: parsed.email,
        purpose: parsed.purpose,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
        ttlSeconds: parsed.ttlSeconds,
      });

      AuthService.attachSessionCookie(res, result);

      res.status(200).json({
        status: "ok",
        token: result.rawToken,
        bearerHeader: result.bearerHeader,
        user: result.user,
        principal: result.principal,
      });
    } catch (err) {
      next(err);
    }
  };

  router.get("/magic-link/verify", handleMagicLinkVerify);
  router.post("/magic-link/verify", handleMagicLinkVerify);

  /**
   * PATCH /profile (PATCH /api/auth/profile)
   * Updates self-editable user profile fields with server allowlist.
   */
  router.patch(
    "/profile",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = UpdateProfileInputSchema.parse(req.body);
        const principal = (req as any).principal;

        const updatedUser = await AuthService.updateUserProfile(principal.userId, parsed);

        res.status(200).json({
          status: "ok",
          message: "Profile updated successfully",
          user: updatedUser,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /change-password (POST /api/auth/change-password)
   * Changes account password after verifying the existing password.
   */
  router.post(
    "/change-password",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const parsed = ChangePasswordInputSchema.parse(req.body);
        const principal = (req as any).principal;

        await AuthService.changePassword(
          principal.userId,
          parsed.currentPassword,
          parsed.newPassword,
        );

        res.status(200).json({
          status: "ok",
          message: "Password changed successfully",
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}

export const authRoutes = createAuthRoutes();
export const authRouter = authRoutes;
export default authRoutes;
