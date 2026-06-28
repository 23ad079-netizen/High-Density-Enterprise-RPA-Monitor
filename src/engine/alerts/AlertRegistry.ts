import { AlertPriority } from "@/types/alerts";

export class AlertRegistry {
  // Primitive map tracking id -> priority for zero allocation state checks
  private activeAlerts = new Map<string, AlertPriority>();

  public has(id: string): boolean {
    return this.activeAlerts.has(id);
  }

  public getPriority(id: string): AlertPriority {
    return (this.activeAlerts.get(id) || 0) as AlertPriority;
  }

  public register(id: string, priority: AlertPriority) {
    this.activeAlerts.set(id, priority);
  }

  public remove(id: string) {
    this.activeAlerts.delete(id);
  }
}
