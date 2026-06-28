import { AlertState } from "@/types/alerts";
import { PlaybackController } from "../../controllers/PlaybackController";

export type AlertListener = (state: AlertState | null) => void;

export class AlertStore {
  private latestStateMap = new Map<string, AlertState>();
  private publishedStateMap = new Map<string, AlertState>();
  private listeners = new Map<string, Set<AlertListener>>();
  private playbackController?: PlaybackController;

  constructor(playbackController?: PlaybackController) {
    this.playbackController = playbackController;
    if (this.playbackController) {
      this.playbackController.subscribe(() => {
        if (!this.playbackController!.isPaused()) {
          this.syncResumedState();
        }
      });
    }
  }

  private syncResumedState() {
    const changedIds = new Set<string>();

    // Find new or updated states
    this.latestStateMap.forEach((latestState, id) => {
      const publishedState = this.publishedStateMap.get(id);
      if (latestState !== publishedState) {
        changedIds.add(id);
      }
    });

    // Find deleted states
    this.publishedStateMap.forEach((publishedState, id) => {
      if (!this.latestStateMap.has(id)) {
        changedIds.add(id);
      }
    });

    // Publish changes
    changedIds.forEach(id => {
      const latestState = this.latestStateMap.get(id) || null;
      if (latestState) {
        this.publishedStateMap.set(id, latestState);
      } else {
        this.publishedStateMap.delete(id);
      }
      this.notifyReact(id, latestState);
    });
  }

  public set(state: AlertState) {
    this.latestStateMap.set(state.id, state);
    
    if (this.playbackController && this.playbackController.isPaused()) {
      return;
    }
    
    this.publishedStateMap.set(state.id, state);
    this.notifyReact(state.id, state);
  }

  public remove(id: string) {
    this.latestStateMap.delete(id);
    
    if (this.playbackController && this.playbackController.isPaused()) {
      return;
    }
    
    this.publishedStateMap.delete(id);
    this.notifyReact(id, null);
  }

  public get(id: string): AlertState | null {
    return this.publishedStateMap.get(id) || null;
  }

  public subscribe(id: string, listener: AlertListener): () => void {
    if (!this.listeners.has(id)) {
      this.listeners.set(id, new Set());
    }
    this.listeners.get(id)!.add(listener);

    // Call listener immediately with current state for virtualization remount sync
    listener(this.get(id));

    return () => {
      const set = this.listeners.get(id);
      if (set) {
        set.delete(listener);
        if (set.size === 0) {
          this.listeners.delete(id);
        }
      }
    };
  }

  private notifyReact(id: string, state: AlertState | null) {
    const set = this.listeners.get(id);
    if (set) {
      set.forEach(l => l(state));
    }
  }
}
