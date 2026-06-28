import { useSyncExternalStore, useCallback } from "react";
import { AlertState } from "@/types/alerts";
import { useEngines } from "@/providers/EngineProvider";

/**
 * Targeted subscription hook for O(1) row rendering.
 * Guarantees that Row Y will not render when Row X flashes.
 */
export const useRowAlert = (rowId: string): AlertState | null => {
  const { alertEngine } = useEngines();

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      return alertEngine.store.subscribe(rowId, onStoreChange);
    },
    [rowId, alertEngine]
  );

  const getSnapshot = useCallback(
    () => alertEngine.store.get(rowId),
    [rowId, alertEngine]
  );

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};
