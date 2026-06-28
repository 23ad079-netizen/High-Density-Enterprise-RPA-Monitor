import { TelemetryRow } from "@/types/domain";

type Listener = (delta: TelemetryRow[], changedCount: number) => void;

/**
 * RawStore holds the massive pre-allocated object pool.
 * It is isolated from React and mutated directly by the engine.
 */
export class RawStore {
  private rows: TelemetryRow[];
  private readonly rowVersions: Uint32Array;
  private indexMap: Map<string, number>;
  private listeners: Set<Listener>;
  private version: number;
  private pendingDelta: TelemetryRow[];
  private stats: {
    totalRows: number;
    errorCount: number;
    badPacketCount: number;
    lastError: string | null;
  };
  private hasLoggedBoot: boolean = false;

  constructor(poolSize: number = 100000) {
    this.rows = new Array(poolSize);
    this.rowVersions = new Uint32Array(poolSize);
    this.indexMap = new Map();
    this.listeners = new Set();
    this.version = 0;
    this.pendingDelta = [];
    this.stats = {
      totalRows: 0,
      errorCount: 0,
      badPacketCount: 0,
      lastError: null,
    };
  }

  public insertOrUpdate(row: TelemetryRow): void {
    if (!this.hasLoggedBoot) {
      console.log("[BOOT] RawStore updated");
      this.hasLoggedBoot = true;
    }

    const id = row.internal_uid || row.project_id;
    if (!id) {
      this.stats.badPacketCount++;
      this.stats.lastError = "Missing ID in packet";
      return;
    }

    if (this.indexMap.has(id)) {
      const index = this.indexMap.get(id)!;
      // Mutate existing row to prevent GC allocation
      Object.assign(this.rows[index], row);
      this.rowVersions[index]++;
      this.pendingDelta.push(this.rows[index]);
    } else {
      if (this.stats.totalRows >= this.rows.length) {
        this.stats.errorCount++;
        this.stats.lastError = "Store capacity exceeded";
        return;
      }
      const newIndex = this.stats.totalRows;
      this.rows[newIndex] = row;
      this.rowVersions[newIndex] = 1;
      this.indexMap.set(id, newIndex);
      this.stats.totalRows++;
      this.pendingDelta.push(row);
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.unsubscribe(listener);
  }

  public unsubscribe(listener: Listener): void {
    this.listeners.delete(listener);
  }

  public emit(): void {
    if (this.pendingDelta.length === 0) return;
    
    this.version++;
    const changedCount = this.pendingDelta.length;
    
    this.listeners.forEach(l => l(this.pendingDelta, changedCount));
    
    this.pendingDelta.length = 0; // Zero-allocation reset
  }

  public getSnapshot(): TelemetryRow[] {
    return this.rows;
  }

  public getVersion(): number {
    return this.version;
  }

  public getIndex(id: string): number | undefined {
    return this.indexMap.get(id);
  }

  public getRowVersion(index: number): number {
    return this.rowVersions[index];
  }

  public getStats() {
    return this.stats;
  }
}
