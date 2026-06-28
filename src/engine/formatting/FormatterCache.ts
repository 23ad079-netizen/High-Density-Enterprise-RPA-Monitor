import { FORMATTING_LOCALES } from "@/constants/formatting";
import { formattingMetrics } from "./FormattingMetrics";

export class FormatterCache {
  private static formatters = new Map<string, Intl.NumberFormat>();

  public static getFormatter(type: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
    const key = `${type}-${JSON.stringify(options)}`;
    
    if (this.formatters.has(key)) {
      formattingMetrics.recordCacheHit();
      return this.formatters.get(key)!;
    }

    formattingMetrics.recordCacheMiss();
    const formatter = new Intl.NumberFormat(FORMATTING_LOCALES.DEFAULT, options);
    this.formatters.set(key, formatter);
    
    return formatter;
  }
}
