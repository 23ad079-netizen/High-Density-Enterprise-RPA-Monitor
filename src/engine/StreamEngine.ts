import { QueueEngine } from "./QueueEngine";
import { IncomingBatch } from "@/types/domain";

declare global {
  interface Window {
    initializeRpaStream?: (callback: (batch: any[]) => void, url?: string) => void;
  }
}

/**
 * StreamEngine is responsible for managing network connections (WebSocket/SSE/Polling).
 * It normalizes incoming payloads and pushes them to the QueueEngine.
 */
export class StreamEngine {
  private queue: QueueEngine;
  private isConnected: boolean;

  constructor(queueEngine: QueueEngine) {
    this.queue = queueEngine;
    this.isConnected = false;
  }

  /**
   * Fetches the initial static payload directly to seed the engines before the live stream begins.
   */
  public async loadInitialDataset(url: string = '/automation_projects.csv'): Promise<IncomingBatch> {
    try {
      const response = await fetch(url);
      const csvText = await response.text();
      const lines = csvText.trim().split('\n');
      
      const headers = lines[0].split('\t').length > lines[0].split(',').length 
        ? lines[0].split('\t').map(h => h.trim()) 
        : lines[0].split(',').map(h => h.trim());
        
      const parsedData: IncomingBatch = [];

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const values = lines[i].includes('\t') ? lines[i].split('\t') : lines[i].split(','); 
        if (values.length === headers.length) {
          let rowObject: any = { internal_uid: `uid-row-${i}` };
          headers.forEach((header, index) => {
            let val = values[index].trim();
            if (['employee_count', 'annual_revenue_usd', 'customer_count', 'founded_year'].includes(header)) {
              rowObject[header] = parseInt(val, 10) || 0;
            } else if (header === 'market_share_percent') {
              rowObject[header] = parseFloat(val) || 0.00;
            } else {
              rowObject[header] = val;
            }
          });
          parsedData.push(rowObject);
        }
      }
      return parsedData;
    } catch (e) {
      console.error("[StreamEngine] Failed to load initial dataset", e);
      return [];
    }
  }

  /**
   * Initializes the stream connection.
   */
  public start(url: string = '/automation_projects.csv'): void {
    if (this.isConnected) return;

    if (typeof window !== 'undefined' && window.initializeRpaStream) {
      console.log("[BOOT] Stream initialized");
      window.initializeRpaStream((incomingBatch: any[]) => {
        // Validation pipeline
        const validBatch: IncomingBatch = [];
        for (let i = 0; i < incomingBatch.length; i++) {
          const row = incomingBatch[i];
          if (row && (row.internal_uid || row.project_id)) {
            validBatch.push(row);
          }
        }
        
        if (validBatch.length > 0) {
          this.queue.enqueue(validBatch);
        }
      }, url);
      this.isConnected = true;
    }
  }

  /**
   * Returns current connection status.
   */
  public getStatus(): boolean {
    return this.isConnected;
  }
}
