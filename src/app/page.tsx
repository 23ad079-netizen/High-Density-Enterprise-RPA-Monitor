"use client";

import React from "react";
import { EngineProvider } from "@/providers/EngineProvider";
import { KPIProvider } from "@/providers/KPIProvider";
import { KPIDashboard } from "@/components/dashboard/KPIDashboard";
import { PlaybackControls } from "@/components/dashboard/PlaybackControls";
import { GridPanel } from "@/components/grid/GridPanel";
import { WorkspaceControls } from "@/components/workspace/WorkspaceControls";
import { useEngines } from "@/providers/EngineProvider";
import { useSyncExternalStore } from "react";

const WorkspaceLayoutManager = () => {
  const { workspaceController } = useEngines();
  const layout = useSyncExternalStore(
    workspaceController.subscribe,
    workspaceController.getSnapshot,
    workspaceController.getServerSnapshot
  );

  return (
    <>
      <WorkspaceControls />
      {layout.playbackVisible && <PlaybackControls />}
      {layout.dashboardVisible && <KPIDashboard />}
      <GridPanel />
    </>
  );
};

export default function HomePage() {
  return (
    <EngineProvider>
      <KPIProvider>
        <main className="min-h-screen bg-black p-6">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              Enterprise RPA Control Terminal
            </h1>
            <p className="text-slate-400 mt-2 text-sm">
              Real-time telemetry and orchestration.
            </p>
          </header>
          
          <WorkspaceLayoutManager />
          
        </main>
      </KPIProvider>
    </EngineProvider>
  );
}
