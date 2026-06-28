import { RawStore } from "@/stores/RawStore";
import { DerivedStore } from "@/stores/DerivedStore";
import { SortConfig } from "@/types/pipeline";
import { FilterRule } from "@/types/rules";
import { WORKER_MESSAGES } from "@/workers/workerMessages";
import { TelemetryRow } from "@/types/domain";

export class PipelineController {
  private rawStore: RawStore;
  private derivedStore: DerivedStore;
  private worker: Worker | null = null;
  
  private sortVersion: number = 0;
  private filterVersion: number = 0;
  private searchVersion: number = 0;
  private rawVersion: number = 0;
  private isProcessing: boolean = false;
  private pendingRun: boolean = false;
  private dictionaryResolvers: ((val: Record<string, string[]>) => void)[] = [];
  private pendingDictionaryColumns: string[] | null = null;

  constructor(rawStore: RawStore, derivedStore: DerivedStore) {
    this.rawStore = rawStore;
    this.derivedStore = derivedStore;

    // Subscribe to RawStore delta
    this.rawStore.subscribe(this.handleRawUpdate.bind(this));
  }

  public initWorker() {
    if (typeof window === "undefined" || this.worker) return;

    // Initialize Web Worker
    this.worker = new Worker(new URL("../../workers/worker.ts", import.meta.url));
    
    // Bind to worker responses
    this.worker.onmessage = this.handleWorkerMessage.bind(this);
    
    // Initialize Worker
    this.worker.postMessage({ type: WORKER_MESSAGES.INIT });
  }

  private handleRawUpdate(delta: TelemetryRow[]) {
    this.rawVersion++;
    
    // Stream delta to worker
    if (this.worker) {
      this.worker.postMessage({
        type: WORKER_MESSAGES.UPDATE_RAW,
        payload: delta,
      });
    }
    
    this.requestPipelineRun();
  }

  public setSort(fieldOrRules: string | SortConfig[], direction?: 1 | -1) {
    this.sortVersion++;
    
    const payload: SortConfig[] = Array.isArray(fieldOrRules) 
      ? fieldOrRules 
      : [{ field: fieldOrRules, direction: direction as 1 | -1 }];
    
    if (this.worker) {
      this.worker.postMessage({
        type: WORKER_MESSAGES.SET_SORT,
        payload,
        version: this.sortVersion,
      });
    }
    
    this.requestPipelineRun();
  }

  public setFilters(rules: FilterRule[]) {
    this.filterVersion++;
    
    if (this.worker) {
      this.worker.postMessage({
        type: WORKER_MESSAGES.SET_FILTERS,
        payload: rules,
        version: this.filterVersion,
      });
    }
    
    this.requestPipelineRun();
  }

  public setSearch(query: string) {
    this.searchVersion++;
    
    if (this.worker) {
      this.worker.postMessage({
        type: WORKER_MESSAGES.SET_SEARCH,
        payload: query,
        version: this.searchVersion,
      });
    }
    
    this.requestPipelineRun();
  }

  public getDictionary(columns: string[]): Promise<Record<string, string[]>> {
    return new Promise((resolve) => {
      this.dictionaryResolvers.push(resolve);
      if (this.worker) {
        this.worker.postMessage({
          type: WORKER_MESSAGES.GET_DICTIONARY,
          payload: columns
        });
      } else {
        this.pendingDictionaryColumns = columns;
      }
    });
  }

  private requestPipelineRun() {
    if (this.isProcessing || !this.worker) {
      this.pendingRun = true;
      return;
    }
    
    this.isProcessing = true;
    this.worker.postMessage({
      type: WORKER_MESSAGES.RUN_PIPELINE,
      versions: { raw: this.rawVersion, sort: this.sortVersion, filter: this.filterVersion, search: this.searchVersion }
    });
  }

  private handleWorkerMessage(event: MessageEvent) {
    const { type, payload, buffer, success, error, count } = event.data;
    
    if (type === WORKER_MESSAGES.DICTIONARY_RESULT && success) {
      const resolves = this.dictionaryResolvers;
      this.dictionaryResolvers = [];
      resolves.forEach(resolve => resolve(payload));
      return;
    }

    if (type === WORKER_MESSAGES.PIPELINE_COMPLETE && success) {
      if (this.pendingDictionaryColumns) {
        this.worker!.postMessage({
          type: WORKER_MESSAGES.GET_DICTIONARY,
          payload: this.pendingDictionaryColumns
        });
        this.pendingDictionaryColumns = null;
      }
      
      // Re-hydrate TypedArray from buffer transfer using logical count
      const indices = count !== undefined ? new Uint32Array(buffer, 0, count) : new Uint32Array(buffer);
      this.derivedStore.setIndices(indices);
      
      this.isProcessing = false;
      
      if (this.pendingRun) {
        this.pendingRun = false;
        this.requestPipelineRun();
      }
    } else if (!success) {
      console.error("[PipelineController] Worker error:", error);
      this.isProcessing = false;
    }
  }
}
