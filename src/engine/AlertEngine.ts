import { RawStore } from "@/stores/RawStore";
import { TelemetryRow } from "@/types/domain";
import { AlertStore } from "./alerts/AlertStore";
import { AlertRegistry } from "./alerts/AlertRegistry";
import { AlertAnimationController } from "./alerts/AlertAnimationController";
import { AlertPriority, AlertStateStatus } from "@/types/alerts";
import { ALERT_CONSTANTS } from "@/constants/alerts";

import { PlaybackController } from "@/controllers/PlaybackController";

export class AlertEngine {
  private rawStore: RawStore;
  public store: AlertStore;
  private registry: AlertRegistry;
  private controller: AlertAnimationController;

  constructor(rawStore: RawStore, playbackController?: PlaybackController) {
    this.rawStore = rawStore;
    this.store = new AlertStore(playbackController);
    this.registry = new AlertRegistry();
    this.controller = new AlertAnimationController(this.store, this.registry);

    this.rawStore.subscribe((delta, changedCount) => {
      this.processDelta(delta, changedCount);
    });
  }

  private processDelta(delta: TelemetryRow[], changedCount: number) {
    for (let i = 0; i < changedCount; i++) {
      const row = delta[i];
      // Note: we use internal_uid if project_id is missing, but typically we have project_id
      const id = row.project_id || (row as any).internal_uid;
      if (!id) continue;

      const priority = this.evaluatePriority(row);

      if (priority !== null) {
        this.handleAlert(id, priority);
      } else {
        this.handleRecovery(id);
      }
    }
  }

  private evaluatePriority(row: TelemetryRow): AlertPriority | null {
    if (row.project_status === "Failed") {
      return AlertPriority.WARNING;
    }
    const roi = Number(row.roi_percent);
    if (!Number.isNaN(roi) && roi < 0) {
      return AlertPriority.NOTICE;
    }
    return null;
  }

  private handleAlert(id: string, priority: AlertPriority) {
    const isRegistered = this.registry.has(id);
    const currentPriority = this.registry.getPriority(id);

    if (isRegistered) {
      if (currentPriority > priority) {
        // Preempted by higher priority already
        return;
      }
      
      if (currentPriority === priority) {
        // Identical priority. If it's already ACTIVE, restart animation on rapid repeated failure
        const currentState = this.store.get(id);
        if (currentState && currentState.status === AlertStateStatus.ACTIVE) {
          this.store.set({
            ...currentState,
            status: AlertStateStatus.FLASHING,
            tickId: currentState.tickId + 1,
          });
          this.controller.scheduleExpiration(id, ALERT_CONSTANTS.FLASH_DURATION_MS, "ACTIVE");
        }
        return;
      }
    }

    // New alert or preempting with higher priority
    const currentState = this.store.get(id);
    const nextTickId = currentState ? currentState.tickId + 1 : 1;

    this.registry.register(id, priority);
    
    this.store.set({
      id,
      status: AlertStateStatus.FLASHING,
      priority,
      tickId: nextTickId,
    });

    this.controller.scheduleExpiration(id, ALERT_CONSTANTS.FLASH_DURATION_MS, "ACTIVE");
  }

  private handleRecovery(id: string) {
    if (!this.registry.has(id)) return;

    const currentState = this.store.get(id);
    if (!currentState) return;

    if (currentState.status === AlertStateStatus.RECOVERING) return;

    this.store.set({
      ...currentState,
      status: AlertStateStatus.RECOVERING,
      tickId: currentState.tickId + 1,
    });

    this.controller.scheduleExpiration(id, ALERT_CONSTANTS.RECOVER_DURATION_MS, "NONE");
  }
}
