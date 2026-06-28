import { QueueEngine } from "./QueueEngine";
import { RawStore } from "@/stores/RawStore";

/**
 * SchedulerEngine orchestrates data flow by synchronizing queue flushes
 * with the browser's requestAnimationFrame lifecycle and frame budgets.
 */
export class SchedulerEngine {
  private queue: QueueEngine;
  private rawStore: RawStore;
  private animationFrameId: number | null = null;
  private isRunning: boolean = false;
  
  // Frame budget in milliseconds
  private readonly FRAME_BUDGET_MS = 8.0; 

  constructor(queueEngine: QueueEngine, rawStore: RawStore) {
    this.queue = queueEngine;
    this.rawStore = rawStore;
    this.bindLifecycleEvents();
  }

  private bindLifecycleEvents(): void {
    if (typeof window === 'undefined') return;

    const handlePause = () => this.pause();
    const handleResume = () => this.resume();

    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        this.pause();
      } else {
        this.resume();
      }
    });

    window.addEventListener("pagehide", handlePause);
    window.addEventListener("blur", handlePause);
    window.addEventListener("freeze", handlePause);

    window.addEventListener("focus", handleResume);
    window.addEventListener("resume", handleResume);
  }

  /**
   * Starts the scheduling loop, binding to requestAnimationFrame.
   */
  private hasLoggedBoot: boolean = false;

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    
    if (!this.hasLoggedBoot) {
      console.log("[BOOT] Scheduler started");
      this.hasLoggedBoot = true;
    }
    
    this.loop();
  }

  /**
   * Stops the scheduling loop.
   */
  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public pause(): void {
    this.stop();
  }

  public resume(): void {
    if (!this.isRunning && document.visibilityState !== "hidden") {
      this.start();
    }
  }

  private loop = (): void => {
    if (!this.isRunning) return;

    const startTime = performance.now();
    let itemsProcessed = 0;

    // Process queue items while within the frame budget and queue is not empty
    while (this.queue.size() > 0 && (performance.now() - startTime) < this.FRAME_BUDGET_MS) {
      // Dequeue a chunk to check budget frequently
      const batch = this.queue.dequeueBatch(50); 
      if (batch.length === 0) break;

      for (let i = 0; i < batch.length; i++) {
        this.rawStore.insertOrUpdate(batch[i].payload);
        itemsProcessed++;
      }
    }

    // Only emit if we actually processed something to avoid useless renders
    if (itemsProcessed > 0) {
      this.rawStore.emit();
    }

    this.animationFrameId = requestAnimationFrame(this.loop);
  };
}
