export class FormattingMetrics {
  public totalCalls: number = 0;
  public cacheHits: number = 0;
  public cacheMisses: number = 0;
  public sanitizerCalls: number = 0;
  public invalidValues: number = 0;

  public recordCall() {
    if (process.env.NODE_ENV !== "production") this.totalCalls++;
  }

  public recordCacheHit() {
    if (process.env.NODE_ENV !== "production") this.cacheHits++;
  }

  public recordCacheMiss() {
    if (process.env.NODE_ENV !== "production") this.cacheMisses++;
  }

  public recordSanitizerCall() {
    if (process.env.NODE_ENV !== "production") this.sanitizerCalls++;
  }

  public recordInvalidValue() {
    if (process.env.NODE_ENV !== "production") this.invalidValues++;
  }

  public reset() {
    this.totalCalls = 0;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.sanitizerCalls = 0;
    this.invalidValues = 0;
  }
}

export const formattingMetrics = new FormattingMetrics();
