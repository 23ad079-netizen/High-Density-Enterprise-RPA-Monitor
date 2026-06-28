import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';
import { useEngines } from '@/providers/EngineProvider';
import { GridToolbar } from './GridToolbar';
import { VirtualGrid } from './VirtualGrid';
import { FilterRule } from '@/types/rules';
import { SortDirection, SortConfig } from '@/types/pipeline';

export const GridPanel: React.FC = () => {
  const { pipelineController, workspaceController } = useEngines();
  
  const layout = useSyncExternalStore(
    workspaceController.subscribe,
    workspaceController.getSnapshot,
    workspaceController.getServerSnapshot
  );

  const [filters, setFilters] = useState<FilterRule[]>([]);
  const [sortConfigs, setSortConfigs] = useState<SortConfig[]>([]);
  const [dictionary, setDictionary] = useState<Record<string, string[]>>({});
  
  const latestFilters = useRef(filters);
  const latestSortConfigs = useRef(sortConfigs);

  const lastSentFilters = useRef<FilterRule[]>([]);
  const lastSentSortConfigs = useRef<SortConfig[]>([]);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerDebounce = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      const filterChanged = latestFilters.current !== lastSentFilters.current;
      const sortChanged = latestSortConfigs.current !== lastSentSortConfigs.current;

      if (filterChanged) {
        pipelineController.setFilters(latestFilters.current);
        lastSentFilters.current = latestFilters.current;
      }
      
      if (sortChanged) {
        pipelineController.setSort(latestSortConfigs.current);
        lastSentSortConfigs.current = latestSortConfigs.current;
      }
    }, 250);
  }, [pipelineController]);

  const handleFilterChange = useCallback((newFilters: FilterRule[]) => {
    setFilters(newFilters);
    latestFilters.current = newFilters;
    triggerDebounce();
  }, [triggerDebounce]);

  const handleSortChange = useCallback((field: string, shiftKey: boolean) => {
    let next = [...latestSortConfigs.current];
    const existingIdx = next.findIndex(c => c.field === field);

    if (!shiftKey) {
      if (latestSortConfigs.current.length === 1 && latestSortConfigs.current[0].field === field) {
        if (latestSortConfigs.current[0].direction === 1) next = [{ field, direction: -1 }];
        else next = [];
      } else {
        next = [{ field, direction: 1 }];
      }
    } else {
      if (existingIdx !== -1) {
        const currentDir = next[existingIdx].direction;
        if (currentDir === 1) {
          next[existingIdx] = { field, direction: -1 };
        } else {
          next.splice(existingIdx, 1);
        }
      } else {
        next.push({ field, direction: 1 });
      }
    }
    
    latestSortConfigs.current = next;
    setSortConfigs(next);
    triggerDebounce();
  }, [triggerDebounce]);

  useEffect(() => {
    let mounted = true;
    pipelineController.getDictionary(['automation_type', 'department', 'industry']).then(dict => {
      if (mounted) {
        setDictionary(dict);
      }
    });
    
    return () => {
      mounted = false;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [pipelineController]);

  return (
    <div className="w-full flex flex-col">
      {layout.toolbarVisible && <GridToolbar filters={filters} options={dictionary} onFilterChange={handleFilterChange} />}
      {layout.gridVisible && (
        <VirtualGrid 
          activeSortField={sortConfigs as any} 
          activeSortDir={1} 
          onSortChange={handleSortChange as any} 
        />
      )}
    </div>
  );
};
