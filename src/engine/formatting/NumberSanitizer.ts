import { FORMATTING_FALLBACKS } from "@/constants/formatting";
import { formattingMetrics } from "./FormattingMetrics";

export class NumberSanitizer {
  public static sanitize(value: any): number | string {
    formattingMetrics.recordSanitizerCall();

    if (value === null) {
      formattingMetrics.recordInvalidValue();
      return FORMATTING_FALLBACKS.NULL;
    }
    if (value === undefined) {
      formattingMetrics.recordInvalidValue();
      return FORMATTING_FALLBACKS.UNDEFINED;
    }
    if (value === "") {
      formattingMetrics.recordInvalidValue();
      return FORMATTING_FALLBACKS.NAN;
    }

    const num = typeof value === "number" ? value : Number(value);

    if (Number.isNaN(num)) {
      formattingMetrics.recordInvalidValue();
      return FORMATTING_FALLBACKS.NAN;
    }
    if (num === Infinity) {
      formattingMetrics.recordInvalidValue();
      return FORMATTING_FALLBACKS.INFINITY;
    }
    if (num === -Infinity) {
      formattingMetrics.recordInvalidValue();
      return FORMATTING_FALLBACKS.NEGATIVE_INFINITY;
    }

    return num;
  }
}
