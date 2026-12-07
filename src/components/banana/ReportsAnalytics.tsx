"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Download,
  BarChart2,
  ShieldCheck,
  Users,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { bananaApiUrl } from "./api";
import type {
  DefectFrequencyItem,
  InspectionListItem,
  BananaUser,
  AdminUserItem,
} from "./types";

export default function ReportsAnalytics() {
  const [defectsData, setDefectsData] = useState<DefectFrequencyItem[]>([]);
  const [inspections, setInspections] = useState<InspectionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<BananaUser | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const savedUser = localStorage.getItem("banana_user");
      return savedUser ? (JSON.parse(savedUser) as BananaUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return localStorage.getItem("banana_token") || "";
    } catch {
      return "";
    }
  });
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authMsg, setAuthMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [adminUsers, setAdminUsers] = useState<AdminUserItem[]>([]);

  const loadReportsData = useCallback(async () => {
    const [defectRes, inspRes] = await Promise.all([
      fetch(bananaApiUrl("/api/reports/analytics/defects")),
      fetch(bananaApiUrl("/api/inspections?limit=25")),
    ]);

    const nextDefects = defectRes.ok
      ? ((await defectRes.json()).defect_frequencies as DefectFrequencyItem[]) || []
      : null;
    const nextInspections = inspRes.ok
      ? ((await inspRes.json()).items as InspectionListItem[]) || []
      : null;

    return { nextDefects, nextInspections };
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { nextDefects, nextInspections } = await loadReportsData();
      if (nextDefects) setDefectsData(nextDefects);
      if (nextInspections) setInspections(nextInspections);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch reports");
    } finally {
      setLoading(false);
    }
  }, [loadReportsData]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { nextDefects, nextInspections } = await loadReportsData();
        if (!cancelled) {
          if (nextDefects) setDefectsData(nextDefects);
          if (nextInspections) setInspections(nextInspections);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to fetch reports");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadReportsData]);

  useEffect(() => {
    if (!token || currentUser?.role !== "admin") return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(bananaApiUrl("/api/admin/users"), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && !cancelled) {
          const users: AdminUserItem[] = await res.json();
          setAdminUsers(users);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser, token]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const endpoint =
      authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    const payload = {
      email: emailInput,
      password: passwordInput,
      role: emailInput.includes("admin") ? "admin" : "user",
    };

    try {
      const res = await fetch(bananaApiUrl(endpoint), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || "Auth failed");
      }

      const data = await res.json();
      setToken(data.access_token);
      localStorage.setItem("banana_token", data.access_token);

      const userObj: BananaUser = {
        email: data.email,
        role: data.role,
        full_name: data.full_name,
      };
      setCurrentUser(userObj);
      localStorage.setItem("banana_user", JSON.stringify(userObj));
      setAuthMsg({
        type: "success",
        text: `Welcome ${data.email} (${String(data.role).toUpperCase()})`,
      });
    } catch (err) {
      setAuthMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Authentication error",
      });
    }
  };

  const handleLogout = () => {
    setToken("");
    setCurrentUser(null);
    localStorage.removeItem("banana_token");
    localStorage.removeItem("banana_user");
    setAdminUsers([]);
    setAuthMsg(null);
  };

  const loginDemo = async (role: "user" | "admin") => {
    const demoEmail = role === "admin" ? "admin@banana.ai" : "inspector@banana.ai";
    setEmailInput(demoEmail);
    setPasswordInput("BananaPass123!");

    try {
      let res = await fetch(bananaApiUrl("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: "BananaPass123!" }),
      });
      if (!res.ok) {
        res = await fetch(bananaApiUrl("/api/auth/register"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: demoEmail,
            password: "BananaPass123!",
            full_name: role === "admin" ? "Lead Admin" : "Quality Inspector",
            role,
          }),
        });
      }
      if (res.ok) {
        const data = await res.json();
        setToken(data.access_token);
        localStorage.setItem("banana_token", data.access_token);
        const userObj: BananaUser = {
          email: data.email,
          role: data.role,
          full_name: data.full_name,
        };
        setCurrentUser(userObj);
        localStorage.setItem("banana_user", JSON.stringify(userObj));
        setAuthMsg({
          type: "success",
          text: `Logged in as ${data.email} (${data.role})`,
        });
      }
    } catch (err) {
      setAuthMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Demo login failed",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <FileText className="w-5 h-5 text-yellow-500" />
              Inspection Reports & Advanced Analytics
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Generate ReportLab PDF quality certificates, export raw CSV data, and monitor defect frequencies.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={bananaApiUrl("/api/reports/export/csv")}
              download
              className="px-3.5 py-2 text-xs rounded-lg border border-border bg-background hover:bg-muted font-semibold flex items-center gap-1.5 shadow-sm text-foreground transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Export All CSV
            </a>
            <button
              type="button"
              onClick={fetchData}
              className="p-2 rounded-lg border border-border text-muted-foreground hover:bg-muted transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
        {error && (
          <div className="mt-3 text-xs text-rose-600 dark:text-rose-400">{error}</div>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-foreground mb-1 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-yellow-500" />
          Defect Frequency Distribution
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Occurrences of specific defect categories (black spots, bruises, cuts, fungal damage, deformation).
        </p>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={defectsData}>
              <XAxis dataKey="defect" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-border flex-wrap gap-3">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-yellow-500" />
              Account & Role Access Control (JWT)
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Secure role-based access for inspectors and administrators.
            </p>
          </div>

          {currentUser ? (
            <div className="flex items-center gap-3">
              <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-yellow-400/20 text-yellow-700 dark:text-yellow-400 uppercase">
                {currentUser.role}
              </span>
              <span className="text-xs font-medium text-foreground">
                {currentUser.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1 text-xs rounded-lg border border-border hover:bg-muted text-muted-foreground transition-colors"
              >
                Log Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loginDemo("user")}
                className="px-2.5 py-1 text-xs rounded-lg bg-muted text-foreground font-medium hover:bg-muted/80"
              >
                Demo User Login
              </button>
              <button
                type="button"
                onClick={() => loginDemo("admin")}
                className="px-2.5 py-1 text-xs rounded-lg bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-bold"
              >
                Demo Admin Login
              </button>
            </div>
          )}
        </div>

        {!currentUser && (
          <form onSubmit={handleAuthSubmit} className="mt-4 flex flex-wrap gap-3 items-center">
            <input
              type="email"
              placeholder="Email address"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-border bg-muted/40 focus:outline-none focus:ring-2 focus:ring-yellow-400 w-56"
            />
            <input
              type="password"
              placeholder="Password"
              required
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-border bg-muted/40 focus:outline-none focus:ring-2 focus:ring-yellow-400 w-44"
            />
            <button
              type="submit"
              className="px-4 py-1.5 text-xs rounded-lg bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-bold shadow-sm"
            >
              {authMode === "login" ? "Sign In" : "Register"}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
              className="text-xs text-muted-foreground hover:text-foreground underline"
            >
              {authMode === "login" ? "Need an account? Register" : "Have an account? Sign in"}
            </button>
          </form>
        )}

        {authMsg && (
          <div
            className={`mt-3 p-2.5 rounded-lg text-xs flex items-center gap-2 ${
              authMsg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200"
            }`}
          >
            {authMsg.type === "success" ? (
              <CheckCircle className="w-3.5 h-3.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5" />
            )}
            <span>{authMsg.text}</span>
          </div>
        )}

        {currentUser?.role === "admin" && adminUsers.length > 0 && (
          <div className="mt-5 pt-4 border-t border-border">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-2">
              <Users className="w-3.5 h-3.5 text-yellow-500" />
              Admin Portal: Registered Platform Users ({adminUsers.length})
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] text-muted-foreground uppercase">
                  <tr>
                    <th className="py-1.5 px-2">ID</th>
                    <th className="py-1.5 px-2">Email</th>
                    <th className="py-1.5 px-2">Name</th>
                    <th className="py-1.5 px-2">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[11px]">
                  {adminUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-1.5 px-2 font-mono">#{u.id}</td>
                      <td className="py-1.5 px-2 font-medium">{u.email}</td>
                      <td className="py-1.5 px-2 text-muted-foreground">
                        {u.full_name || "-"}
                      </td>
                      <td className="py-1.5 px-2 font-semibold uppercase text-yellow-600 dark:text-yellow-400">
                        {u.role}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-foreground mb-4 flex items-center justify-between">
          <span>Inspection Reports Repository</span>
          <span className="text-xs font-normal text-muted-foreground">
            PDF Certificate Generation
          </span>
        </h3>

        {inspections.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No inspection reports found. Run an inspection to generate reports.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="py-2.5 px-3">Inspection ID</th>
                  <th className="py-2.5 px-3">Source / File</th>
                  <th className="py-2.5 px-3">Banana Count</th>
                  <th className="py-2.5 px-3">Grades</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {inspections.map((insp) => (
                  <tr key={insp.id} className="hover:bg-muted/30">
                    <td className="py-2.5 px-3 font-mono font-medium text-foreground">
                      {insp.id.substring(0, 8)}...
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-foreground">{insp.filename}</div>
                      <div className="text-[10px] uppercase text-muted-foreground">
                        {insp.source_type}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-bold">{insp.banana_count}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex gap-1 text-[10px] font-semibold">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          A: {insp.grades_summary.A}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          B: {insp.grades_summary.B}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                          C: {insp.grades_summary.C}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <a
                        href={bananaApiUrl(`/api/reports/${insp.id}/pdf`)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-yellow-400/20 hover:bg-yellow-400/30 text-yellow-800 dark:text-yellow-300 font-semibold text-[11px] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF Certificate
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
