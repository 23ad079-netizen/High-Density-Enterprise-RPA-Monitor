"use client";

import React, { createContext, useContext, useRef, useEffect } from "react";
import { StreamEngine } from "@/engine/StreamEngine";
import { QueueEngine } from "@/engine/QueueEngine";
import { SchedulerEngine } from "@/engine/SchedulerEngine";
import { RawStore } from "@/stores/RawStore";
import { ViewportStore } from "@/stores/ViewportStore";
import { GRID_CONFIG, QUEUE_CONFIG } from "@/constants/config";

import { AlertEngine } from "@/engine/AlertEngine";
import { DerivedStore } from "@/stores/DerivedStore";
import { PipelineController } from "@/engine/pipeline/PipelineController";
import { KPIStore } from "@/stores/KPIStore";
import { KPIAggregationEngine } from "@/engine/kpi/KPIAggregationEngine";
import { PlaybackController } from "@/controllers/PlaybackController";
import { WorkspaceController } from "@/controllers/WorkspaceController";

interface EngineContextType {
  streamEngine: StreamEngine;
  queueEngine: QueueEngine;
  schedulerEngine: SchedulerEngine;
  rawStore: RawStore;
  viewportStore: ViewportStore;
  alertEngine: AlertEngine;
  derivedStore: DerivedStore;
  pipelineController: PipelineController;
  kpiStore: KPIStore;
  kpiAggregationEngine: KPIAggregationEngine;
  playbackController: PlaybackController;
  workspaceController: WorkspaceController;
}

const EngineContext = createContext<EngineContextType | null>(null);

export const EngineProvider = ({ children }: { children: React.ReactNode }) => {
  const engines = useRef<EngineContextType | null>(null);

  if (!engines.current) {
    const playbackController = new PlaybackController();
    const workspaceController = new WorkspaceController();
    
    const queueEngine = new QueueEngine(QUEUE_CONFIG.MAX_BUFFER_SIZE);
    const rawStore = new RawStore(GRID_CONFIG.POOL_SIZE);
    const schedulerEngine = new SchedulerEngine(queueEngine, rawStore);
    const streamEngine = new StreamEngine(queueEngine);
    const alertEngine = new AlertEngine(rawStore, playbackController);
    const derivedStore = new DerivedStore();
    const viewportStore = new ViewportStore(derivedStore, playbackController);
    const pipelineController = new PipelineController(rawStore, derivedStore);
    
    // Phase 5-C: KPI Initialization
    const kpiStore = new KPIStore(playbackController);
    const kpiAggregationEngine = new KPIAggregationEngine(kpiStore, GRID_CONFIG.POOL_SIZE);

    engines.current = {
      queueEngine,
      rawStore,
      schedulerEngine,
      streamEngine,
      viewportStore,
      alertEngine,
      derivedStore,
      pipelineController,
      kpiStore,
      kpiAggregationEngine,
      playbackController,
      workspaceController,
    };
  }

  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current || !engines.current) return;
    hasInitialized.current = true;

    const { 
        streamEngine, rawStore, pipelineController, 
        kpiAggregationEngine, schedulerEngine 
    } = engines.current;

    // Explicit Initialization Sequence (Strict-Mode Safe)
    const initSequence = async () => {
      console.log("[BOOT] Starting explicit initialization sequence...");
      
      // 2. Load the initial dataset completely.
      const initialDataset = await streamEngine.loadInitialDataset();
      
      // 3. Populate RawStore.
      for (let i = 0; i < initialDataset.length; i++) {
        rawStore.insertOrUpdate(initialDataset[i]);
      }
      // Force internal buffer flush safely before steady-state starts
      if ((rawStore as any).pendingDelta && (rawStore as any).pendingDelta.length > 0) {
          (rawStore as any).pendingDelta.length = 0;
      }

      // 4. Initialize the Worker pipeline.
      pipelineController.initWorker();
      
      // Send initial data to worker manually to kick off sorting
      if ((pipelineController as any).worker) {
        (pipelineController as any).worker.postMessage({
            type: "UPDATE_RAW",
            payload: initialDataset
        });
        (pipelineController as any).requestPipelineRun();
      }

      // 5. Boot KPIAggregationEngine using the populated RawStore.
      const snapshot = rawStore.getSnapshot().filter(Boolean);
      kpiAggregationEngine.boot(snapshot, (id) => rawStore.getIndex(id)!);

      // 7. Register steady-state RawStore subscriptions.
      rawStore.subscribe((delta) => {
        kpiAggregationEngine.processDelta(delta, (id) => rawStore.getIndex(id)!);
      });

      // 8. Start SchedulerEngine.
      schedulerEngine.start();

      // 9. Enable the live telemetry stream.
      streamEngine.start();
    };

    // Execute exactly once on the client. Fire and forget.
    initSequence();
  }, []);

  return (
    <EngineContext.Provider value={engines.current}>
      {children}
    </EngineContext.Provider>
  );
};

export const useEngines = () => {
  const context = useContext(EngineContext);
  if (!context) {
    throw new Error("useEngines must be used within EngineProvider");
  }
  return context;
};
