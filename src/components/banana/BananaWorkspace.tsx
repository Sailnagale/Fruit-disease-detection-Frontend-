"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Scan,
  Layers,
  Camera,
  BarChart3,
  FileText,
} from "lucide-react";
import ImageInspector from "./ImageInspector";
import BatchInspector from "./BatchInspector";
import LiveCameraInspector from "./LiveCameraInspector";
import BananaDashboard from "./BananaDashboard";
import ReportsAnalytics from "./ReportsAnalytics";
import { InteractiveFruitCompanion } from "@/components/InteractiveFruitCompanion";

type BananaTab = "single" | "batch" | "live" | "dashboard" | "reports";

const tabs: Array<{ id: BananaTab; label: string; icon: typeof Scan }> = [
  { id: "single", label: "Single Inspect", icon: Scan },
  { id: "batch", label: "Batch Inspect", icon: Layers },
  { id: "live", label: "Webcam & Video", icon: Camera },
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "reports", label: "Reports & Export", icon: FileText },
];

export default function BananaWorkspace() {
  const [currentTab, setCurrentTab] = useState<BananaTab>("single");

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4 flex-1 flex flex-col space-y-6">
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4">
          <InteractiveFruitCompanion
            variant="banana"
            size="lg"
            hoverMessage="Peeling great! Click to flip 🍌"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              BananaAI
            </h1>
            <p className="text-xs text-muted-foreground">
              Hover or move your cursor — Banana watches & reacts!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-muted/60 p-1 rounded-xl border border-border">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileHover={{ y: -1, scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setCurrentTab(tab.id)}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "text-slate-950 font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="banana-active-tab"
                    className="absolute inset-0 rounded-lg bg-yellow-400 shadow-sm"
                    transition={{ type: "spring", stiffness: 500, damping: 32 }}
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div>
        {currentTab === "single" && <ImageInspector />}
        {currentTab === "batch" && <BatchInspector />}
        {currentTab === "live" && <LiveCameraInspector />}
        {currentTab === "dashboard" && <BananaDashboard />}
        {currentTab === "reports" && <ReportsAnalytics />}
      </div>
    </div>
  );
}
