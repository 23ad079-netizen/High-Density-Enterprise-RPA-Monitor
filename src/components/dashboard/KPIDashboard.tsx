"use client";

import React, { useSyncExternalStore } from "react";
import { useEngines } from "@/providers/EngineProvider";
import { formattingEngine } from "@/engine/FormattingEngine";
import { KPICard } from "./KPICard";

export const KPIDashboard = () => {
  const { kpiStore } = useEngines();
  
  const snapshot = useSyncExternalStore(
    kpiStore.subscribe,
    kpiStore.getSnapshot,
    kpiStore.getSnapshot
  );

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
      <KPICard title="Total Projects" value={formattingEngine.format(snapshot.totalProjects, "integer").formatted} />
      <KPICard title="Running" value={formattingEngine.format(snapshot.runningProjects, "integer").formatted} />
      <KPICard title="Completed" value={formattingEngine.format(snapshot.completedProjects, "integer").formatted} />
      <KPICard title="Failed" value={formattingEngine.format(snapshot.failedProjects, "integer").formatted} />
      <KPICard title="Queue Depth" value={formattingEngine.format(snapshot.queueDepth, "integer").formatted} />
      <KPICard title="Active Robots" value={formattingEngine.format(snapshot.activeRobots, "integer").formatted} />
      
      <KPICard title="Total Budget" value={formattingEngine.format(snapshot.totalBudget, "currency").formatted} />
      <KPICard title="Total Savings" value={formattingEngine.format(snapshot.totalSavings, "currency").formatted} />
      <KPICard title="Average ROI" value={formattingEngine.format(snapshot.averageROI, "percent").formatted} />
      <KPICard title="Success Rate" value={formattingEngine.format(snapshot.successRate, "percent").formatted} />
      
      <KPICard title="Avg Process Time" value={`${formattingEngine.format(snapshot.averageProcessingTime, "integer").formatted} ms`} />
    </div>
  );
};
