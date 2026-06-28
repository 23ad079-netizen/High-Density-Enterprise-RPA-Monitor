import { PlaybackController } from "../controllers/PlaybackController";

export interface KPISnapshot {
  version: number;
  totalProjects: number;
  runningProjects: number;
  activeRobots: number;
  completedProjects: number;
  failedProjects: number;
  totalSavings: number;
  totalBudget: number;
  averageROI: number;
  averageProcessingTime: number;
  queueDepth: number;
  successRate: number;
}

export type KPIListener = () => void;

/**
 * KPIStore owns exactly one immutable flat snapshot.
 * It strictly acts as the synchronization boundary between the KPIAggregationEngine and React.
 */
export class KPIStore {
  private listeners: Set<KPIListener>;
  private latestSnapshot: KPISnapshot;
  private publishedSnapshot: KPISnapshot;
  private playbackController?: PlaybackController;

  constructor(playbackController?: PlaybackController) {
    this.listeners = new Set();
    this.playbackController = playbackController;
    
    // Stage 1 Boot Requirement: Neutral initial zero-state snapshot
    const initial = Object.freeze({
      version: 0,
      totalProjects: 0,
      runningProjects: 0,
      activeRobots: 0,
      completedProjects: 0,
      failedProjects: 0,
      totalSavings: 0,
      totalBudget: 0,
      averageROI: 0,
      averageProcessingTime: 0,
      queueDepth: 0,
      successRate: 0,
    });
    
    this.latestSnapshot = initial;
    this.publishedSnapshot = initial;

    if (this.playbackController) {
      this.playbackController.subscribe(() => {
        if (!this.playbackController!.isPaused()) {
          if (this.publishedSnapshot !== this.latestSnapshot) {
            this.publishedSnapshot = this.latestSnapshot;
            this.listeners.forEach(l => l());
          }
        }
      });
    }
  }

  /**
   * Subscribe to KPIStore emissions.
   * Compatible with React useSyncExternalStore.
   */
  public subscribe = (listener: KPIListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /**
   * Get the current immutable snapshot.
   * Guaranteed to maintain === equality unless publish() is called.
   */
  public getSnapshot = (): KPISnapshot => {
    return this.publishedSnapshot;
  };

  /**
   * Publish a new snapshot.
   * Enforces the Immutable Snapshot Contract.
   */
  public publish(snapshot: KPISnapshot): void {
    // Recreate the object completely to guarantee React inequality tracking
    // Deep freeze guarantees no mutable references escape the engine boundary.
    this.latestSnapshot = Object.freeze({ ...snapshot });
    
    if (this.playbackController && this.playbackController.isPaused()) {
      return;
    }
    
    this.publishedSnapshot = this.latestSnapshot;
    this.listeners.forEach((listener) => listener());
  }
}
