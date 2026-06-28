import React, { useSyncExternalStore } from "react";
import { useEngines } from "@/providers/EngineProvider";

export function PlaybackControls() {
  const { playbackController } = useEngines();

  const snapshot = useSyncExternalStore(
    playbackController.subscribe,
    playbackController.getSnapshot,
    playbackController.getSnapshot
  );

  return (
    <div className="flex space-x-4 mb-4">
      <button
        onClick={() => playbackController.pause()}
        disabled={snapshot.paused}
        className={`px-4 py-2 rounded font-semibold transition-colors ${
          snapshot.paused
            ? "bg-slate-700 text-white cursor-not-allowed"
            : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white"
        }`}
      >
        Pause
      </button>
      
      <button
        onClick={() => playbackController.resume()}
        disabled={!snapshot.paused}
        className={`px-4 py-2 rounded font-semibold transition-colors ${
          !snapshot.paused
            ? "bg-slate-700 text-white cursor-not-allowed"
            : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white"
        }`}
      >
        Play
      </button>
    </div>
  );
}
