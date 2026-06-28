import { FormatterType, FormattedValue, FormatterStrategy } from "@/types/formatting";
import { NumberSanitizer } from "./formatting/NumberSanitizer";
import { CurrencyFormatter, PercentFormatter, IntegerFormatter } from "./formatting/strategies";
import { formattingMetrics } from "./formatting/FormattingMetrics";

export class FormattingEngine {
  private strategies: Map<FormatterType, FormatterStrategy>;

  constructor() {
    this.strategies = new Map();
    // Lazy initialization of strategies ensures Intl instances are fetched from FormatterCache
    this.strategies.set("currency", new CurrencyFormatter());
    this.strategies.set("percent", new PercentFormatter());
    this.strategies.set("integer", new IntegerFormatter());
  }

  public format(value: any, type: FormatterType): FormattedValue {
    formattingMetrics.recordCall();

    const sanitized = NumberSanitizer.sanitize(value);
    
    // If it's a fallback string (NaN, Inf, etc.), return it directly
    if (typeof sanitized === "string") {
      return {
        raw: typeof value === "number" && !Number.isNaN(value) ? value : 0,
        formatted: sanitized,
        type
      };
    }

    const strategy = this.strategies.get(type);
    if (!strategy) {
      return { raw: sanitized, formatted: sanitized.toString(), type };
    }

    return {
      raw: sanitized,
      formatted: strategy.format(sanitized),
      type
    };
  }
}

export const formattingEngine = new FormattingEngine();
