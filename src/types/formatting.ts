export type FormatterType = "currency" | "percent" | "integer";

export interface FormattedValue {
  raw: number;
  formatted: string;
  type: FormatterType;
}

export interface FormatterStrategy {
  format(value: number): string;
}
