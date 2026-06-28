import { DerivedStore } from "./DerivedStore";
import { VirtualizationEngine } from "../engine/VirtualizationEngine";
import { PlaybackController } from "../controllers/PlaybackController";

export interface ViewportSnapshot {
  scrollTop: number;
  viewportHeight: number;
  rowHeight: number;
  overscan: number;
  poolSize: number;
  visibleStart: number;
  visibleEnd: number;
  overscanStart: number;
  overscanEnd: number;
  totalHeight: number;
  derivedVersion: number;
  indices: Uint32Array; 
}

export class ViewportStore {
  private derivedStore: DerivedStore;
  
  private scrollTop = 0;
  private viewportHeight = 800; // default safe fallback
  private rowHeight = 36; 
  
  private rAFId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private derivedUnsubscribe: (() => void) | null = null;
  private playbackController?: PlaybackController;
  
  private latestSnapshot: ViewportSnapshot;
  private publishedSnapshot: ViewportSnapshot;
  private listeners: Set<() => void> = new Set();

  constructor(derivedStore: DerivedStore, playbackController?: PlaybackController) {
    this.derivedStore = derivedStore;
    this.playbackController = playbackController;
    
    // Initial snapshot calculation
    const initial = this.calculateSnapshot(0, this.viewportHeight);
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

    // Subscribe to DerivedStore
    this.derivedUnsubscribe = this.derivedStore.subscribe(() => {
      this.handleDerivedUpdate();
    });
  }
  
  private handleDerivedUpdate() {
    const indices = this.derivedStore.getIndices();
    const totalHeight = indices.length * this.rowHeight;
    const clampedScrollTop = VirtualizationEngine.clampScrollTop(this.scrollTop, this.viewportHeight, totalHeight);
    
    this.scrollTop = clampedScrollTop;
    this.commit(clampedScrollTop, this.viewportHeight);
  }

  public setScrollTop(newScrollTop: number) {
    if (this.rAFId !== null) return; 
    
    this.rAFId = requestAnimationFrame(() => {
      this.rAFId = null;
      
      const indices = this.derivedStore.getIndices();
      const totalHeight = indices.length * this.rowHeight;
      const clampedScrollTop = VirtualizationEngine.clampScrollTop(newScrollTop, this.viewportHeight, totalHeight);
      
      if (clampedScrollTop !== this.scrollTop) {
        this.scrollTop = clampedScrollTop;
        this.commit(clampedScrollTop, this.viewportHeight);
      }
    });
  }

  public setViewportHeight(height: number) {
    if (height !== this.viewportHeight) {
      this.viewportHeight = height;
      
      const indices = this.derivedStore.getIndices();
      const totalHeight = indices.length * this.rowHeight;
      const clampedScrollTop = VirtualizationEngine.clampScrollTop(this.scrollTop, this.viewportHeight, totalHeight);
      
      this.scrollTop = clampedScrollTop;
      this.commit(this.scrollTop, this.viewportHeight);
    }
  }
  
  public attachResizeObserver(element: HTMLElement) {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    
    this.resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        if (entry.contentBoxSize) {
          const height = entry.contentBoxSize[0].blockSize;
          this.setViewportHeight(height);
        } else {
          this.setViewportHeight(entry.contentRect.height);
        }
      }
    });
    
    this.resizeObserver.observe(element);
  }
  
  public cleanup() {
    if (this.rAFId !== null) {
        cancelAnimationFrame(this.rAFId);
        this.rAFId = null;
    }
    if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
    }
  }

  private commit(scrollTop: number, viewportHeight: number) {
    this.latestSnapshot = this.calculateSnapshot(scrollTop, viewportHeight);
    
    if (this.playbackController && this.playbackController.isPaused()) {
      return;
    }
    
    this.publishedSnapshot = this.latestSnapshot;
    this.listeners.forEach(l => l());
  }

  private calculateSnapshot(scrollTop: number, viewportHeight: number): ViewportSnapshot {
    const indices = this.derivedStore.getIndices();
    const totalRows = indices.length;
    const totalHeight = totalRows * this.rowHeight;
    
    const visibleRows = Math.ceil(viewportHeight / this.rowHeight);
    const adaptiveOverscan = Math.max(10, visibleRows);

    const { visibleStart, visibleEnd } = VirtualizationEngine.calculateVisibleWindow(scrollTop, viewportHeight, this.rowHeight);
    const { overscanStart, overscanEnd } = VirtualizationEngine.calculateOverscan(visibleStart, visibleEnd, totalRows, adaptiveOverscan);
    const poolSize = VirtualizationEngine.calculatePoolSize(viewportHeight, this.rowHeight, adaptiveOverscan, adaptiveOverscan);
    
    return {
      scrollTop,
      viewportHeight,
      rowHeight: this.rowHeight,
      overscan: adaptiveOverscan,
      poolSize,
      visibleStart,
      visibleEnd,
      overscanStart,
      overscanEnd,
      totalHeight,
      derivedVersion: this.derivedStore.getVersion(),
      indices
    };
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getSnapshot(): ViewportSnapshot {
    return this.publishedSnapshot;
  }
}
