/**
 * DerivedStore holds the index map representing the sorted/filtered dataset.
 */
export class DerivedStore {
  private indices: Uint32Array;
  private listeners: Set<() => void>;
  private version: number;

  constructor() {
    this.indices = new Uint32Array(0);
    this.listeners = new Set();
    this.version = 0;
  }

  public getIndices(): Uint32Array {
    return this.indices;
  }

  public setIndices(newIndices: Uint32Array): void {
    this.indices = newIndices;
    this.version++;
    this.listeners.forEach(l => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getVersion(): number {
    return this.version;
  }
}
