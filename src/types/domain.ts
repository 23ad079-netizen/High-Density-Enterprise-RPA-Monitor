export interface TelemetryRow {
  project_id?: string;
  internal_uid?: string;
  [key: string]: any;
}

export type IncomingBatch = TelemetryRow[];

export interface QueueItem {
  id: string;
  timestamp: number;
  payload: TelemetryRow;
}
