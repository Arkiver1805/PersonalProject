"use client";

import React, { useState } from "react";
import DashboardOverview from "./DashboardOverview";
import {
  Flame,
  User,
  Mail,
  Lock,
  Shield,
  BarChart3,
  Zap,
  LogOut,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";

interface UserInfo {
  id: string;
  username: string;
  email: string;
}

interface AuthScreenProps {
  initialUser: UserInfo | null;
}

export default function AuthScreen({ initialUser }: AuthScreenProps) {
  const [user, setUser] = useState<UserInfo | null>(initialUser);
  const [mode, setMode] = useState<"login" | "signup">("login");

  // Login fields
  const [identifier, setIdentifier] = useState("");
  const [keepSignedIn, setKeepSignedIn] = useState(false);

  // Signup fields
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);

  // Shared fields
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function switchMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setError(null);
  }

  const isSignup = mode === "signup";
  const displayNameError =
    isSignup && displayName.length > 0 && !/^[a-zA-Z0-9 _-]{3,24}$/.test(displayName)
      ? "Must be 3–24 characters (letters, numbers, spaces, _ or -)."
      : null;
  const identifierError =
    isSignup &&
      email.length > 0 &&
      !(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        /^[a-zA-Z0-9_.-]{3,24}$/.test(email)
      )
      ? "Enter a valid email or 3–24 character username (letters, numbers, . _ -)."
      : null;
  const passwordError =
    isSignup &&
      password.length > 0 &&
      !(
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password)
      )
      ? "At least 8 chars with uppercase, lowercase, number, and symbol."
      : null;
  const confirmPasswordError =
    isSignup && confirmPassword.length > 0 && confirmPassword !== password
      ? "Passwords do not match."
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (!agreedTerms) {
        setError("Please agree to the local simulation rules and terms.");
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { identifier, password, keepSignedIn }
          : { username: displayName, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      setUser(data.user);
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    return (
      <DashboardOverview
        username={user.username}
        isGuest={user.id === "guest-preview"}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0a120a] text-[#f2efe9] flex flex-col">
      {/* Night-torch tropical beach background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/night-beach-bg.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070d0c]/65 via-[#0d1812]/45 to-[#0a120a]/75" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-20 w-full border-b border-[#4B724D]/25 bg-[#0a120a]/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <img
              src="/images/simvivor-torch.png"
              alt="Simvivor Torch"
              className="h-14 w-auto object-contain"
            />
            <img
              src="/images/simvivor-wordmark.png"
              alt="Simvivor — Survivor Simulator"
              className="h-12 w-auto object-contain"
            />
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#c4cfc3]">
            <a href="/explore" className="hover:text-[#D49B2A] transition">
              Explore Simulations
            </a>
            <a href="/how-it-works" className="hover:text-[#D49B2A] transition">
              How It Works
            </a>
            <a href="/leaderboards" className="hover:text-[#D49B2A] transition">
              Leaderboards
            </a>
            {!user && (
              <button
                type="button"
                onClick={() =>
                  switchMode(mode === "login" ? "signup" : "login")
                }
                className="rounded-lg border border-[#4B724D]/60 bg-[#223A21]/40 px-4 py-1.5 text-sm font-medium text-[#f2efe9] hover:border-[#D49B2A]/60 hover:text-[#D49B2A] transition"
              >
                {mode === "login" ? "Create Account" : "Log In"}
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Main 2-Column Hero */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="mx-auto w-full max-w-7xl px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Dynamic Hero + Preview Card */}
            <div className="lg:col-span-7 space-y-6">
              {mode === "login" ? (
                <>
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D49B2A]">
                      The Ultimate Survivor Simulator
                    </p>
                    <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#f2efe9] leading-[1.1]">
                      Simulate Your Dream Season
                    </h1>
                    <p className="max-w-xl text-base text-[#b7c4b6] leading-relaxed">
                      Build custom contestants, model alliance dynamics, and
                      run thousands of tribal council scenarios to crown your
                      Sole Survivor.
                    </p>
                  </div>

                  {/* Simulation Preview Card */}
                  <div className="torch-glass rounded-2xl p-5 sm:p-6 max-w-xl space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold uppercase tracking-wider text-[#D49B2A]">
                        Simulation Preview
                      </span>
                      <span className="text-[#a7b5a6]">Ready to Start</span>
                    </div>

                    <div className="rounded-xl border border-dashed border-[#4B724D]/45 bg-[#142214]/50 p-6 text-center space-y-1.5">
                      <p className="text-xs font-semibold text-[#f2efe9]">
                        No simulations yet
                      </p>
                      <p className="text-[11px] text-[#a7b5a6]">
                        Sign in or create a local account to build castaways,
                        form alliances, and run your first season.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-[#a7b5a6] pt-1">
                      <Zap className="h-3.5 w-3.5 text-[#D49B2A]" />
                      <span>Pure Rule-Based Simulation · Vote-by-Vote Drama</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D49B2A]">
                      Become the Architect of the Island
                    </p>
                    <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#f2efe9] leading-[1.1]">
                      Forge Your Custom Roster
                    </h1>
                    <p className="max-w-xl text-base text-[#b7c4b6] leading-relaxed">
                      Create a local strategist account to build castaways,
                      configure tribe rules, and save full simulation records.
                    </p>
                  </div>

                  {/* First Season Setups Card */}
                  <div className="torch-glass rounded-2xl p-5 sm:p-6 max-w-xl space-y-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#f2efe9]">
                      Your First Season Setups
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-3.5 text-center space-y-2">
                        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#C84B22]/20 border border-[#C84B22]/40">
                          <User className="h-4 w-4 text-[#D49B2A]" />
                        </div>
                        <p className="text-xs font-semibold text-[#f2efe9]">
                          Create Castaways
                        </p>
                        <p className="text-[11px] text-[#a7b5a6] leading-snug">
                          Design custom contestants rated 1–10
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-3.5 text-center space-y-2">
                        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#D49B2A]/20 border border-[#D49B2A]/40">
                          <Shield className="h-4 w-4 text-[#D49B2A]" />
                        </div>
                        <p className="text-xs font-semibold text-[#f2efe9]">
                          Form Alliances
                        </p>
                        <p className="text-[11px] text-[#a7b5a6] leading-snug">
                          Establish loyal bonds and target rivalries
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-3.5 text-center space-y-2">
                        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#4B724D]/25 border border-[#4B724D]/50">
                          <BarChart3 className="h-4 w-4 text-[#D49B2A]" />
                        </div>
                        <p className="text-xs font-semibold text-[#f2efe9]">
                          Track Records
                        </p>
                        <p className="text-[11px] text-[#a7b5a6] leading-snug">
                          Save complete season histories & boot orders
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#D49B2A]/25 bg-[#223A21]/40 px-3.5 py-2 text-[11px] text-[#D49B2A] flex items-center gap-2">
                      <Zap className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Local Account · Data stored on your device · Ready to
                        deploy
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right Column: Auth Card */}
            <div className="lg:col-span-5">
              <div className="torch-glass rounded-2xl overflow-hidden max-w-md mx-auto">
                {/* Top Tabs */}
                <div className="grid grid-cols-2 border-b border-[#4B724D]/30 bg-[#0a120a]/45">
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className={`py-3.5 text-sm font-medium transition border-b-2 ${mode === "login"
                      ? "border-[#C84B22] text-[#f2efe9]"
                      : "border-transparent text-[#8fa08e] hover:text-[#f2efe9]"
                      }`}
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className={`py-3.5 text-sm font-medium transition border-b-2 ${mode === "signup"
                      ? "border-[#C84B22] text-[#f2efe9]"
                      : "border-transparent text-[#8fa08e] hover:text-[#f2efe9]"
                      }`}
                  >
                    Create Account
                  </button>
                </div>

                <div className="p-6 sm:p-7">
                  <div className="mb-5">
                    <h2 className="text-xl font-bold text-[#f2efe9]">
                      {mode === "login"
                        ? "Welcome Back"
                        : "Begin Your Simulation"}
                    </h2>
                    <p className="mt-1 text-xs text-[#a7b5a6]">
                      {mode === "login"
                        ? "Enter your local credentials to access your simulations"
                        : "Set up your local strategist account"}
                    </p>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="mb-4 rounded-xl border border-[#C84B22]/60 bg-[#C84B22]/15 px-3.5 py-2.5 text-xs text-[#ffd5c8]"
                    >
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === "signup" && (
                      <div>
                        <label
                          htmlFor="displayName"
                          className="mb-1.5 block text-xs font-medium text-[#c4cfc3]"
                        >
                          Display Name
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c8e7b]" />
                          <input
                            id="displayName"
                            type="text"
                            required
                            minLength={3}
                            maxLength={24}
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="e.g., Jeff"
                            className={`torch-input w-full rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-[#f2efe9] placeholder:text-[#667866] ${displayNameError ? "!border-red-500" : ""
                              }`}
                          />
                        </div>
                        {displayNameError && (
                          <p className="mt-1 text-[11px] text-red-400">
                            {displayNameError}
                          </p>
                        )}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-identifier"
                        className="mb-1.5 block text-xs font-medium text-[#c4cfc3]"
                      >
                        {mode === "login"
                          ? "Username or Email"
                          : "Username / Email"}
                      </label>
                      <div className="relative">
                        {mode === "login" ? (
                          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c8e7b]" />
                        ) : (
                          <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c8e7b]" />
                        )}
                        <input
                          id="auth-identifier"
                          type={mode === "login" ? "text" : "email"}
                          required
                          autoComplete={
                            mode === "login" ? "username" : "email"
                          }
                          value={mode === "login" ? identifier : email}
                          onChange={(e) =>
                            mode === "login"
                              ? setIdentifier(e.target.value)
                              : setEmail(e.target.value)
                          }
                          placeholder="e.g., simvivor@gmail.com"
                          className={`torch-input w-full rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-[#f2efe9] placeholder:text-[#667866] ${identifierError ? "!border-red-500" : ""
                            }`}
                        />
                      </div>
                      {identifierError && (
                        <p className="mt-1 text-[11px] text-red-400">
                          {identifierError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="password"
                        className="mb-1.5 block text-xs font-medium text-[#c4cfc3]"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c8e7b]" />
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={6}
                          autoComplete={
                            mode === "login"
                              ? "current-password"
                              : "new-password"
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className={`torch-input w-full rounded-xl pl-9 pr-14 py-2.5 text-sm text-[#f2efe9] placeholder:text-[#667866] ${passwordError ? "!border-red-500" : ""
                            }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a7b5a6] hover:text-[#D49B2A] transition"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {passwordError && (
                        <p className="mt-1 text-[11px] text-red-400">
                          {passwordError}
                        </p>
                      )}
                    </div>

                    {mode === "signup" && (
                      <div>
                        <label
                          htmlFor="confirmPassword"
                          className="mb-1.5 block text-xs font-medium text-[#c4cfc3]"
                        >
                          Confirm Password
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c8e7b]" />
                          <input
                            id="confirmPassword"
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) =>
                              setConfirmPassword(e.target.value)
                            }
                            placeholder="••••••••••••"
                            className={`torch-input w-full rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-[#f2efe9] placeholder:text-[#667866] ${confirmPasswordError ? "!border-red-500" : ""
                              }`}
                          />
                        </div>
                        {confirmPasswordError && (
                          <p className="mt-1 text-[11px] text-red-400">
                            {confirmPasswordError}
                          </p>
                        )}
                      </div>
                    )}

                    {mode === "login" ? (
                      <div className="flex items-center justify-between text-xs pt-0.5">
                        <label className="inline-flex items-center gap-2 text-[#a7b5a6] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={keepSignedIn}
                            onChange={(e) =>
                              setKeepSignedIn(e.target.checked)
                            }
                            className="h-3.5 w-3.5 rounded border-[#4B724D] bg-[#0a120a] accent-[#C84B22]"
                          />
                          Keep me logged in
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setError(
                              "Local accounts are stored on-device. Create a new account if needed."
                            )
                          }
                          className="text-[#C84B22] hover:text-[#D49B2A] transition"
                        >
                          Forgot Password?
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center gap-2 text-xs text-[#a7b5a6] cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={agreedTerms}
                          onChange={(e) => setAgreedTerms(e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-[#4B724D] bg-[#0a120a] accent-[#C84B22]"
                        />
                        I agree to the local simulation rules and terms
                      </label>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-[#C84B22]/25 transition disabled:opacity-60"
                    >
                      {loading
                        ? mode === "login"
                          ? "Logging In..."
                          : "Creating Account..."
                        : mode === "login"
                          ? "Log In to Simulate"
                          : "Create Account"}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setUser({
                          id: "guest-preview",
                          username: "Guest",
                          email: "guest@simvivor.local",
                        })
                      }
                      className="inline-flex w-full items-center justify-center rounded-xl border border-[#4B724D]/50 bg-[#142214]/60 hover:bg-[#223A21]/60 px-4 py-2.5 text-xs font-medium text-[#c4cfc3] transition"
                    >
                      Continue as Guest (Preview)
                    </button>
                  </form>

                  <p className="mt-5 text-center text-xs text-[#a7b5a6]">
                    {mode === "login" ? (
                      <>
                        New to Simvivor?{" "}
                        <button
                          type="button"
                          onClick={() => switchMode("signup")}
                          className="font-medium text-[#C84B22] hover:text-[#D49B2A] transition"
                        >
                          Create an account / Sign Up
                        </button>
                      </>
                    ) : (
                      <>
                        Already have an account?{" "}
                        <button
                          type="button"
                          onClick={() => switchMode("login")}
                          className="font-medium text-[#C84B22] hover:text-[#D49B2A] transition"
                        >
                          Log In
                        </button>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
