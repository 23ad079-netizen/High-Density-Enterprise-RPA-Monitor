"use client";

import React, { createContext, useContext, useRef } from "react";
import { useEngines } from "@/providers/EngineProvider";
import { KPIEngine } from "@/engine/KPIEngine";

const KPIContext = createContext<KPIEngine | null>(null);

export const KPIProvider = ({ children }: { children: React.ReactNode }) => {
  const { rawStore } = useEngines();
  const kpiEngineRef = useRef<KPIEngine | null>(null);

  if (!kpiEngineRef.current) {
    kpiEngineRef.current = new KPIEngine(rawStore);
  }

  return (
    <KPIContext.Provider value={kpiEngineRef.current}>
      {children}
    </KPIContext.Provider>
  );
};

export const useKPIEngine = () => {
  const context = useContext(KPIContext);
  if (!context) {
    throw new Error("useKPIEngine must be used within KPIProvider");
  }
  return context;
};
