import React from 'react';
import { formattingEngine } from '@/engine/FormattingEngine';
import { useRowAlert } from '@/hooks/useRowAlert';

interface VirtualGridRowProps {
  poolIndex: number;
  logicalIndex: number;
  translateY: number;
  row: any; // RawStore object reference
  rowVersion: number;
  isHidden?: boolean;
}

export const VirtualGridRow = React.memo(({
  poolIndex,
  logicalIndex,
  translateY,
  row,
  rowVersion,
  isHidden
}: VirtualGridRowProps) => {
  
  const alertState = useRowAlert(row?.internal_uid || '');
  const alertClass = alertState && alertState.status !== 'none' 
    ? `grid-row-alert alert-${alertState.status}` 
    : '';

  // To preserve the DOM node for recycling, we never return null.
  // We absolutely position the row.
  return (
    <div 
      role="row" 
      aria-rowindex={logicalIndex + 1}
      style={{
        display: isHidden ? 'none' : undefined,
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '36px', // match GRID_CONFIG.rowHeight
        transform: `translate3d(0px, ${translateY}px, 0px)`,
        willChange: 'transform'
      }}
      className={`hover:bg-slate-800/50 transition-colors border-b border-slate-800/50 text-sm text-slate-300 bg-slate-900 grid grid-cols-7 w-full h-full items-center ${alertClass}`}
    >
      {row ? (
        <>
          <div role="gridcell" className="px-4 font-mono text-xs text-slate-500 truncate">{row.internal_uid}</div>
          <div role="gridcell" className="px-4 font-medium truncate">{row.project_id}</div>
          <div role="gridcell" className="px-4 text-green-400/90 truncate">{formattingEngine.format(row.budget_usd, 'currency').formatted}</div>
          <div role="gridcell" className="px-4 text-blue-400/90 truncate">{formattingEngine.format(row.roi_percent, 'percent').formatted}</div>
          <div role="gridcell" className="px-4 text-purple-400/90 truncate">{formattingEngine.format(row.employee_hours_saved, 'integer').formatted}</div>
          <div role="gridcell" className="px-4 truncate">
            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
              row.status === 'Running' || row.project_status === 'Running' ? 'bg-blue-500/20 text-blue-400' :
              row.status === 'Completed' || row.project_status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' :
              row.status === 'Failed' || row.project_status === 'Failed' ? 'bg-red-500/20 text-red-400' :
              'bg-slate-700/50 text-slate-300'
            }`}>
              {row.project_status || row.status}
            </span>
          </div>
          <div role="gridcell" className="px-4 text-slate-300 truncate">{formattingEngine.format(row.robots_deployed || 0, 'integer').formatted}</div>
        </>
      ) : (
        <div role="gridcell" className="px-4 col-span-7 text-slate-600">Loading...</div>
      )}
    </div>
  );
});

VirtualGridRow.displayName = 'VirtualGridRow';
