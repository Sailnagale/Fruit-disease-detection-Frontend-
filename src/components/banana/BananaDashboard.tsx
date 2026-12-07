"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  BarChart3,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
} from "lucide-react";
import { bananaApiUrl } from "./api";
import type { DashboardStats } from "./types";

const QUALITY_COLORS = {
  good: "#22c55e",
  damaged: "#f97316",
  rotten: "#ef4444",
};

export default function BananaDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(bananaApiUrl("/api/dashboard/stats"));
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data: DashboardStats = await res.json();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch dashboard stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(bananaApiUrl("/api/dashboard/stats"));
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const data: DashboardStats = await res.json();
        if (!cancelled) {
          setStats(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to fetch dashboard stats"
          );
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
  }, []);

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-2xl p-16 text-center shadow-sm">
        <RefreshCw className="w-8 h-8 text-yellow-500 animate-spin mx-auto mb-3" />
        <p className="text-sm font-semibold text-foreground">
          Aggregating Banana Intelligence & Analytics...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl p-6 text-rose-700 dark:text-rose-300">
        <p className="font-semibold text-sm">Failed to load dashboard metrics: {error}</p>
        <button
          type="button"
          onClick={fetchStats}
          className="mt-3 px-3 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg transition-colors"
        >
          Retry Fetch
        </button>
      </div>
    );
  }

  const qualityPieData = [
    { name: "Good Quality", value: stats?.quality?.good || 0, color: QUALITY_COLORS.good },
    { name: "Damaged", value: stats?.quality?.damaged || 0, color: QUALITY_COLORS.damaged },
    { name: "Rotten", value: stats?.quality?.rotten || 0, color: QUALITY_COLORS.rotten },
  ].filter((d) => d.value > 0);

  const ripenessBarData = [
    { name: "Unripe (Green)", count: stats?.ripeness?.unripe || 0 },
    { name: "Ripe (Golden)", count: stats?.ripeness?.ripe || 0 },
    { name: "Overripe (Spotted)", count: stats?.ripeness?.overripe || 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-2">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-yellow-500" />
            Quality & Operations Dashboard
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time batch metrics, ripeness distributions, defect rates, and grading compliance.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchStats}
          className="px-3 py-1.5 text-xs rounded-lg border border-border bg-card text-foreground hover:bg-muted font-medium flex items-center gap-1.5 shadow-sm transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Stats
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Total Bananas</span>
            <span aria-hidden="true">🍌</span>
          </div>
          <div className="text-2xl font-bold text-foreground mt-2">
            {stats?.totals?.bananas?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            Across {stats?.totals?.inspections || 0} inspection events
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Grade A (Premium)</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
            {stats?.grades?.A?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            {stats?.grades?.distribution?.A_pct || 0}% of inventory
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-yellow-500">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Grade B (Commercial)</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-500 dark:text-amber-400 mt-2">
            {stats?.grades?.B?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            {stats?.grades?.distribution?.B_pct || 0}% of inventory
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-rose-500">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Grade C (Reject)</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-500 dark:text-rose-400 mt-2">
            {stats?.grades?.C?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            {stats?.grades?.distribution?.C_pct || 0}% of inventory
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="bg-card border border-border rounded-lg p-3 text-center">
          <span className="text-[11px] text-muted-foreground font-medium">Good Quality</span>
          <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {stats?.quality?.good || 0}
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 text-center">
          <span className="text-[11px] text-muted-foreground font-medium">Damaged</span>
          <div className="text-lg font-bold text-orange-500 mt-0.5">
            {stats?.quality?.damaged || 0}
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 text-center">
          <span className="text-[11px] text-muted-foreground font-medium">Rotten</span>
          <div className="text-lg font-bold text-rose-600 mt-0.5">
            {stats?.quality?.rotten || 0}
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 text-center">
          <span className="text-[11px] text-muted-foreground font-medium">Unripe</span>
          <div className="text-lg font-bold text-lime-600 dark:text-lime-400 mt-0.5">
            {stats?.ripeness?.unripe || 0}
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 text-center">
          <span className="text-[11px] text-muted-foreground font-medium">Ripe</span>
          <div className="text-lg font-bold text-yellow-500 mt-0.5">
            {stats?.ripeness?.ripe || 0}
          </div>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 text-center">
          <span className="text-[11px] text-muted-foreground font-medium">Overripe</span>
          <div className="text-lg font-bold text-amber-700 dark:text-amber-400 mt-0.5">
            {stats?.ripeness?.overripe || 0}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-foreground mb-4 flex items-center justify-between">
            <span>Quality Distribution</span>
            <span className="text-xs font-normal text-muted-foreground">
              Pulp & peel condition
            </span>
          </h3>
          <div className="h-64">
            {qualityPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={qualityPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                  >
                    {qualityPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No inspection data recorded yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-foreground mb-4 flex items-center justify-between">
            <span>Ripeness Stages</span>
            <span className="text-xs font-normal text-muted-foreground">
              HSV color categorization
            </span>
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ripenessBarData}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#eab308" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            Recent Inspections Log
          </h3>
          <span className="text-xs text-muted-foreground">
            Last {stats?.recent_history?.length || 0} inspections
          </span>
        </div>

        {!stats?.recent_history || stats.recent_history.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No inspection history available. Run an inspection from the Single Inspect tab.
          </div>
        ) : (
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="py-2.5 px-3">ID / File</th>
                  <th className="py-2.5 px-3">Source</th>
                  <th className="py-2.5 px-3">Count</th>
                  <th className="py-2.5 px-3">Grades</th>
                  <th className="py-2.5 px-3">Quality</th>
                  <th className="py-2.5 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.recent_history.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-medium text-foreground">
                      <div>{row.filename}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {row.id.substring(0, 8)}...
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium uppercase text-[10px]">
                        {row.source_type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-foreground">
                      {row.banana_count}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold text-[10px]">
                          A: {row.grades.A}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold text-[10px]">
                          B: {row.grades.B}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-semibold text-[10px]">
                          C: {row.grades.C}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground">
                      {row.quality.good} good / {row.quality.damaged} dam /{" "}
                      {row.quality.rotten} rot
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground">
                      {row.created_at
                        ? new Date(row.created_at).toLocaleDateString()
                        : "-"}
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
