"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, LogOut } from "lucide-react";
import { AuthBrandPanel } from "../../components/auth/AuthBrandPanel";
import { LoginForm } from "../../components/auth/LoginForm";
import { OtpFlow } from "../../components/auth/OtpFlow";
import { DemoPersonaSwitcher } from "../../components/auth/DemoPersonaSwitcher";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Card } from "../../components/ui/card";
import { ToastProvider } from "../../components/ui/toast";
import { TooltipProvider } from "../../components/ui/tooltip";
import { sanitizeReturnToPath } from "@eventflow/shared";

export default function LoginPage() {
  return (
    <TooltipProvider>
      <ToastProvider>
        <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
          <LoginPageContent />
        </Suspense>
      </ToastProvider>
    </TooltipProvider>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawReturnTo = searchParams.get("returnTo");
  const returnTo = sanitizeReturnToPath(rawReturnTo, "/dashboard");

  const { user, principal, memberships, status, logout } = useAuth();
  const [authMode, setAuthMode] = useState<"password" | "otp">("password");

  const handleAuthSuccess = () => {
    router.push(returnTo);
  };

  return (
    <div className="min-h-screen w-full bg-canvas text-foreground flex flex-col justify-between">
      {/* Top Mobile Bar */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-border-subtle bg-surface/80 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-fg font-display font-bold text-sm">
            EF
          </div>
          <span className="font-display font-bold text-base tracking-tight text-foreground">
            EventFlow
          </span>
        </div>
      </div>

      {/* Main Split-Screen Container */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-full">
        {/* Left Column: Brand Experience (7 cols on lg) */}
        <div className="lg:col-span-7 hidden lg:block">
          <AuthBrandPanel />
        </div>

        {/* Right Column: Authentication Panel (5 cols on lg) */}
        <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 bg-surface">
          {/* Top Bar for Desktop */}
          <div className="hidden lg:flex items-center justify-between pb-8">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="text-xs font-medium text-foreground-secondary hover:text-brand transition-colors"
              >
                ← Public Website
              </Link>
              <span className="text-xs text-border-subtle">•</span>
              <Link
                href="/design-system"
                className="text-xs font-medium text-foreground-secondary hover:text-brand transition-colors"
              >
                Design System
              </Link>
            </div>
          </div>

          {/* Center Form Section */}
          <div className="mx-auto w-full max-w-sm sm:max-w-md space-y-6 my-auto py-6">
            {status === "authenticated" && user ? (
              /* Already Authenticated Session Card */
              <Card variant="bordered" className="p-6 space-y-5 border-brand/30 bg-surface shadow-card">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-status-success/10 text-status-success border border-status-success/30">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Active Session Established
                    </h2>
                    <span className="text-xs text-foreground-secondary">
                      Authenticated via HTTP-only cookie
                    </span>
                  </div>
                </div>

                <div className="space-y-3 pt-2 text-sm border-t border-border-subtle">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground-muted text-xs">User:</span>
                    <span className="font-semibold text-foreground">{user.fullName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground-muted text-xs">Email:</span>
                    <span className="font-mono text-xs text-foreground">{user.email}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground-muted text-xs">Active Roles:</span>
                    <div className="flex items-center gap-1">
                      {principal?.roles?.map((r) => (
                        <Badge key={r} variant="T1" size="sm">
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  {memberships?.[0] && (
                    <div className="flex items-center justify-between">
                      <span className="text-foreground-muted text-xs">University:</span>
                      <span className="text-xs font-medium text-foreground">
                        {memberships[0].university?.name}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <Link href="/dashboard" className="w-full">
                    <Button variant="primary" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Enter University Dashboard
                    </Button>
                  </Link>

                  <Link href="/events" className="w-full">
                    <Button variant="outline" className="w-full">
                      Browse University Events
                    </Button>
                  </Link>

                  <Link href="/chat" className="w-full">
                    <Button variant="ghost" className="w-full">
                      Launch AI Copilot Workspace
                    </Button>
                  </Link>

                  <Button
                    variant="ghost"
                    className="w-full text-foreground-secondary"
                    onClick={() => logout()}
                    leftIcon={<LogOut className="h-4 w-4" />}
                  >
                    Sign Out
                  </Button>
                </div>
              </Card>
            ) : (
              /* Unauthenticated Login Forms */
              <>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral" size="sm">University Portal</Badge>
                    <span className="text-xs text-foreground-muted">Academic SSO / Local</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                    Welcome back
                  </h2>
                  <p className="text-xs sm:text-sm text-foreground-secondary leading-relaxed">
                    Sign in to your EventFlow university account.
                  </p>
                </div>

                {authMode === "password" ? (
                  <LoginForm
                    onSwitchToOtp={() => setAuthMode("otp")}
                    onSuccess={handleAuthSuccess}
                  />
                ) : (
                  <OtpFlow
                    onBackToPassword={() => setAuthMode("password")}
                    onSuccess={handleAuthSuccess}
                  />
                )}

                {/* Development Quick Demo Persona Switcher */}
                <div className="pt-6 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-xs text-foreground-muted">
                    Testing multiple university roles?
                  </span>
                  <DemoPersonaSwitcher onSuccess={handleAuthSuccess} />
                </div>
              </>
            )}
          </div>

          {/* Bottom Security Note */}
          <div className="pt-6 border-t border-border-subtle text-center text-xs text-foreground-muted">
            <span>Protected by EventFlow Identity & Session Architecture</span>
          </div>
        </div>
      </div>
    </div>
  );
}
