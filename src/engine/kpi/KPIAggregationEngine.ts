import { KPISnapshot, KPIStore } from "@/stores/KPIStore";
import { TelemetryRow } from "@/types/domain";
import { NumberSanitizer } from "@/engine/formatting/NumberSanitizer";

const STATUS_UNKNOWN = 0;
const STATUS_RUNNING = 1;
const STATUS_FAILED = 2;
const STATUS_COMPLETED = 3;

function parseStatus(status: any): number {
  if (typeof status !== "string") return STATUS_UNKNOWN;
  switch (status.toLowerCase()) {
    case "running": 
    case "active": return STATUS_RUNNING;
    case "failed": return STATUS_FAILED;
    case "completed": return STATUS_COMPLETED;
    default: return STATUS_UNKNOWN;
  }
}

function sanitize(val: any): number {
  const num = NumberSanitizer.sanitize(val);
  return typeof num === "number" ? num : 0;
}

export class KPIAggregationEngine {
  private kpiStore: KPIStore;
  
  // Shadow State (Strictly Typed Arrays)
  private budgetShadow: Float64Array;
  private roiShadow: Float64Array;
  private procTimeShadow: Float64Array;
  private savingsShadow: Float64Array;
  private statusShadow: Uint8Array;
  private isActiveShadow: Float64Array;
  private seenShadow: Uint8Array;

  // Mutable Aggregate State
  private totalProjects: number = 0;
  private runningProjects: number = 0;
  private failedProjects: number = 0;
  private completedProjects: number = 0;
  private queueDepth: number = 0;
  
  private activeRobots: number = 0;
  private totalBudget: number = 0;
  private totalROI: number = 0;
  private totalProcTime: number = 0;
  private totalSavings: number = 0;

  private version: number = 0;
  private hasBooted: boolean = false;

  constructor(kpiStore: KPIStore, maxPoolSize: number = 1000000) {
    this.kpiStore = kpiStore;
    
    // Allocate shadow arrays (Zero object allocations)
    this.budgetShadow = new Float64Array(maxPoolSize);
    this.roiShadow = new Float64Array(maxPoolSize);
    this.procTimeShadow = new Float64Array(maxPoolSize);
    this.savingsShadow = new Float64Array(maxPoolSize);
    this.statusShadow = new Uint8Array(maxPoolSize);
    this.isActiveShadow = new Float64Array(maxPoolSize);
    this.seenShadow = new Uint8Array(maxPoolSize);
  }

  /**
   * Stage 1: Boot Initialization
   * Executes strictly once. O(totalRows) complexity.
   */
  public boot(initialData: TelemetryRow[], idToIndex: (id: string) => number): void {
    if (this.hasBooted) return;

    this.processDelta(initialData, idToIndex);
    
    this.hasBooted = true;
  }

  /**
   * Stage 2: Steady State Delta Processing
   * O(changedRows) complexity.
   */
  public processDelta(deltas: TelemetryRow[], idToIndex: (id: string) => number): void {
    let dirty = false;

    // Zero-allocation loop. No map, filter, or reduce.
    for (let i = 0; i < deltas.length; i++) {
      const row = deltas[i];
      if (!row) continue;
      
      const id = row.internal_uid || row.project_id;
      if (!id) continue;

      const idx = idToIndex(id);
      if (idx === undefined || idx < 0 || idx >= this.budgetShadow.length) continue;

      // Track total rows dynamically based on highest dense index
      if (idx >= this.totalProjects) {
        this.totalProjects = idx + 1;
      }

      // 1. Read Inputs & Sanitize
      const newBudget = sanitize(row.budget_usd);
      const newROI = sanitize(row.roi_percent);
      const newProcTime = sanitize(row.processing_time_ms || row.avg_process_time_ms || row.process_time || row.avg_process_time);
      const newStatus = parseStatus(row.project_status || row.status);
      const newIsActive = (newStatus === STATUS_RUNNING) ? sanitize(row.robots_deployed) : 0;
      const newSavings = sanitize(row.annual_savings_usd);

      // 2. Read Shadows
      const oldBudget = this.budgetShadow[idx];
      const oldROI = this.roiShadow[idx];
      const oldProcTime = this.procTimeShadow[idx];
      const oldSavings = this.savingsShadow[idx];
      const oldStatus = this.statusShadow[idx];
      const oldIsActive = this.isActiveShadow[idx];
      
      const isNewRow = this.seenShadow[idx] === 0;
      if (isNewRow) {
        this.seenShadow[idx] = 1;
      }

      let rowDirty = false;

      // 3. Mathematical Delta Evaluations
      if (newBudget !== oldBudget) {
        this.totalBudget += (newBudget - oldBudget);
        this.budgetShadow[idx] = newBudget;
        rowDirty = true;
      }
      
      if (newROI !== oldROI) {
        this.totalROI += (newROI - oldROI);
        this.roiShadow[idx] = newROI;
        rowDirty = true;
      }
      
      if (newSavings !== oldSavings) {
        this.totalSavings += (newSavings - oldSavings);
        this.savingsShadow[idx] = newSavings;
        rowDirty = true;
      }

      if (newProcTime !== oldProcTime) {
        this.totalProcTime += (newProcTime - oldProcTime);
        this.procTimeShadow[idx] = newProcTime;
        rowDirty = true;
      }

      if (newStatus !== oldStatus || isNewRow) {
        if (!isNewRow) {
          // Decrement old status bucket
          if (oldStatus === STATUS_RUNNING) this.runningProjects--;
          else if (oldStatus === STATUS_FAILED) this.failedProjects--;
          else if (oldStatus === STATUS_COMPLETED) this.completedProjects--;
          else if (oldStatus === STATUS_UNKNOWN) this.queueDepth--;
        }

        // Increment new status bucket
        if (newStatus === STATUS_RUNNING) this.runningProjects++;
        else if (newStatus === STATUS_FAILED) this.failedProjects++;
        else if (newStatus === STATUS_COMPLETED) this.completedProjects++;
        else if (newStatus === STATUS_UNKNOWN) this.queueDepth++;

        this.statusShadow[idx] = newStatus;
        rowDirty = true;
      }

      if (newIsActive !== oldIsActive) {
        this.activeRobots += (newIsActive - oldIsActive);
        this.isActiveShadow[idx] = newIsActive;
        rowDirty = true;
      }

      if (rowDirty) {
        dirty = true;
      }
    }

    // Stage 3: Dirty Tracking Publication
    if (dirty) {
      this.version++;
      this.kpiStore.publish(this.buildSnapshot());
    }
  }

  private buildSnapshot(): KPISnapshot {
    const safeTotal = this.totalProjects > 0 ? this.totalProjects : 1;
    const completedOrFailed = this.completedProjects + this.failedProjects;
    
    return {
      version: this.version,
      totalProjects: this.totalProjects,
      runningProjects: this.runningProjects,
      activeRobots: this.activeRobots,
      completedProjects: this.completedProjects,
      failedProjects: this.failedProjects,
      totalSavings: this.totalSavings,
      totalBudget: this.totalBudget,
      
      // Derived Averages (Normalized for Intl percent formatter)
      averageROI: (this.totalROI / safeTotal) / 100,
      averageProcessingTime: this.totalProcTime / safeTotal,
      
      // Derived Analytics
      queueDepth: this.queueDepth,
      successRate: completedOrFailed > 0 ? (this.completedProjects / completedOrFailed) : 0
    };
  }
}
