import { TelemetryRow } from "@/types/domain";

export class SearchEngine {
  private tokens: string[] = [];
  
  // Fields explicitly required by the specification and examples
  private readonly searchFields: (keyof TelemetryRow)[] = [
    'project_name',
    'company_id',
    'implementation_partner',
    'country',
    'industry', // required for "fin" -> Financial Services example
    'status'    // required for "completed" example
  ];

  /**
   * Tokenizes, normalizes, and caches the query to avoid O(N) re-allocations
   */
  public setQuery(query: string): void {
    if (!query) {
      this.tokens = [];
      return;
    }

    this.tokens = query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(t => t.length > 0);
  }

  public hasQuery(): boolean {
    return this.tokens.length > 0;
  }

  /**
   * Hot loop search function.
   * Logical AND: Every token must match at least one searchable field.
   */
  public matches(row: any): boolean {
    if (this.tokens.length === 0) return true;

    // Normalize row fields once per comparison to avoid repeated allocations.
    // We use a pipe delimiter to prevent accidental cross-boundary matches.
    let combinedFields = '';
    for (let i = 0; i < this.searchFields.length; i++) {
      const val = row[this.searchFields[i]];
      if (val != null) {
        combinedFields += String(val).toLowerCase() + '|';
      }
    }

    // Every token must be found somewhere in the concatenated fields
    for (let i = 0; i < this.tokens.length; i++) {
      if (!combinedFields.includes(this.tokens[i])) {
        return false;
      }
    }

    return true;
  }
}
