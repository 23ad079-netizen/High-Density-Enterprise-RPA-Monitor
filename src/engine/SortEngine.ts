import { SortConfig } from "@/types/pipeline";

export class SortEngine {
  private rules: SortConfig[];

  constructor() {
    this.rules = [];
  }

  public setRules(rules: SortConfig[]): void {
    this.rules = rules;
  }

  public sort(indices: Uint32Array, rawData: any[]): Uint32Array {
    if (this.rules.length === 0) return indices;

    // Use native Array.prototype.sort which is stable in V8,
    // but typed array sort stability is not fully guaranteed across engines.
    // Our ComparatorChain ensures stability by checking internal_uid.
    
    // Uint32Array.prototype.sort is in-place, but requires a comparator
    indices.sort((aIdx, bIdx) => {
      const a = rawData[aIdx];
      const b = rawData[bIdx];

      for (let i = 0; i < this.rules.length; i++) {
        const { field, direction } = this.rules[i];
        let aVal = a[field];
        let bVal = b[field];

        const aIsNull = aVal == null;
        const bIsNull = bVal == null;

        // 1. Safe null handling (nulls come first)
        if (aIsNull && bIsNull) continue;
        if (aIsNull && !bIsNull) return -1 * direction;
        if (!aIsNull && bIsNull) return 1 * direction;

        const typeA = typeof aVal;
        const typeB = typeof bVal;

        // 2. Numeric comparison
        if (typeA === 'number' && typeB === 'number') {
          if (aVal < bVal) return -1 * direction;
          if (aVal > bVal) return 1 * direction;
        } 
        // 3. String comparison
        else if (typeA === 'string' && typeB === 'string') {
          const cmp = aVal.localeCompare(bVal);
          if (cmp < 0) return -1 * direction;
          if (cmp > 0) return 1 * direction;
        } 
        // 4. Mixed types fallback (Deterministic String conversion)
        else {
          const strA = String(aVal);
          const strB = String(bVal);
          const cmp = strA.localeCompare(strB);
          if (cmp < 0) return -1 * direction;
          if (cmp > 0) return 1 * direction;
        }
      }

      // Mandatory deterministic fallback: internal_uid ASC
      if (a.internal_uid < b.internal_uid) return -1;
      if (a.internal_uid > b.internal_uid) return 1;
      
      return 0;
    });

    return indices;
  }
}
