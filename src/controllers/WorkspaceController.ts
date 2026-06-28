import { WorkspaceStore, WorkspaceLayout, WorkspaceListener } from "../stores/WorkspaceStore";

export class WorkspaceController {
  private store: WorkspaceStore;

  constructor() {
    this.store = new WorkspaceStore();
  }

  public getSnapshot = (): WorkspaceLayout => {
    return this.store.getSnapshot();
  }

  public getServerSnapshot = (): WorkspaceLayout => {
    return this.store.getServerSnapshot();
  }

  public subscribe = (listener: WorkspaceListener): (() => void) => {
    return this.store.subscribe(listener);
  }

  public toggleDashboard = (): void => {
    this.store.toggleDashboard();
  }

  public togglePlayback = (): void => {
    this.store.togglePlayback();
  }

  public toggleToolbar = (): void => {
    this.store.toggleToolbar();
  }

  public toggleGrid = (): void => {
    this.store.toggleGrid();
  }
}
