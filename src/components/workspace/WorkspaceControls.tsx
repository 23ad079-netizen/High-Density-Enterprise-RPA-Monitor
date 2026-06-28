import React, { useSyncExternalStore } from "react";
import { useEngines } from "@/providers/EngineProvider";

export const WorkspaceControls = () => {
  const { workspaceController } = useEngines();

  const snapshot = useSyncExternalStore(
    workspaceController.subscribe,
    workspaceController.getSnapshot,
    workspaceController.getServerSnapshot
  );

  return (
    <div className="mb-6 bg-slate-900 border border-slate-800 rounded-lg p-4 shadow-sm">
      <h2 className="text-lg font-semibold text-white">Workspace Layout</h2>
      <p className="text-sm text-slate-400 mb-4">Choose which workspace panels are visible.</p>
      
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 cursor-pointer group">
          <input 
            type="checkbox" 
            checked={snapshot.dashboardVisible}
            onChange={workspaceController.toggleDashboard}
            className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
          />
          <span className="text-sm text-slate-300 group-hover:text-white transition-colors">Dashboard</span>
        </label>
        
        <label className="flex items-center gap-2 cursor-pointer group">
          <input 
            type="checkbox" 
            checked={snapshot.playbackVisible}
            onChange={workspaceController.togglePlayback}
            className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
          />
          <span className="text-sm text-slate-300 group-hover:text-white transition-colors">Playback Controls</span>
        </label>
        
        <label className="flex items-center gap-2 cursor-pointer group">
          <input 
            type="checkbox" 
            checked={snapshot.toolbarVisible}
            onChange={workspaceController.toggleToolbar}
            className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
          />
          <span className="text-sm text-slate-300 group-hover:text-white transition-colors">Toolbar</span>
        </label>
        
        <label className="flex items-center gap-2 cursor-pointer group">
          <input 
            type="checkbox" 
            checked={snapshot.gridVisible}
            onChange={workspaceController.toggleGrid}
            className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
          />
          <span className="text-sm text-slate-300 group-hover:text-white transition-colors">Virtual Grid</span>
        </label>
      </div>
    </div>
  );
};
