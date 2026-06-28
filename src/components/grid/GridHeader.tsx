import React from 'react';
import { SortConfig } from '@/types/pipeline';

interface GridHeaderProps {
  field: string;
  label: string;
  activeField: any;
  activeDirection: any;
  onSortChange: any;
}

export const GridHeader: React.FC<GridHeaderProps> = ({ 
  field, 
  label, 
  activeField, 
  onSortChange 
}) => {
  const sortConfigs = (Array.isArray(activeField) ? activeField : []) as SortConfig[];
  const configIndex = sortConfigs.findIndex(c => c.field === field);
  const isActive = configIndex !== -1;
  const activeDirection = isActive ? sortConfigs[configIndex].direction : 1;
  const priorityStr = isActive ? ` (${configIndex + 1})` : '';

  const handleClick = (e: React.MouseEvent) => {
    onSortChange(field, e.shiftKey);
  };

  return (
    <div 
      role="columnheader"
      className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-slate-800 select-none transition-colors"
      onClick={handleClick}
    >
      <div className="flex items-center space-x-1">
        <span>{label}</span>
        {isActive && (
          <span className="text-blue-400 font-bold ml-1 whitespace-nowrap">
            {activeDirection === 1 ? '▲' : '▼'}{priorityStr}
          </span>
        )}
      </div>
    </div>
  );
};
