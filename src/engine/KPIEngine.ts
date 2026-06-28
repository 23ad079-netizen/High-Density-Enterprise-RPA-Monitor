import { RawStore } from "@/stores/RawStore";
import { TelemetryRow } from "@/types/domain";

export interface KPISnapshot {
  streamedRows: number;
  activeRobots: number;
  annualSavings: number;
  metadata: {
    version: number;
    tickId: number;
    lastUpdatedTimestamp: number;
  };
}

type Listener = () => void;

/**
 * KPIEngine computes high-density O(changedRows) telemetry deltas.
 * Fully isolated from the React render tree until KPIStore.emit().
 */
export class KPIEngine {
  private rawStore: RawStore;
  private listeners: Set<Listener>;
  
  // Primitives for zero allocation cache
  private robotCache: Map<string, number>;
  private savingsCache: Map<string, number>;

  // Mutable state aggregates
  private streamedRows: number = 0;
  private activeRobots: number = 0;
  private annualSavings: number = 0;
  
  private version: number = 0;
  private tickId: number = 0;
  private lastUpdatedTimestamp: number = Date.now();
  
  // Cached snapshot object to maintain reference equality for React
  private currentSnapshot: KPISnapshot;

  constructor(rawStore: RawStore) {
    this.rawStore = rawStore;
    this.listeners = new Set();
    this.robotCache = new Map();
    this.savingsCache = new Map();

    this.currentSnapshot = this.buildSnapshot();
    
    // Observer pattern: Subscribe to RawStore deltas
    this.rawStore.subscribe((delta, changedCount) => {
      this.processDelta(delta, changedCount);
    });
  }

  private processDelta(delta: TelemetryRow[], changedCount: number): void {
    if (changedCount === 0) return;
    
    this.streamedRows += changedCount;
    this.tickId++;
    
    for (let i = 0; i < changedCount; i++) {
      const row = delta[i];
      const id = row.project_id || row.internal_uid;
      if (!id) continue;

      const newRobots = Number(row.robots_deployed) || 0;
      const newSavings = Number(row.annual_savings_usd) || 0;

      if (this.robotCache.has(id)) {
        const oldRobots = this.robotCache.get(id)!;
        const oldSavings = this.savingsCache.get(id)!;
        
        this.activeRobots += (newRobots - oldRobots);
        this.annualSavings += (newSavings - oldSavings);
      } else {
        this.activeRobots += newRobots;
        this.annualSavings += newSavings;
      }
      
      // Update primitive caches (Zero allocations)
      this.robotCache.set(id, newRobots);
      this.savingsCache.set(id, newSavings);
    }
    
    this.version++;
    this.lastUpdatedTimestamp = Date.now();
    this.currentSnapshot = this.buildSnapshot();
    
    this.emit();
  }

  private buildSnapshot(): KPISnapshot {
    return {
      streamedRows: this.streamedRows,
      activeRobots: this.activeRobots,
      annualSavings: this.annualSavings,
      metadata: {
        version: this.version,
        tickId: this.tickId,
        lastUpdatedTimestamp: this.lastUpdatedTimestamp,
      }
    };
  }

  private emit(): void {
    this.listeners.forEach(l => l());
  }

  // Public KPIStore Interface for React useSyncExternalStore
  public store = {
    subscribe: (listener: Listener) => {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    },
    getSnapshot: () => this.currentSnapshot
  };
}
