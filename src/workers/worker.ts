import { WORKER_MESSAGES } from "./workerMessages";
import { SortEngine } from "@/engine/SortEngine";
import { FilterEngine } from "@/engine/FilterEngine";
import { SearchEngine } from "@/engine/SearchEngine";
import { TelemetryRow } from "@/types/domain";

// Worker State
const rawData: TelemetryRow[] = [];
const indexMap: Map<string, number> = new Map();
const categoricalCache: Map<string, Set<string>> = new Map([
  ["automation_type", new Set<string>()],
  ["department", new Set<string>()],
  ["industry", new Set<string>()],
]);
let sortVersion = 0;
let filterVersion = 0;
let rawVersion = 0;
let searchVersion = 0;

let currentFilters: any[] = [];
let currentSortField: string | null = null;
let currentSortDirection: number = 1;

const sortEngine = new SortEngine();
const filterEngine = new FilterEngine();
const searchEngine = new SearchEngine();

self.onmessage = (event: MessageEvent) => {
  const { type, payload, version, versions } = event.data;

  try {
    switch (type) {
      case WORKER_MESSAGES.INIT:
        postMessage({ type, success: true });
        break;

      case WORKER_MESSAGES.UPDATE_RAW:
        // Append deltas
        const deltas = payload as TelemetryRow[];
        for (let i = 0; i < deltas.length; i++) {
          const row = deltas[i];
          
          if (row.automation_type != null) categoricalCache.get("automation_type")!.add(String(row.automation_type));
          if (row.department != null) categoricalCache.get("department")!.add(String(row.department));
          if (row.industry != null) categoricalCache.get("industry")!.add(String(row.industry));

          const id = row.internal_uid || row.project_id;
          if (!id) continue;
          
          if (indexMap.has(id)) {
            const existingIdx = indexMap.get(id)!;
            rawData[existingIdx] = row;
          } else {
            const newIdx = rawData.length;
            rawData.push(row);
            indexMap.set(id, newIdx);
          }
        }
        break;

      case WORKER_MESSAGES.SET_SORT:
        sortVersion = version;
        sortEngine.setRules(payload); // Feature 9 Multi-Column support
        break;

      case WORKER_MESSAGES.SET_FILTERS:
        filterVersion = version;
        currentFilters = payload;
        filterEngine.setRules(payload);
        break;

      case WORKER_MESSAGES.SET_SEARCH:
        searchVersion = version;
        searchEngine.setQuery(payload);
        break;

      case WORKER_MESSAGES.RUN_PIPELINE:
        // Allocate final transferable output buffer
        const workspace = new Uint32Array(rawData.length);
        
        // Filter directly into workspace
        let count = filterEngine.apply(rawData, workspace);

        // Search engine strictly evaluates the active working set (Logical AND)
        // This avoids N allocations while guaranteeing multi-token matching.
        if (searchEngine.hasQuery()) {
          let searchCount = 0;
          for (let i = 0; i < count; i++) {
            const rowIdx = workspace[i];
            if (searchEngine.matches(rawData[rowIdx])) {
              workspace[searchCount++] = rowIdx;
            }
          }
          count = searchCount;
        }

        // Create view for sort engine
        const activeView = workspace.subarray(0, count);

        // Sort in-place on the active view
        sortEngine.sort(activeView, rawData);

        // Transfer buffer, explicitly providing logical count
        postMessage(
          { 
            type: WORKER_MESSAGES.PIPELINE_COMPLETE, 
            success: true, 
            buffer: workspace.buffer,
            count: count
          },
          // @ts-ignore
          [workspace.buffer]
        );
        break;

      case WORKER_MESSAGES.GET_DICTIONARY:
        const columns = payload as string[];
        const result: Record<string, string[]> = {};
        for (let i = 0; i < columns.length; i++) {
          const col = columns[i];
          if (categoricalCache.has(col)) {
            result[col] = Array.from(categoricalCache.get(col)!);
          } else {
            result[col] = [];
          }
        }
        postMessage({ type: WORKER_MESSAGES.DICTIONARY_RESULT, payload: result, success: true });
        break;

      default:
        postMessage({ type, success: false, error: "Unknown message type" });
    }
  } catch (error: any) {
    postMessage({ type, success: false, error: error.message });
  }
};

export {};
