export type SortDirection = 1 | -1;

export interface SortConfig {
  field: string;
  direction: SortDirection;
}
