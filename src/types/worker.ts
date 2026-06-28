export type WorkerMessageType = "INIT" | "UPDATE_DATA" | "APPLY_SORT" | "APPLY_FILTER";

export interface WorkerMessage {
  type: WorkerMessageType;
  payload?: any;
}

export interface WorkerResponse {
  type: WorkerMessageType;
  success: boolean;
  data?: any;
  error?: string;
}
