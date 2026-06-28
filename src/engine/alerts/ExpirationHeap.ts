export interface ExpirationNode {
  id: string;
  expiresAt: number;
  targetStatus: "ACTIVE" | "NONE";
}

export class ExpirationHeap {
  private heap: ExpirationNode[] = [];

  public insert(node: ExpirationNode) {
    this.heap.push(node);
    this.bubbleUp(this.heap.length - 1);
  }

  public peek(): ExpirationNode | null {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  public pop(): ExpirationNode | null {
    if (this.heap.length === 0) return null;
    const top = this.heap[0];
    const bottom = this.heap.pop();
    if (this.heap.length > 0 && bottom) {
      this.heap[0] = bottom;
      this.bubbleDown(0);
    }
    return top;
  }

  public size(): number {
    return this.heap.length;
  }

  private bubbleUp(index: number) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.heap[parentIndex].expiresAt <= this.heap[index].expiresAt) break;
      const temp = this.heap[parentIndex];
      this.heap[parentIndex] = this.heap[index];
      this.heap[index] = temp;
      index = parentIndex;
    }
  }

  private bubbleDown(index: number) {
    const length = this.heap.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let smallest = index;

      if (leftChild < length && this.heap[leftChild].expiresAt < this.heap[smallest].expiresAt) {
        smallest = leftChild;
      }
      if (rightChild < length && this.heap[rightChild].expiresAt < this.heap[smallest].expiresAt) {
        smallest = rightChild;
      }

      if (smallest === index) break;

      const temp = this.heap[index];
      this.heap[index] = this.heap[smallest];
      this.heap[smallest] = temp;
      index = smallest;
    }
  }
}
