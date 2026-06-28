import { FormatterStrategy } from "@/types/formatting";
import { FormatterCache } from "./FormatterCache";

export class CurrencyFormatter implements FormatterStrategy {
  private formatter: Intl.NumberFormat;

  constructor() {
    this.formatter = FormatterCache.getFormatter("currency", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  public format(value: number): string {
    const clamped = Math.max(-1e15, Math.min(1e15, value));
    return this.formatter.format(clamped);
  }
}

export class PercentFormatter implements FormatterStrategy {
  private formatter: Intl.NumberFormat;

  constructor() {
    this.formatter = FormatterCache.getFormatter("percent", {
      style: "percent",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  public format(value: number): string {
    // Clamp extreme values that might break Intl for percentages
    const clamped = Math.max(-1e15, Math.min(1e15, value));
    return this.formatter.format(clamped);
  }
}

export class IntegerFormatter implements FormatterStrategy {
  private formatter: Intl.NumberFormat;

  constructor() {
    this.formatter = FormatterCache.getFormatter("integer", {
      style: "decimal",
      maximumFractionDigits: 0,
    });
  }

  public format(value: number): string {
    const clamped = Math.max(-1e15, Math.min(1e15, value));
    return this.formatter.format(clamped);
  }
}
