import React, { useState, useEffect, useRef } from 'react';
import { FilterRule } from '@/types/rules';
import { MultiSelectDropdown } from './MultiSelectDropdown';
import { useEngines } from '@/providers/EngineProvider';

interface GridToolbarProps {
  filters: FilterRule[];
  options: Record<string, string[]>;
  onFilterChange: (rules: FilterRule[]) => void;
}

export const GridToolbar: React.FC<GridToolbarProps> = ({ filters, options, onFilterChange }) => {
  const { pipelineController } = useEngines();
  const [searchInput, setSearchInput] = useState('');
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, []);

  const handleGlobalSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchInput(val);
    
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      pipelineController.setSearch(val);
    }, 250);
  };

  // Local stateless-like handlers that instantly push new rule arrays.
  
  const handleTextSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const newFilters = filters.filter(f => f.columnId !== 'project_id');
    if (val) {
      newFilters.push({ columnId: 'project_id', operator: 'contains', value: val });
    }
    onFilterChange(newFilters);
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const newFilters = filters.filter(f => f.columnId !== 'project_status' && f.columnId !== 'status');
    if (val) {
      newFilters.push({ columnId: 'project_status', operator: 'equals', value: val });
    }
    onFilterChange(newFilters);
  };

  const handleNumberChange = (columnId: string, operator: 'greaterThan' | 'lessThan', val: string) => {
    let newFilters = filters.filter(f => !(f.columnId === columnId && f.operator === operator));
    if (val !== '') {
      newFilters.push({ columnId, operator, value: Number(val) });
    }
    onFilterChange(newFilters);
  };

  const handleReset = () => {
    onFilterChange([]);
  };

  const getValue = (columnId: string, operator: string) => {
    const rule = filters.find(f => (f.columnId === columnId || (columnId === 'project_status' && f.columnId === 'status')) && f.operator === operator);
    return rule ? String(rule.value) : '';
  };

  const handleCategoricalChange = (columnId: string, values: string[]) => {
    let newFilters = filters.filter(f => f.columnId !== columnId);
    if (values.length > 0) {
      newFilters.push({ columnId, operator: 'in', value: values });
    }
    onFilterChange(newFilters);
  };

  const getCategoricalValues = (columnId: string) => {
    const rule = filters.find(f => f.columnId === columnId && f.operator === 'in');
    return rule ? (rule.value as string[]) : [];
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 mb-4 flex flex-wrap gap-4 items-end">
      <div className="flex flex-col flex-grow min-w-[300px] w-full md:w-auto">
        <label className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">Search</label>
        <input 
          type="text" 
          className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500 w-full"
          placeholder="Search projects, company, partner, country..."
          value={searchInput}
          onChange={handleGlobalSearch}
        />
      </div>

      <div className="flex flex-col">
        <label className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">Project ID</label>
        <input 
          type="text" 
          className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
          placeholder="Search..."
          value={getValue('project_id', 'contains')}
          onChange={handleTextSearch}
        />
      </div>

      <div className="flex flex-col">
        <label className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">Status</label>
        <select 
          className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
          value={getValue('project_status', 'equals')}
          onChange={handleStatusChange}
        >
          <option value="">All</option>
          <option value="Running">Running</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="Failed">Failed</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      <div className="flex flex-col">
        <label className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">Budget Min</label>
        <input 
          type="number" 
          className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-sm text-white w-24 focus:outline-none focus:border-blue-500"
          placeholder="0"
          value={getValue('budget_usd', 'greaterThan')}
          onChange={e => handleNumberChange('budget_usd', 'greaterThan', e.target.value)}
        />
      </div>
      
      <div className="flex flex-col">
        <label className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">Budget Max</label>
        <input 
          type="number" 
          className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-sm text-white w-24 focus:outline-none focus:border-blue-500"
          placeholder="Max"
          value={getValue('budget_usd', 'lessThan')}
          onChange={e => handleNumberChange('budget_usd', 'lessThan', e.target.value)}
        />
      </div>

      <div className="flex flex-col">
        <label className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">ROI Min %</label>
        <input 
          type="number" 
          className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-sm text-white w-24 focus:outline-none focus:border-blue-500"
          placeholder="0"
          value={getValue('roi_percent', 'greaterThan')}
          onChange={e => handleNumberChange('roi_percent', 'greaterThan', e.target.value)}
        />
      </div>
      
      <div className="flex flex-col">
        <label className="text-xs text-slate-500 mb-1 font-semibold uppercase tracking-wider">ROI Max %</label>
        <input 
          type="number" 
          className="bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-sm text-white w-24 focus:outline-none focus:border-blue-500"
          placeholder="Max"
          value={getValue('roi_percent', 'lessThan')}
          onChange={e => handleNumberChange('roi_percent', 'lessThan', e.target.value)}
        />
      </div>

      <MultiSelectDropdown 
        label="Automation" 
        options={options.automation_type || []} 
        selectedValues={getCategoricalValues('automation_type')} 
        onChange={(v) => handleCategoricalChange('automation_type', v)} 
      />
      <MultiSelectDropdown 
        label="Department" 
        options={options.department || []} 
        selectedValues={getCategoricalValues('department')} 
        onChange={(v) => handleCategoricalChange('department', v)} 
      />
      <MultiSelectDropdown 
        label="Industry" 
        options={options.industry || []} 
        selectedValues={getCategoricalValues('industry')} 
        onChange={(v) => handleCategoricalChange('industry', v)} 
      />

      <div className="flex flex-col pb-[1px]">
        <button 
          onClick={handleReset}
          className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-1.5 px-4 border border-slate-700 rounded transition-colors"
        >
          Reset
        </button>
      </div>
    </div>
  );
};
