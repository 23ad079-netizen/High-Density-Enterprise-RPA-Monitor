export type SortDirection = "asc" | "desc";

export interface SortRule {
  columnId: string;
  direction: SortDirection;
}

export interface FilterRule {
  columnId: string;
  operator: "equals" | "contains" | "greaterThan" | "lessThan" | "in";
  value: string | number | string[];
}

export interface SearchQuery {
  term: string;
  isActive: boolean;
}
