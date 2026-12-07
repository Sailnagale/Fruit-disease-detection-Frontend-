"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Crown,
  Settings,
} from "lucide-react";
import {
  useAuthSession,
  setStoredAuthUser,
  type AuthUser,
} from "@/lib/auth";
import {
  FruitLoginSquad,
  type FruitMood,
} from "@/components/auth/FruitLoginSquad";

type AuthMode = "login" | "register";
type ActiveField = "none" | "username" | "password";
type LoginOutcome = "none" | "error" | "success";

const API_URL =
  process.env.NEXT_PUBLIC_BANANA_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

const OFFLINE_ACCOUNTS_KEY = "guava_demo_offline_accounts";

type OfflineAccount = {
  email: string;
  password: string;
  full_name: string;
  role: "user" | "admin";
};

function getOfflineAccounts(): Record<string, OfflineAccount> {
  const defaults: Record<string, OfflineAccount> = {
    "operator@guava-ai.com": {
      email: "operator@guava-ai.com",
      password: "guava123",
      full_name: "Demo Operator",
      role: "user",
    },
  };
  if (typeof window === "undefined") return defaults;
  try {
    const raw = localStorage.getItem(OFFLINE_ACCOUNTS_KEY);
    const saved = raw ? (JSON.parse(raw) as Record<string, OfflineAccount>) : {};
    return { ...defaults, ...saved };
  } catch {
    return defaults;
  }
}

function saveOfflineAccount(acc: OfflineAccount) {
  if (typeof window === "undefined") return;
  try {
    const existing = getOfflineAccounts();
    existing[acc.email.toLowerCase()] = acc;
    localStorage.setItem(OFFLINE_ACCOUNTS_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage quota errors
  }
}

export default function AuthPage() {
  const {
    mounted,
    user: currentUser,
    subscription: activeSubscription,
  } = useAuthSession();

  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("mode") === "register"
    ) {
      return "register";
    }
    return "login";
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeField, setActiveField] = useState<ActiveField>("none");
  const [loginOutcome, setLoginOutcome] = useState<LoginOutcome>("none");
  const [keystrokeTick, setKeystrokeTick] = useState(0);

  // Determine the animated Fruit Squad's real-time mood
  const fruitMood: FruitMood = (() => {
    if (loginOutcome === "success" || (currentUser && loginOutcome !== "error")) {
      return "success";
    }
    if (loginOutcome === "error") {
      return "error";
    }
    if (activeField === "password") {
      return "typing_password";
    }
    if (activeField === "username") {
      return "typing_username";
    }
    return "idle";
  })();

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setLoginOutcome("none");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError("Please enter both email and password.");
      setLoginOutcome("error");
      return;
    }

    setAuthLoading(true);
    const endpoint =
      authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    const payload =
      authMode === "login"
        ? { email: trimmedEmail, password }
        : {
            email: trimmedEmail,
            password,
            full_name: fullName.trim() || trimmedEmail.split("@")[0],
            role,
          };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Invalid email or password.");
      }

      const user: AuthUser = {
        email: data.email,
        full_name: data.full_name || data.email.split("@")[0],
        role: data.role || "user",
        access_token: data.access_token,
        isDemoOffline: false,
      };
      setStoredAuthUser(user);
      setLoginOutcome("success");
      setActiveField("none");
      setAuthNotice("Authenticated with FastAPI JWT session.");
    } catch (err: unknown) {
      // Distinguish HTTP auth error from unreachable backend server
      if (err instanceof TypeError) {
        const accounts = getOfflineAccounts();
        const key = trimmedEmail.toLowerCase();

        if (authMode === "register") {
          const newAcc: OfflineAccount = {
            email: trimmedEmail,
            password,
            full_name: fullName.trim() || trimmedEmail.split("@")[0],
            role,
          };
          saveOfflineAccount(newAcc);
          setStoredAuthUser({
            email: newAcc.email,
            full_name: newAcc.full_name,
            role: newAcc.role,
            access_token: `demo-offline-token-${Date.now()}`,
            isDemoOffline: true,
          });
          setLoginOutcome("success");
          setActiveField("none");
          setAuthNotice("Account created in Demo Offline mode.");
        } else {
          const matched = accounts[key];
          if (!matched || matched.password !== password) {
            setAuthError(
              "Incorrect email or password. (Offline demo: try operator@guava-ai.com / guava123)"
            );
            setLoginOutcome("error");
          } else {
            setStoredAuthUser({
              email: matched.email,
              full_name: matched.full_name,
              role: matched.role,
              access_token: `demo-offline-token-${Date.now()}`,
              isDemoOffline: true,
            });
            setLoginOutcome("success");
            setActiveField("none");
            setAuthNotice("Signed in using local Demo Offline session.");
          }
        }
      } else {
        setAuthError(
          err instanceof Error ? err.message : "Invalid email or password."
        );
        setLoginOutcome("error");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleInstantDemoSignIn = () => {
    setAuthError(null);
    const demoUser: AuthUser = {
      email: "operator@guava-ai.com",
      full_name: "Demo Operator",
      role: "user",
      access_token: `demo-token-${Date.now()}`,
      isDemoOffline: true,
    };
    setStoredAuthUser(demoUser);
    setLoginOutcome("success");
    setActiveField("none");
    setAuthNotice("Signed in with Instant Demo Account.");
  };

  const handleSignOut = () => {
    setStoredAuthUser(null);
    setAuthNotice(null);
    setAuthError(null);
    setLoginOutcome("none");
    setActiveField("none");
    setPassword("");
  };

  if (!mounted) return null;

  return (
    <div className="container max-w-6xl mx-auto py-8 md:py-12 px-4 flex-1 flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* LEFT SIDE: Animated Fruit Characters (Pomegranate, Grapes, Banana, Guava on right) */}
        <motion.div
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-7 flex flex-col"
        >
          <FruitLoginSquad
            mood={fruitMood}
            showPassword={showPassword}
            keystrokeTick={keystrokeTick}
            usernameLength={email.length}
          />
        </motion.div>

        {/* RIGHT SIDE: Modern Playful Login / Register Form */}
        <motion.div
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="lg:col-span-5 flex flex-col justify-center"
        >
          {!currentUser ? (
            <Card className="shadow-lg border-border/80 rounded-3xl overflow-hidden">
              <CardHeader className="pb-4 space-y-4">
                <div className="space-y-1">
                  <CardTitle className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <Lock className="h-4 w-4" />
                    </span>
                    <span>
                      {authMode === "login" ? "Welcome Back" : "Join the Squad"}
                    </span>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Sign in to access your fruit grading workspace and billing
                    settings.
                  </p>
                </div>

                {/* Sign In / Create Account Switcher */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-muted border">
                  {(["login", "register"] as AuthMode[]).map((mode) => {
                    const isActive = authMode === mode;
                    return (
                      <motion.button
                        key={mode}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setAuthMode(mode);
                          setAuthError(null);
                          setLoginOutcome("none");
                        }}
                        className={`relative py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="auth-mode-pill"
                            className="absolute inset-0 rounded-lg bg-background shadow-sm border"
                            transition={{
                              type: "spring",
                              stiffness: 500,
                              damping: 32,
                            }}
                          />
                        )}
                        <span className="relative z-10">
                          {mode === "login" ? "Sign In" : "Create Account"}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  <AnimatePresence initial={false}>
                    {authMode === "register" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-3.5 overflow-hidden"
                      >
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Full Name
                          </label>
                          <div className="relative">
                            <UserIcon className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={fullName}
                              onFocus={() => {
                                setActiveField("username");
                                setLoginOutcome("none");
                              }}
                              onBlur={() => setActiveField("none")}
                              onChange={(e) => {
                                setFullName(e.target.value);
                                setKeystrokeTick((t) => t + 1);
                              }}
                              placeholder="Aarav Patel"
                              className="w-full h-11 pl-9 pr-3 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Account Role
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {(["user", "admin"] as const).map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setRole(r)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                                  role === r
                                    ? "border-primary bg-primary/10 text-primary font-semibold"
                                    : "bg-background text-muted-foreground hover:bg-muted/50"
                                }`}
                              >
                                {r === "user" ? "Operator (User)" : "Admin"}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Username / Email Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Username / Email
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onFocus={() => {
                          setActiveField("username");
                          setLoginOutcome("none");
                        }}
                        onBlur={() => setActiveField("none")}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setAuthError(null);
                          setLoginOutcome("none");
                          setKeystrokeTick((t) => t + 1);
                        }}
                        placeholder="operator@guava-ai.com"
                        className="w-full h-11 pl-9 pr-3 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onFocus={() => {
                          setActiveField("password");
                          setLoginOutcome("none");
                        }}
                        onBlur={() => setActiveField("none")}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setAuthError(null);
                          setLoginOutcome("none");
                          setKeystrokeTick((t) => t + 1);
                        }}
                        placeholder="••••••••"
                        className="w-full h-11 pl-9 pr-10 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label="Toggle password visibility"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-3 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive text-xs flex items-center gap-2"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{authError}</span>
                    </motion.div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full h-11 rounded-xl font-semibold"
                    disabled={authLoading}
                  >
                    {authLoading ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Authenticating...
                      </>
                    ) : authMode === "login" ? (
                      "Sign In"
                    ) : (
                      "Create Account"
                    )}
                  </Button>
                </form>

                {/* Demo Credentials Hint */}
                <div className="rounded-xl border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground flex items-center justify-between gap-2">
                  <span>
                    Demo: <code className="font-mono">operator@guava-ai.com</code>{" "}
                    / <code className="font-mono">guava123</code>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setEmail("operator@guava-ai.com");
                      setPassword("guava123");
                      setAuthError(null);
                      setLoginOutcome("none");
                    }}
                    className="font-semibold text-primary hover:underline cursor-pointer shrink-0"
                  >
                    Autofill
                  </button>
                </div>

                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-[11px] uppercase">
                    <span className="bg-card px-2 text-muted-foreground">
                      Quick Demo Access
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-10 rounded-xl"
                  onClick={handleInstantDemoSignIn}
                >
                  <Sparkles className="mr-2 h-4 w-4 text-primary" />
                  Instant Demo Sign-In
                </Button>
              </CardContent>
            </Card>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Card className="shadow-lg border-emerald-500/40 rounded-3xl">
                <CardContent className="p-6 sm:p-7 space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center font-bold text-lg">
                        {currentUser.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">
                          {currentUser.full_name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {currentUser.email}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full border bg-primary/10 text-primary border-primary/25">
                      {currentUser.role}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      {authNotice || "You are signed in! The fruit squad is celebrating."}
                    </span>
                  </div>

                  <div className="rounded-xl border bg-muted/40 p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Active Plan</span>
                      <span className="font-semibold flex items-center gap-1 text-primary">
                        <Crown className="h-3.5 w-3.5" />
                        {activeSubscription
                          ? activeSubscription.planName
                          : "Free / Not Activated"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Session Mode</span>
                      <span className="font-mono text-[11px]">
                        {currentUser.isDemoOffline
                          ? "Demo Offline"
                          : "FastAPI JWT"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Link href="/settings">
                      <Button variant="outline" className="w-full rounded-xl">
                        <Settings className="mr-2 h-4 w-4" />
                        Settings & Payment
                      </Button>
                    </Link>
                    <Link href="/analyze">
                      <Button className="w-full rounded-xl">
                        Analyze Fruit
                        <ArrowRight className="ml-1.5 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>

                  <Button
                    variant="ghost"
                    onClick={handleSignOut}
                    className="w-full text-muted-foreground hover:text-destructive rounded-xl"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
