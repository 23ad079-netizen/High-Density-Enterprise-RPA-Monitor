export interface WorkspaceLayout {
  dashboardVisible: boolean;
  playbackVisible: boolean;
  toolbarVisible: boolean;
  gridVisible: boolean;
}

export type WorkspaceListener = () => void;

const STORAGE_KEY = "enterprise-rpa-workspace-layout";

const DEFAULT_LAYOUT: WorkspaceLayout = {
  dashboardVisible: true,
  playbackVisible: true,
  toolbarVisible: true,
  gridVisible: true,
};

export class WorkspaceStore {
  private listeners: Set<WorkspaceListener>;
  private currentSnapshot: WorkspaceLayout;

  constructor() {
    this.listeners = new Set();
    this.currentSnapshot = Object.freeze(this.loadLayout());
  }

  private loadLayout(): WorkspaceLayout {
    if (typeof window === "undefined") {
      return { ...DEFAULT_LAYOUT };
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return { ...DEFAULT_LAYOUT };

      const parsed = JSON.parse(stored);
      
      // Validate fields
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        typeof parsed.dashboardVisible !== "boolean" ||
        typeof parsed.playbackVisible !== "boolean" ||
        typeof parsed.toolbarVisible !== "boolean" ||
        typeof parsed.gridVisible !== "boolean"
      ) {
        return { ...DEFAULT_LAYOUT };
      }

      return {
        dashboardVisible: parsed.dashboardVisible,
        playbackVisible: parsed.playbackVisible,
        toolbarVisible: parsed.toolbarVisible,
        gridVisible: parsed.gridVisible,
      };
    } catch (e) {
      return { ...DEFAULT_LAYOUT };
    }
  }

  private saveLayout(layout: WorkspaceLayout) {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
    } catch (e) {
      // Safely ignore storage errors
    }
  }

  private updateState(partial: Partial<WorkspaceLayout>) {
    const nextState = { ...this.currentSnapshot, ...partial };
    this.currentSnapshot = Object.freeze(nextState);
    this.saveLayout(nextState);
    this.notify();
  }

  public toggleDashboard = () => {
    this.updateState({ dashboardVisible: !this.currentSnapshot.dashboardVisible });
  };

  public togglePlayback = () => {
    this.updateState({ playbackVisible: !this.currentSnapshot.playbackVisible });
  };

  public toggleToolbar = () => {
    this.updateState({ toolbarVisible: !this.currentSnapshot.toolbarVisible });
  };

  public toggleGrid = () => {
    this.updateState({ gridVisible: !this.currentSnapshot.gridVisible });
  };

  public subscribe = (listener: WorkspaceListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): WorkspaceLayout => {
    return this.currentSnapshot;
  };

  public getServerSnapshot = (): WorkspaceLayout => {
    return DEFAULT_LAYOUT;
  };

  private notify(): void {
    this.listeners.forEach(l => l());
  }
}
