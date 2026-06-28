import { FilterRule } from "@/types/rules";
import { TelemetryRow } from "@/types/domain";

/**
 * FilterEngine applies an array of filter rules to the raw store,
 * returning a filtered set of indices. Designed to run in a Web Worker.
 */
export class FilterEngine {
  private rules: FilterRule[];
  private compiledSets: Map<number, Set<string>>;

  constructor() {
    this.rules = [];
    this.compiledSets = new Map();
  }

  /**
   * Sets the active filter rules.
   */
  public setRules(rules: FilterRule[]): void {
    this.rules = rules;
    this.compiledSets.clear();
    for (let i = 0; i < rules.length; i++) {
      if (rules[i].operator === "in" && Array.isArray(rules[i].value)) {
        this.compiledSets.set(i, new Set(rules[i].value as string[]));
      }
    }
  }

  /**
   * Applies the rules against the raw dataset directly into the provided workspace.
   * Returns the count of passing indices.
   */
  public apply(rawStoreData: TelemetryRow[], workspace: Uint32Array): number {
    let count = 0;
    
    // Empty Filter Fast Path
    if (this.rules.length === 0) {
      for (let i = 0; i < rawStoreData.length; i++) {
        workspace[count++] = i;
      }
      return count;
    }

    // Evaluation Path
    for (let i = 0; i < rawStoreData.length; i++) {
      const row = rawStoreData[i] as any;
      if (!row) continue;

      let pass = true;
      for (let j = 0; j < this.rules.length; j++) {
        const rule = this.rules[j];
        const val = row[rule.columnId];
        
        switch (rule.operator) {
          case "equals":
            if (val !== rule.value) pass = false;
            break;
          case "contains":
            if (val == null || !String(val).toLowerCase().includes(String(rule.value).toLowerCase())) pass = false;
            break;
          case "greaterThan":
            if (val == null || Number(val) <= Number(rule.value)) pass = false;
            break;
          case "lessThan":
            if (val == null || Number(val) >= Number(rule.value)) pass = false;
            break;
          case "in":
            const set = this.compiledSets.get(j);
            if (set && val != null && !set.has(val)) pass = false;
            break;
        }
        
        if (!pass) break;
      }
      
      if (pass) {
        workspace[count++] = i;
      }
    }
    
    return count;
  }
}
