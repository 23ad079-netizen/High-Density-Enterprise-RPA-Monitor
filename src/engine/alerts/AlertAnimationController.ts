import { ExpirationHeap } from "./ExpirationHeap";
import { AlertStore } from "./AlertStore";
import { AlertRegistry } from "./AlertRegistry";
import { AlertStateStatus } from "@/types/alerts";

export class AlertAnimationController {
  private heap: ExpirationHeap;
  private store: AlertStore;
  private registry: AlertRegistry;
  private timerId: ReturnType<typeof setTimeout> | null = null;

  constructor(store: AlertStore, registry: AlertRegistry) {
    this.heap = new ExpirationHeap();
    this.store = store;
    this.registry = registry;

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
  }

  private handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      this.sweep();
    }
  };

  public scheduleExpiration(id: string, durationMs: number, targetStatus: "ACTIVE" | "NONE") {
    const expiresAt = performance.now() + durationMs;
    this.heap.insert({ id, expiresAt, targetStatus });
    this.evaluateNextTimer();
  }

  private evaluateNextTimer() {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }

    const next = this.heap.peek();
    if (!next) return;

    const delay = Math.max(0, next.expiresAt - performance.now());
    
    this.timerId = setTimeout(() => {
      requestAnimationFrame(() => this.sweep());
    }, delay);
  }

  private sweep() {
    this.timerId = null;
    const now = performance.now();

    while (true) {
      const next = this.heap.peek();
      if (!next || next.expiresAt > now) break;

      const expired = this.heap.pop()!;
      const currentState = this.store.get(expired.id);
      
      // Only transition if the row is still tracked by the registry (hasn't recovered or been preempted)
      if (currentState && this.registry.has(expired.id)) {
        if (expired.targetStatus === "NONE") {
          // If we reached NONE, we must clean up the registry and store
          if (currentState.status === AlertStateStatus.RECOVERING) {
            this.registry.remove(expired.id);
            this.store.remove(expired.id);
          }
        } else {
          // Transition from FLASHING to ACTIVE
          if (currentState.status === AlertStateStatus.FLASHING) {
            this.store.set({
              ...currentState,
              status: AlertStateStatus.ACTIVE,
            });
          }
        }
      }
    }

    this.evaluateNextTimer();
  }
}
