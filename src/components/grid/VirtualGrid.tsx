import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useEngines } from '@/providers/EngineProvider';
import { VirtualGridRow } from './VirtualGridRow';
import { VirtualizationEngine } from '@/engine/VirtualizationEngine';
import { GridHeader } from './GridHeader';
import { SortDirection } from '@/types/pipeline';

interface VirtualGridProps {
  activeSortField: string | null;
  activeSortDir: SortDirection;
  onSortChange: (field: string, direction: SortDirection) => void;
}

export const VirtualGrid = React.memo(({ activeSortField, activeSortDir, onSortChange }: VirtualGridProps) => {
  const { viewportStore, rawStore, playbackController } = useEngines();
  const containerRef = useRef<HTMLDivElement>(null);

  const playbackSnapshot = useSyncExternalStore(
    playbackController.subscribe,
    playbackController.getSnapshot,
    playbackController.getSnapshot
  );
  
  const isPaused = playbackSnapshot.paused;

  const snapshot = useSyncExternalStore(
    (onStoreChange) => viewportStore.subscribe(onStoreChange),
    () => viewportStore.getSnapshot(),
    () => viewportStore.getSnapshot() // SSR safe
  );

  useEffect(() => {
    if (containerRef.current) {
      viewportStore.attachResizeObserver(containerRef.current);
    }
    return () => viewportStore.cleanup();
  }, [viewportStore]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    viewportStore.setScrollTop(e.currentTarget.scrollTop);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const { rowHeight, viewportHeight, scrollTop, totalHeight } = snapshot;
    const pageJump = viewportHeight;
    const rowJump = rowHeight;
    
    let newScrollTop = scrollTop;
    if (e.key === 'ArrowDown') newScrollTop += rowJump;
    if (e.key === 'ArrowUp') newScrollTop -= rowJump;
    if (e.key === 'PageDown') newScrollTop += pageJump;
    if (e.key === 'PageUp') newScrollTop -= pageJump;
    if (e.key === 'Home') newScrollTop = 0;
    if (e.key === 'End') newScrollTop = totalHeight;

    if (newScrollTop !== scrollTop) {
      e.preventDefault();
      containerRef.current.scrollTop = newScrollTop;
    }
  };

  const {
    poolSize,
    totalHeight,
    overscanStart,
    overscanEnd,
    rowHeight,
    indices
  } = snapshot;

  const rawData = rawStore.getSnapshot();
  const totalRows = indices.length;

  const poolRef = useRef<number[]>([]);
  if (poolRef.current.length !== poolSize) {
    poolRef.current = new Array(poolSize).fill(null);
  }
  const pool = poolRef.current;
  pool.fill(null as any); // Reset pool for this frame
  
  for (let i = overscanStart; i <= overscanEnd; i++) {
    if (i < 0 || i >= totalRows) continue;
    const poolIndex = VirtualizationEngine.mapPoolIndex(i, poolSize);
    pool[poolIndex] = i;
  }

  return (
    <div 
      className="mt-8 border border-slate-800 rounded-lg overflow-hidden bg-slate-900 shadow-xl flex flex-col h-[400px]"
      role="grid"
      aria-rowcount={totalRows + 1}
    >
      <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
        <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider">
          Filtered Rows: {totalRows}
        </h2>
        <span className="text-xs text-slate-500 font-mono">
          DOM Nodes: {poolSize} | Total Rows: {totalRows}
        </span>
      </div>
      
      {/* CSS Grid Header */}
      <div role="row" className="bg-slate-900 border-b border-slate-800 z-10 sticky top-0 grid grid-cols-7 w-full text-xs font-medium text-slate-400 uppercase tracking-wider h-[40px] items-center">
         <div role="columnheader" className="px-4 py-3 text-left">Internal UID</div>
         <div role="columnheader" className="px-4 py-3 text-left">Project ID</div>
         <GridHeader 
            field="budget_usd" 
            label="Budget" 
            activeField={activeSortField} 
            activeDirection={activeSortDir} 
            onSortChange={onSortChange} 
         />
         <GridHeader 
            field="roi_percent" 
            label="ROI %" 
            activeField={activeSortField} 
            activeDirection={activeSortDir} 
            onSortChange={onSortChange} 
         />
         <GridHeader 
            field="employee_hours_saved" 
            label="Hours Saved" 
            activeField={activeSortField} 
            activeDirection={activeSortDir} 
            onSortChange={onSortChange} 
         />
         <div role="columnheader" className="px-4 py-3 text-left">Status</div>
         <GridHeader 
            field="robots_deployed" 
            label="Robots" 
            activeField={activeSortField} 
            activeDirection={activeSortDir} 
            onSortChange={onSortChange} 
         />
      </div>

      <div 
        ref={containerRef}
        className={`${isPaused ? 'overflow-hidden' : 'overflow-auto'} flex-1 relative focus:outline-none min-h-0`}
        onScroll={isPaused ? undefined : handleScroll}
        onKeyDown={isPaused ? undefined : handleKeyDown}
        tabIndex={0}
        role="rowgroup"
      >
        <div style={{ height: `${totalHeight}px`, position: 'relative', width: '100%' }}>
          {pool.map((logicalIndex, poolIndex) => {
            const isHidden = logicalIndex === null;
            const safeLogicalIndex = isHidden ? 0 : logicalIndex;
            const translateY = isHidden ? 0 : VirtualizationEngine.calculateTranslateY(safeLogicalIndex, rowHeight);
            const dataIndex = isHidden ? -1 : indices[safeLogicalIndex];
            const row = isHidden ? null : rawData[dataIndex];
            const rowVersion = isHidden ? -1 : rawStore.getRowVersion(dataIndex);

            return (
              <VirtualGridRow
                key={poolIndex}
                poolIndex={poolIndex}
                logicalIndex={safeLogicalIndex}
                translateY={translateY}
                row={row}
                rowVersion={rowVersion}
                isHidden={isHidden}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
});

VirtualGrid.displayName = 'VirtualGrid';
