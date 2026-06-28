export enum AlertPriority {
  NOTICE = 1,
  WARNING = 2,
  FATAL = 3,
}

export enum AlertStateStatus {
  NONE = "NONE",
  FLASHING = "FLASHING",
  ACTIVE = "ACTIVE",
  RECOVERING = "RECOVERING",
}

export interface AlertState {
  id: string;
  status: AlertStateStatus;
  priority: AlertPriority;
  tickId: number;
}
