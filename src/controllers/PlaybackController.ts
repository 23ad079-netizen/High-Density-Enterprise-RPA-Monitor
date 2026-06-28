export interface PlaybackSnapshot {
  readonly paused: boolean;
  readonly version: number;
}

export type PlaybackListener = () => void;

export class PlaybackController {
  private listeners: Set<PlaybackListener>;
  private currentSnapshot: PlaybackSnapshot;

  constructor() {
    this.listeners = new Set();
    this.currentSnapshot = Object.freeze({
      paused: false,
      version: 0,
    });
  }

  public isPaused(): boolean {
    return this.currentSnapshot.paused;
  }

  public pause(): void {
    if (this.currentSnapshot.paused) return;

    this.currentSnapshot = Object.freeze({
      paused: true,
      version: this.currentSnapshot.version + 1,
    });
    this.notify();
  }

  public resume(): void {
    if (!this.currentSnapshot.paused) return;

    this.currentSnapshot = Object.freeze({
      paused: false,
      version: this.currentSnapshot.version + 1,
    });
    this.notify();
  }

  public subscribe = (listener: PlaybackListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): PlaybackSnapshot => {
    return this.currentSnapshot;
  };

  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }
}
