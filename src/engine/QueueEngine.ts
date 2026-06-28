import { TelemetryRow, QueueItem, IncomingBatch } from "@/types/domain";

/**
 * QueueEngine absorbs high-frequency telemetry bursts into a ring buffer.
 * Implements conflation by merging updates for the same ID.
 */
export class QueueEngine {
  private buffer: QueueItem[];
  private head: number = 0;
  private tail: number = 0;
  private currentSize: number = 0;
  private readonly maxCapacity: number;
  private hasLoggedBoot: boolean = false;
  
  // O(1) conflation lookup: maps row ID to index in the ring buffer
  private conflationMap: Map<string, number>;

  constructor(capacity: number = 5000) {
    this.maxCapacity = capacity;
    this.buffer = new Array(this.maxCapacity);
    this.conflationMap = new Map();
  }

  /**
   * Enqueues a new batch of telemetry data with conflation logic.
   */
  public enqueue(batch: IncomingBatch): void {
    if (!this.hasLoggedBoot && batch.length > 0) {
      console.log("[BOOT] Queue receiving batches");
      this.hasLoggedBoot = true;
    }

    const timestamp = performance.now();

    for (let i = 0; i < batch.length; i++) {
      const row = batch[i];
      const id = row.internal_uid || row.project_id;
      
      if (!id) continue; // Skip invalid rows without an ID

      if (this.conflationMap.has(id)) {
        // Conflation: merge with existing pending update
        const existingIndex = this.conflationMap.get(id)!;
        const existingItem = this.buffer[existingIndex];
        
        // Merge the new payload into the existing payload
        Object.assign(existingItem.payload, row);
        existingItem.timestamp = timestamp;
      } else {
        // Enqueue new item
        if (this.currentSize === this.maxCapacity) {
          // Overflow: overwrite oldest item (head)
          const oldItem = this.buffer[this.head];
          if (oldItem) {
            this.conflationMap.delete(oldItem.id);
          }
          
          this.buffer[this.head] = { id, timestamp, payload: row };
          this.conflationMap.set(id, this.head);
          
          this.head = (this.head + 1) % this.maxCapacity;
          this.tail = (this.tail + 1) % this.maxCapacity;
        } else {
          // Normal enqueue at tail
          this.buffer[this.tail] = { id, timestamp, payload: row };
          this.conflationMap.set(id, this.tail);
          
          this.tail = (this.tail + 1) % this.maxCapacity;
          this.currentSize++;
        }
      }
    }
  }

  /**
   * Dequeues a batch of items up to the specified limit.
   */
  public dequeueBatch(limit: number): QueueItem[] {
    const batch: QueueItem[] = [];
    const count = Math.min(limit, this.currentSize);

    for (let i = 0; i < count; i++) {
      const item = this.buffer[this.head];
      batch.push(item);
      this.conflationMap.delete(item.id);
      
      // Clear the reference in the buffer to avoid memory leaks
      this.buffer[this.head] = undefined as any;
      
      this.head = (this.head + 1) % this.maxCapacity;
      this.currentSize--;
    }

    return batch;
  }

  public size(): number {
    return this.currentSize;
  }

  public capacity(): number {
    return this.maxCapacity;
  }

  public clear(): void {
    this.buffer = new Array(this.maxCapacity);
    this.conflationMap.clear();
    this.head = 0;
    this.tail = 0;
    this.currentSize = 0;
  }
}
