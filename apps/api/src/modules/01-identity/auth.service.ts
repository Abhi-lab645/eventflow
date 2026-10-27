import crypto from "node:crypto";
import type { Response } from "express";
import {
  prisma,
  withUserContext,
  AccountStatus,
  MembershipStatus,
  VerificationPurpose,
  type User,
  type UserSession,
  type VerificationToken,
} from "@eventflow/db";
import {
  IdentityResolver,
  type SessionPrincipal,
  AuthenticationError,
} from "../../core/identity.resolver";

// =============================================================
// DOMAIN ERRORS
// =============================================================

export class AuthError extends AuthenticationError {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor(message = "Invalid email or password.") {
    super(message);
    this.name = "InvalidCredentialsError";
  }
}

export class UserAccountLockedOrInactiveError extends AuthError {
  public readonly accountStatus: string;

  constructor(status: string) {
    super(
      `User account is not active (current status: ${status}). Please contact your university administrator.`,
    );
    this.name = "UserAccountLockedOrInactiveError";
    this.accountStatus = status;
  }
}

export class VerificationTokenInvalidError extends AuthError {
  constructor(message = "Invalid or already used verification code.") {
    super(message);
    this.name = "VerificationTokenInvalidError";
  }
}

export class VerificationTokenExpiredError extends AuthError {
  constructor(message = "Verification code has expired. Please request a new code.") {
    super(message);
    this.name = "VerificationTokenExpiredError";
  }
}

export class UserNotFoundError extends AuthError {
  constructor(message = "No account found matching the provided details.") {
    super(message);
    this.name = "UserNotFoundError";
  }
}

export class NoActiveMembershipError extends AuthError {
  constructor(message = "User has no active university membership.") {
    super(message);
    this.name = "NoActiveMembershipError";
  }
}

// =============================================================
// TYPES & INTERFACES
// =============================================================

export interface PasswordLoginParams {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
  ttlSeconds?: number;
}

export interface RequestOtpParams {
  email: string;
  purpose?: VerificationPurpose;
  ttlMinutes?: number;
}

export interface VerifyOtpParams {
  email: string;
  code: string;
  purpose?: VerificationPurpose;
  ipAddress?: string;
  userAgent?: string;
  ttlSeconds?: number;
}

export interface RequestMagicLinkParams {
  email: string;
  redirectUrl?: string;
  purpose?: VerificationPurpose;
  ttlMinutes?: number;
}

export interface VerifyMagicLinkParams {
  token: string;
  email?: string;
  purpose?: VerificationPurpose;
  ipAddress?: string;
  userAgent?: string;
  ttlSeconds?: number;
}

export interface CreateSessionOptions {
  userId: string;
  activeMembershipId?: string;
  ipAddress?: string;
  userAgent?: string;
  ttlSeconds?: number;
}

export interface SessionCookieOptions {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax" | "strict" | "none";
    path: string;
    maxAge: number;
    expires: Date;
  };
}

export interface AuthSessionResult {
  session: UserSession;
  rawToken: string;
  bearerHeader: string;
  cookie: SessionCookieOptions;
  principal: SessionPrincipal;
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl?: string | null;
    isSuperadmin: boolean;
    accountStatus: string;
  };
}

// Default session duration: 30 days
export const DEFAULT_SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
// Default OTP/Magic link duration: 15 minutes
export const DEFAULT_TOKEN_TTL_MINUTES = 15;
// Cookie name for HTTP-only session persistence
export const SESSION_COOKIE_NAME = "session_token";

// =============================================================
// AUTH SERVICE IMPLEMENTATION
// =============================================================

export class AuthService {
  // -----------------------------------------------------------
  // 1. Password Hashing & Verification (scrypt + timingSafeEqual)
  // -----------------------------------------------------------

  /**
   * Hashes a plain-text password using Node.js crypto.scrypt with a random 16-byte salt.
   * Returns a standard format: `scrypt$<salt>$<derivedHash>`
   */
  static async hashPassword(password: string): Promise<string> {
    if (!password || password.length < 8) {
      throw new AuthError("Password must be at least 8 characters long.");
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = await new Promise<Buffer>((resolve, reject) => {
      crypto.scrypt(password, salt, 64, (err, key) => {
        if (err) reject(err);
        else resolve(key);
      });
    });

    return `scrypt$${salt}$${derivedKey.toString("hex")}`;
  }

  /**
   * Verifies a plain-text password against a stored `scrypt$<salt>$<derivedHash>` string
   * using timing-safe buffer comparison.
   */
  static async verifyPassword(password: string, storedHash?: string | null): Promise<boolean> {
    if (!password || !storedHash) {
      return false;
    }

    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      return false;
    }

    const [, salt, expectedHashHex] = parts;
    if (!salt || !expectedHashHex) {
      return false;
    }

    try {
      const derivedKey = await new Promise<Buffer>((resolve, reject) => {
        crypto.scrypt(password, salt, 64, (err, key) => {
          if (err) reject(err);
          else resolve(key);
        });
      });

      const expectedBuf = Buffer.from(expectedHashHex, "hex");
      if (expectedBuf.length !== derivedKey.length) {
        return false;
      }

      return crypto.timingSafeEqual(expectedBuf, derivedKey);
    } catch {
      return false;
    }
  }

  /**
   * Sets or updates a user's password with scrypt hashing.
   */
  static async setPassword(userId: string, newPassword: string): Promise<void> {
    const passwordHash = await this.hashPassword(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  // -----------------------------------------------------------
  // 2. Email + Password Login
  // -----------------------------------------------------------

  /**
   * Authenticates a user with email and password, returning an active UserSession
   * with both HTTP-only cookie parameters and Bearer token headers.
   */
  static async loginWithPassword(params: PasswordLoginParams): Promise<AuthSessionResult> {
    const normalizedEmail = params.email.trim().toLowerCase();

    // 1. Locate User by email
    const user = await prisma.user.findFirst({
      where: {
        email: { equals: normalizedEmail, mode: "insensitive" },
        deletedAt: null,
      },
    });

    if (!user || !user.passwordHash) {
      throw new InvalidCredentialsError("Invalid email or password.");
    }

    // 2. Validate User Account Status
    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UserAccountLockedOrInactiveError(user.accountStatus);
    }

    // 3. Verify Password
    const isValid = await this.verifyPassword(params.password, user.passwordHash);
    if (!isValid) {
      throw new InvalidCredentialsError("Invalid email or password.");
    }

    // 4. Update last login timestamp
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // 5. Create Session
    return await this.createSession({
      userId: user.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      ttlSeconds: params.ttlSeconds,
    });
  }

  // -----------------------------------------------------------
  // 3. OTP Generation & Verification via VerificationToken
  // -----------------------------------------------------------

  /**
   * Generates a 6-digit numeric login/verification OTP, stores its SHA-256 hash in
   * VerificationToken, and returns the plain-text code for dispatch (Email/SMS/Console).
   */
  static async requestOtp(params: RequestOtpParams): Promise<{
    rawCode: string;
    token: VerificationToken;
    expiresAt: Date;
  }> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const purpose = params.purpose ?? VerificationPurpose.LOGIN_OTP;
    const ttlMinutes = params.ttlMinutes ?? DEFAULT_TOKEN_TTL_MINUTES;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    // 1. Check if user exists (optional link)
    const user = await prisma.user.findFirst({
      where: {
        email: { equals: normalizedEmail, mode: "insensitive" },
        deletedAt: null,
      },
    });

    // 2. Generate secure 6-digit numeric code
    const rawCode = crypto.randomInt(100000, 1000000).toString();

    // 3. Hash code with email and purpose for secure unique storage
    const codeHash = this.hashVerificationCode(normalizedEmail, purpose, rawCode);

    // 4. Delete prior unconsumed tokens for this (email, purpose)
    await prisma.verificationToken.deleteMany({
      where: {
        email: normalizedEmail,
        purpose,
        usedAt: null,
      },
    });

    // 5. Store VerificationToken row
    const token = await prisma.verificationToken.create({
      data: {
        userId: user?.id ?? null,
        email: normalizedEmail,
        codeHash,
        purpose,
        expiresAt,
      },
    });

    return { rawCode, token, expiresAt };
  }

  /**
   * Verifies an OTP code against VerificationToken, marks it used, and creates a UserSession.
   */
  static async verifyOtp(params: VerifyOtpParams): Promise<AuthSessionResult> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const purpose = params.purpose ?? VerificationPurpose.LOGIN_OTP;
    const codeHash = this.hashVerificationCode(normalizedEmail, purpose, params.code.trim());

    // 1. Look up token by email, codeHash, and purpose
    const tokenRecord = await prisma.verificationToken.findFirst({
      where: {
        email: normalizedEmail,
        codeHash,
        purpose,
      },
    });

    if (!tokenRecord || tokenRecord.usedAt !== null) {
      throw new VerificationTokenInvalidError("Invalid or already used verification code.");
    }

    // 2. Check Expiry
    if (tokenRecord.expiresAt.getTime() <= Date.now()) {
      throw new VerificationTokenExpiredError(
        "Verification code has expired. Please request a new code.",
      );
    }

    // 3. Mark token as consumed atomically
    await prisma.verificationToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    });

    // 4. Find User
    const user = await prisma.user.findFirst({
      where: {
        email: { equals: normalizedEmail, mode: "insensitive" },
        deletedAt: null,
      },
    });

    if (!user) {
      throw new UserNotFoundError(`No account found registered with email ${normalizedEmail}.`);
    }

    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UserAccountLockedOrInactiveError(user.accountStatus);
    }

    // 5. Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // 6. Create UserSession
    return await this.createSession({
      userId: user.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      ttlSeconds: params.ttlSeconds,
    });
  }

  // -----------------------------------------------------------
  // 4. Magic Link Generation & Verification
  // -----------------------------------------------------------

  /**
   * Generates a cryptographic 32-byte Magic Link token, records its SHA-256 hash in
   * VerificationToken, and constructs a magic link verification URL.
   */
  static async requestMagicLink(params: RequestMagicLinkParams): Promise<{
    rawToken: string;
    magicLinkUrl: string;
    token: VerificationToken;
    expiresAt: Date;
  }> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const purpose = params.purpose ?? VerificationPurpose.LOGIN_OTP;
    const ttlMinutes = params.ttlMinutes ?? DEFAULT_TOKEN_TTL_MINUTES;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    const user = await prisma.user.findFirst({
      where: {
        email: { equals: normalizedEmail, mode: "insensitive" },
        deletedAt: null,
      },
    });

    // Generate high-entropy 32-byte random token
    const rawToken = crypto.randomBytes(32).toString("hex");
    const codeHash = this.hashVerificationCode(normalizedEmail, purpose, rawToken);

    // Invalidate existing unused tokens for this email + purpose
    await prisma.verificationToken.deleteMany({
      where: {
        email: normalizedEmail,
        purpose,
        usedAt: null,
      },
    });

    const token = await prisma.verificationToken.create({
      data: {
        userId: user?.id ?? null,
        email: normalizedEmail,
        codeHash,
        purpose,
        expiresAt,
      },
    });

    const baseUrl = params.redirectUrl || process.env.API_URL || "http://localhost:3000";
    const magicLinkUrl = `${baseUrl.replace(/\/$/, "")}/api/v1/auth/magic-link/verify?token=${rawToken}&email=${encodeURIComponent(normalizedEmail)}`;

    return { rawToken, magicLinkUrl, token, expiresAt };
  }

  /**
   * Verifies a Magic Link token, marks it used, and creates a UserSession.
   */
  static async verifyMagicLink(params: VerifyMagicLinkParams): Promise<AuthSessionResult> {
    const purpose = params.purpose ?? VerificationPurpose.LOGIN_OTP;
    const rawToken = params.token.trim();

    let tokenRecord: VerificationToken | null = null;

    if (params.email) {
      const normalizedEmail = params.email.trim().toLowerCase();
      const codeHash = this.hashVerificationCode(normalizedEmail, purpose, rawToken);
      tokenRecord = await prisma.verificationToken.findFirst({
        where: {
          email: normalizedEmail,
          codeHash,
          purpose,
        },
      });
    } else {
      // If email was not passed, search active tokens with matching purpose
      const activeTokens = await prisma.verificationToken.findMany({
        where: {
          purpose,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
      });

      for (const t of activeTokens) {
        const expectedHash = this.hashVerificationCode(t.email, purpose, rawToken);
        if (t.codeHash === expectedHash) {
          tokenRecord = t;
          break;
        }
      }
    }

    if (!tokenRecord || tokenRecord.usedAt !== null) {
      throw new VerificationTokenInvalidError("Invalid or already used magic link token.");
    }

    if (tokenRecord.expiresAt.getTime() <= Date.now()) {
      throw new VerificationTokenExpiredError("Magic link has expired. Please request a new link.");
    }

    // Atomically consume token
    await prisma.verificationToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    });

    const user = await prisma.user.findFirst({
      where: {
        email: { equals: tokenRecord.email, mode: "insensitive" },
        deletedAt: null,
      },
    });

    if (!user) {
      throw new UserNotFoundError(`No account found registered with email ${tokenRecord.email}.`);
    }

    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UserAccountLockedOrInactiveError(user.accountStatus);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return await this.createSession({
      userId: user.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      ttlSeconds: params.ttlSeconds,
    });
  }

  // -----------------------------------------------------------
  // 5. UserSession Creation & HTTP-Only Cookie + Bearer Token
  // -----------------------------------------------------------

  /**
   * Creates a new UserSession record in PostgreSQL, hashes the session token with SHA-256,
   * configures HTTP-only cookie options, formats Bearer header, and resolves the SessionPrincipal.
   */
  static async createSession(options: CreateSessionOptions): Promise<AuthSessionResult> {
    const rawToken = IdentityResolver.generateRawToken();
    const sessionTokenHash = IdentityResolver.hashToken(rawToken);
    const ttlSeconds = options.ttlSeconds ?? DEFAULT_SESSION_TTL_SECONDS;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    // 1. Resolve Active UniversityMembership
    let membershipId = options.activeMembershipId;
    if (!membershipId) {
      const membership = await withUserContext(options.userId, (tx) => tx.universityMembership.findFirst({
        where: {
          userId: options.userId,
          membershipStatus: MembershipStatus.ACTIVE,
          leftAt: null,
        },
        orderBy: { createdAt: "asc" },
      }));

      if (!membership) {
        throw new NoActiveMembershipError(
          `Cannot create session: User ${options.userId} has no active university membership.`,
        );
      }
      membershipId = membership.id;
    }

    // 2. Create UserSession in DB
    const session = await prisma.userSession.create({
      data: {
        userId: options.userId,
        sessionTokenHash,
        activeMembershipId: membershipId,
        ipAddress: options.ipAddress ? options.ipAddress.slice(0, 50) : null,
        userAgent: options.userAgent ? options.userAgent.slice(0, 500) : null,
        expiresAt,
      },
    });

    // 3. Resolve SessionPrincipal via IdentityResolver
    const principal = await IdentityResolver.resolve(rawToken, { skipCache: true });

    // 4. Build Cookie Configuration
    const isProduction = process.env.NODE_ENV === "production";
    const cookie: SessionCookieOptions = {
      name: SESSION_COOKIE_NAME,
      value: rawToken,
      options: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: ttlSeconds * 1000,
        expires: expiresAt,
      },
    };

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: options.userId },
    });

    return {
      session,
      rawToken,
      bearerHeader: `Bearer ${rawToken}`,
      cookie,
      principal,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        isSuperadmin: user.isSuperadmin,
        accountStatus: user.accountStatus,
      },
    };
  }

  /**
   * Helper to attach the session cookie and Authorization header to an Express response.
   */
  static attachSessionCookie(res: Response, sessionResult: AuthSessionResult): void {
    res.cookie(sessionResult.cookie.name, sessionResult.cookie.value, sessionResult.cookie.options);
    res.setHeader("Authorization", sessionResult.bearerHeader);
  }

  /**
   * Helper to clear the session cookie from an Express response.
   */
  static clearSessionCookie(res: Response): void {
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  }

  /**
   * Revokes a session, invalidates cache, and terminates the active session.
   */
  static async logout(rawTokenOrSessionId: string): Promise<void> {
    await IdentityResolver.revokeSession(rawTokenOrSessionId);
  }

  /**
   * Switches the active membership on the current session by membership ID directly.
   */
  static async switchActiveMembership(
    userId: string,
    targetMembershipId: string,
    currentSessionToken: string,
  ): Promise<AuthSessionResult> {
    // 1. Locate active membership
    const targetMembership = await withUserContext(userId, (tx) => tx.universityMembership.findFirst({
      where: {
        id: targetMembershipId,
        userId,
        membershipStatus: MembershipStatus.ACTIVE,
        leftAt: null,
      },
    }));

    if (!targetMembership) {
      throw new NoActiveMembershipError(
        `User does not hold an active membership with ID ${targetMembershipId}.`,
      );
    }

    // 2. Identify session
    const tokenHash = IdentityResolver.hashToken(currentSessionToken);
    const session = await prisma.userSession.findFirst({
      where: {
        OR: [{ sessionTokenHash: tokenHash }, { sessionTokenHash: currentSessionToken }],
        userId,
        revokedAt: null,
      },
    });

    if (!session) {
      throw new AuthError("Session not found or already revoked.");
    }

    // 3. Update activeMembershipId on session
    const updatedSession = await prisma.userSession.update({
      where: { id: session.id },
      data: { activeMembershipId: targetMembership.id },
    });

    // 4. Invalidate IdentityResolver cache
    IdentityResolver.invalidate(currentSessionToken);
    IdentityResolver.invalidateBySessionId(session.id);

    // 5. Re-resolve principal
    const principal = await IdentityResolver.resolve(currentSessionToken, { skipCache: true });

    const isProduction = process.env.NODE_ENV === "production";
    const remainingMs = Math.max(0, updatedSession.expiresAt.getTime() - Date.now());

    const cookie: SessionCookieOptions = {
      name: SESSION_COOKIE_NAME,
      value: currentSessionToken,
      options: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: remainingMs,
        expires: updatedSession.expiresAt,
      },
    };

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });

    return {
      session: updatedSession,
      rawToken: currentSessionToken,
      bearerHeader: `Bearer ${currentSessionToken}`,
      cookie,
      principal,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        isSuperadmin: user.isSuperadmin,
        accountStatus: user.accountStatus,
      },
    };
  }

  /**
   * Switches the active university membership on the current session.
   */
  static async switchActiveUniversity(
    userId: string,
    targetUniversityId: string,
    currentSessionToken: string,
  ): Promise<AuthSessionResult> {
    // 1. Locate active membership in the target university
    const targetMembership = await withUserContext(userId, (tx) => tx.universityMembership.findFirst({
      where: {
        userId,
        universityId: targetUniversityId,
        membershipStatus: MembershipStatus.ACTIVE,
        leftAt: null,
      },
    }));

    if (!targetMembership) {
      throw new NoActiveMembershipError(
        `User does not hold an active membership in university ${targetUniversityId}.`,
      );
    }

    // 2. Identify session
    const tokenHash = IdentityResolver.hashToken(currentSessionToken);
    const session = await prisma.userSession.findFirst({
      where: {
        OR: [{ sessionTokenHash: tokenHash }, { sessionTokenHash: currentSessionToken }],
        userId,
        revokedAt: null,
      },
    });

    if (!session) {
      throw new AuthError("Session not found or already revoked.");
    }

    // 3. Update activeMembershipId on session
    const updatedSession = await prisma.userSession.update({
      where: { id: session.id },
      data: { activeMembershipId: targetMembership.id },
    });

    // 4. Invalidate IdentityResolver cache
    IdentityResolver.invalidate(currentSessionToken);
    IdentityResolver.invalidateBySessionId(session.id);

    // 5. Re-resolve principal
    const principal = await IdentityResolver.resolve(currentSessionToken, { skipCache: true });

    const isProduction = process.env.NODE_ENV === "production";
    const remainingMs = Math.max(0, updatedSession.expiresAt.getTime() - Date.now());

    const cookie: SessionCookieOptions = {
      name: SESSION_COOKIE_NAME,
      value: currentSessionToken,
      options: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: remainingMs,
        expires: updatedSession.expiresAt,
      },
    };

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });

    return {
      session: updatedSession,
      rawToken: currentSessionToken,
      bearerHeader: `Bearer ${currentSessionToken}`,
      cookie,
      principal,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        isSuperadmin: user.isSuperadmin,
        accountStatus: user.accountStatus,
      },
    };
  }

  // -----------------------------------------------------------
  // Helper: Hash Verification Code/Token for DB Storage
  // -----------------------------------------------------------

  /**
   * Updates self-editable personal user profile fields with explicit server allowlist.
   * Modifies User (fullName, phone, avatarUrl) and UserProfile (bio).
   */
  static async updateUserProfile(
    userId: string,
    data: {
      fullName?: string;
      phone?: string | null;
      bio?: string | null;
      avatarUrl?: string | null;
    },
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
      include: { profile: true },
    });

    if (!user) {
      throw new UserNotFoundError("User not found.");
    }

    const userUpdates: {
      fullName?: string;
      phone?: string | null;
      avatarUrl?: string | null;
    } = {};

    if (data.fullName !== undefined) {
      userUpdates.fullName = data.fullName.trim();
    }
    if (data.phone !== undefined) {
      userUpdates.phone = data.phone ? data.phone.trim() : null;
    }
    if (data.avatarUrl !== undefined) {
      userUpdates.avatarUrl = data.avatarUrl ? data.avatarUrl.trim() : null;
    }

    try {
      const updatedUser = await prisma.$transaction(async (tx) => {
        const u = await tx.user.update({
          where: { id: userId },
          data: userUpdates,
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            avatarUrl: true,
            accountStatus: true,
            isSuperadmin: true,
          },
        });

        if (data.bio !== undefined) {
          await tx.userProfile.upsert({
            where: { userId },
            create: {
              userId,
              bio: data.bio ? data.bio.trim() : null,
            },
            update: {
              bio: data.bio ? data.bio.trim() : null,
            },
          });
        }

        const p = await tx.userProfile.findUnique({ where: { userId } });
        return {
          ...u,
          profile: p ? { bio: p.bio, gender: p.gender, dateOfBirth: p.dateOfBirth } : null,
        };
      });

      return updatedUser;
    } catch (err: any) {
      if (err.code === "P2002") {
        const target = err.meta?.target;
        if (Array.isArray(target) && target.includes("phone")) {
          const error: any = new Error("Phone number is already in use by another account.");
          error.statusCode = 400;
          error.code = "PHONE_ALREADY_IN_USE";
          throw error;
        }
      }
      throw err;
    }
  }

  /**
   * Changes a user's password after validating their current password.
   */
  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      throw new UserNotFoundError("User not found.");
    }

    if (!user.passwordHash) {
      throw new InvalidCredentialsError("Account does not have a local password set.");
    }

    const isMatch = await this.verifyPassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new InvalidCredentialsError("Current password is incorrect.");
    }

    if (!newPassword || newPassword.length < 8) {
      throw new Error("New password must be at least 8 characters long.");
    }

    await this.setPassword(userId, newPassword);
  }

  private static hashVerificationCode(
    email: string,
    purpose: VerificationPurpose,
    rawCode: string,
  ): string {
    return crypto
      .createHash("sha256")
      .update(`${email.toLowerCase().trim()}:${purpose}:${rawCode.trim()}`)
      .digest("hex");
  }
}

export const authService = AuthService;
export default AuthService;
