import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import DataEditor, {
  type GridCell,
  GridCellKind,
  type GridColumn,
  type Item,
  type EditableGridCell,
  type GridSelection,
  CompactSelection,
  type DataEditorRef,
  type CellClickedEventArgs,
  type Rectangle,
  type FillHandleDirection,
} from '@glideapps/glide-data-grid';

// Import Glide Data Grid styles (essential for proper rendering)
// NOTE: Users must import '@glideapps/glide-data-grid/dist/index.css' separately
// We don't bundle it here to avoid CSS @import resolution issues

// Import component styles
import './DataGridEnterprise.css';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Base interface for row data - all data must have an id field
 */
export interface BaseRowData {
  id: number;
}

/**
 * Column configuration with enterprise features
 */
export interface DataGridColumn<T extends BaseRowData> {
  field: Extract<keyof T, string>;
  headerName: string;
  editable?: boolean;
  width?: number;
  flex?: number;
  filter?: 'text' | 'number' | 'set';
  pinned?: 'left' | 'right' | null;
  hide?: boolean;
  sortable?: boolean;
  resizable?: boolean;
  enableRowGroup?: boolean;
  cellRenderer?: (value: any, row: T) => React.ReactNode;
  valueFormatter?: (value: any) => string;
  valueGetter?: (row: T) => any;
}

/**
 * Validation error object
 */
export interface ValidationError<T extends BaseRowData> {
  field: Extract<keyof T, string>;
  message: string;
}

/**
 * Props for the DataGrid component
 */
export interface DataGridProps<T extends BaseRowData> {
  data: T[];
  columns: DataGridColumn<T>[];
  onSave?: (data: T[]) => Promise<void>;
  validate?: (row: T) => ValidationError<T> | null;
  createEmptyRow?: () => Omit<T, 'id'>;
  title?: string;
  subtitle?: string;
  enableHistory?: boolean;
  enableKeyboardShortcuts?: boolean;
  maxHistorySize?: number;
  batchSize?: number;
  enableExport?: boolean;
  enableRowGrouping?: boolean;
  defaultGroupBy?: Extract<keyof T, string>[];
  onDataChange?: (data: T[]) => void;
}

/**
 * History state for undo/redo
 */
interface HistoryState<T> {
  data: T[];
  timestamp: number;
}

/**
 * Filter configuration for a column
 */
interface ColumnFilter {
  type: 'text' | 'number' | 'set';
  condition?: 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'greaterThan' | 'lessThan' | 'between';
  value?: string | number;
  value2?: string | number;
  values?: Set<string>;
}

/**
 * Column menu state
 */
interface ColumnMenu {
  col: number;
  bounds: Rectangle;
  type: 'main' | 'filter' | 'columns';
}

/**
 * Sort configuration
 */
interface SortConfig<T> {
  field: Extract<keyof T, string>;
  direction: 'asc' | 'desc';
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function exportToCSV<T extends BaseRowData>(data: T[], columns: DataGridColumn<T>[], filename: string = 'data.csv') {
  const visibleColumns = columns.filter(col => !col.hide);
  const headers = visibleColumns.map(col => col.headerName).join(',');
  const rows = data.map(row => 
    visibleColumns.map(col => {
      const value = row[col.field];
      const formatted = col.valueFormatter ? col.valueFormatter(value) : value;
      const stringValue = String(formatted ?? '');
      return stringValue.includes(',') || stringValue.includes('"') 
        ? `"${stringValue.replace(/"/g, '""')}"` 
        : stringValue;
    }).join(',')
  ).join('\n');
  
  const csv = `${headers}\n${rows}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function getUniqueValues<T extends BaseRowData>(data: T[], field: Extract<keyof T, string>): string[] {
  const values = new Set<string>();
  data.forEach(row => {
    const value = row[field];
    if (value !== null && value !== undefined) {
      values.add(String(value));
    }
  });
  return Array.from(values).sort();
}

// ============================================================================
// COLUMN HEADER MENU COMPONENT
// ============================================================================

interface ColumnHeaderMenuProps<T extends BaseRowData> {
  column: DataGridColumn<T>;
  columnIndex: number;
  bounds: Rectangle;
  onClose: () => void;
  onSort: (direction: 'asc' | 'desc') => void;
  onPin: (position: 'left' | 'right' | null) => void;
  onAutosize: (all: boolean) => void;
  onGroupBy: () => void;
  onShowFilterMenu: () => void;
  onShowColumnsMenu: () => void;
  onResetColumns: () => void;
  currentSort?: SortConfig<T>;
}

function ColumnHeaderMenu<T extends BaseRowData>({
  column,
  bounds,
  onClose,
  onSort,
  onPin,
  onAutosize,
  onGroupBy,
  onShowFilterMenu,
  onShowColumnsMenu,
  onResetColumns,
  currentSort,
}: ColumnHeaderMenuProps<T>) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: bounds.x,
    top: bounds.y + bounds.height + 4,
    zIndex: 10000,
  };

  const isSortedAsc = currentSort?.field === column.field && currentSort?.direction === 'asc';
  const isSortedDesc = currentSort?.field === column.field && currentSort?.direction === 'desc';

  return (
    <div ref={menuRef} className="custom-context-menu" style={menuStyle}>
      <div className={`menu-item ${isSortedAsc ? 'active' : ''}`} onClick={() => { onSort('asc'); onClose(); }}>
        ↑ Sort Ascending
      </div>
      <div className={`menu-item ${isSortedDesc ? 'active' : ''}`} onClick={() => { onSort('desc'); onClose(); }}>
        ↓ Sort Descending
      </div>
      <div className="menu-separator" />
      <div className="menu-item" onClick={() => { onPin(column.pinned === 'left' ? null : 'left'); onClose(); }}>
        📌 {column.pinned === 'left' ? 'Unpin' : 'Pin Left'}
      </div>
      <div className="menu-item" onClick={() => { onPin(column.pinned === 'right' ? null : 'right'); onClose(); }}>
        📌 {column.pinned === 'right' ? 'Unpin' : 'Pin Right'}
      </div>
      <div className="menu-separator" />
      <div className="menu-item" onClick={() => { onAutosize(false); onClose(); }}>
        ↔️ Autosize This Column
      </div>
      <div className="menu-item" onClick={() => { onAutosize(true); onClose(); }}>
        ↔️ Autosize All Columns
      </div>
      <div className="menu-separator" />
      {column.enableRowGroup && (
        <>
          <div className="menu-item" onClick={() => { onGroupBy(); onClose(); }}>
            📊 Group by {column.headerName}
          </div>
          <div className="menu-separator" />
        </>
      )}
      <div className="menu-item" onClick={() => { onShowFilterMenu(); }}>
        🔍 Filter...
      </div>
      <div className="menu-item" onClick={() => { onShowColumnsMenu(); }}>
        👁️ Choose Columns...
      </div>
      <div className="menu-separator" />
      <div className="menu-item" onClick={() => { onResetColumns(); onClose(); }}>
        🔄 Reset Columns
      </div>
    </div>
  );
}

// ============================================================================
// SET FILTER MENU COMPONENT
// ============================================================================

interface SetFilterMenuProps<T extends BaseRowData> {
  column: DataGridColumn<T>;
  bounds: Rectangle;
  data: T[];
  currentFilter: ColumnFilter | undefined;
  onFilterChange: (filter: ColumnFilter | null) => void;
  onClose: () => void;
}

function SetFilterMenu<T extends BaseRowData>({
  column,
  bounds,
  data,
  currentFilter,
  onFilterChange,
  onClose,
}: SetFilterMenuProps<T>) {
  const uniqueValues = useMemo(() => getUniqueValues(data, column.field), [data, column.field]);
  const [selectedValues, setSelectedValues] = useState<Set<string>>(
    currentFilter?.values || new Set(uniqueValues)
  );
  const [searchTerm, setSearchTerm] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const filteredValues = uniqueValues.filter(value =>
    value.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggle = (value: string) => {
    const newSelected = new Set(selectedValues);
    if (newSelected.has(value)) {
      newSelected.delete(value);
    } else {
      newSelected.add(value);
    }
    setSelectedValues(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedValues.size === uniqueValues.length) {
      setSelectedValues(new Set());
    } else {
      setSelectedValues(new Set(uniqueValues));
    }
  };

  const handleApply = () => {
    if (selectedValues.size === 0 || selectedValues.size === uniqueValues.length) {
      onFilterChange(null);
    } else {
      onFilterChange({ type: 'set', values: selectedValues });
    }
  };

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: bounds.x,
    top: bounds.y + bounds.height + 4,
    zIndex: 10000,
  };

  return (
    <div ref={menuRef} className="column-filter-menu set-filter-menu" style={menuStyle}>
      <div className="filter-menu-header">
        <strong>Text Filter</strong>
      </div>
      <div className="filter-menu-body">
        <div className="filter-row">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="filter-search-input"
            autoFocus
          />
        </div>
        <div className="filter-values-list">
          <label className="filter-checkbox-item">
            <input
              type="checkbox"
              checked={selectedValues.size === uniqueValues.length}
              onChange={handleSelectAll}
            />
            <span className="checkbox-label">(Select All)</span>
          </label>
          {filteredValues.map((value) => (
            <label key={value} className="filter-checkbox-item">
              <input
                type="checkbox"
                checked={selectedValues.has(value)}
                onChange={() => handleToggle(value)}
              />
              <span className="checkbox-label">{value}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="filter-menu-footer">
        <button className="btn btn-secondary btn-sm" onClick={() => onFilterChange(null)}>
          Clear
        </button>
        <button className="btn btn-primary btn-sm" onClick={handleApply}>
          Apply
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// RANGE FILTER MENU COMPONENT
// ============================================================================

interface RangeFilterMenuProps<T extends BaseRowData> {
  column: DataGridColumn<T>;
  bounds: Rectangle;
  currentFilter: ColumnFilter | undefined;
  onFilterChange: (filter: ColumnFilter | null) => void;
  onClose: () => void;
}

function RangeFilterMenu<T extends BaseRowData>({
  column,
  bounds,
  currentFilter,
  onFilterChange,
  onClose,
}: RangeFilterMenuProps<T>) {
  const [filterType, setFilterType] = useState<'text' | 'number'>(
    (currentFilter?.type === 'text' || currentFilter?.type === 'number') 
      ? currentFilter.type 
      : (column.filter === 'number' ? 'number' : 'text')
  );
  const [condition, setCondition] = useState<ColumnFilter['condition']>(
    currentFilter?.condition || (filterType === 'number' ? 'equals' : 'contains')
  );
  const [value, setValue] = useState<string>(
    currentFilter?.value !== undefined ? String(currentFilter.value) : ''
  );
  const [value2, setValue2] = useState<string>(
    currentFilter?.value2 !== undefined ? String(currentFilter.value2) : ''
  );

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleApply = () => {
    if (!value) {
      onFilterChange(null);
      return;
    }
    const filter: ColumnFilter = {
      type: filterType,
      condition,
      value: filterType === 'number' ? parseFloat(value) : value,
      value2: condition === 'between' && value2 ? (filterType === 'number' ? parseFloat(value2) : value2) : undefined,
    };
    onFilterChange(filter);
  };

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: bounds.x,
    top: bounds.y + bounds.height + 4,
    zIndex: 10000,
  };

  return (
    <div ref={menuRef} className="column-filter-menu" style={menuStyle}>
      <div className="filter-menu-header">
        <strong>Filter: {column.headerName}</strong>
      </div>
      <div className="filter-menu-body">
        <div className="filter-row">
          <label>Type:</label>
          <select
            value={filterType}
            onChange={(e) => {
              const newType = e.target.value as 'text' | 'number';
              setFilterType(newType);
              setCondition(newType === 'number' ? 'equals' : 'contains');
            }}
          >
            <option value="text">Text</option>
            <option value="number">Number</option>
          </select>
        </div>
        <div className="filter-row">
          <label>Condition:</label>
          <select value={condition} onChange={(e) => setCondition(e.target.value as ColumnFilter['condition'])}>
            {filterType === 'text' ? (
              <>
                <option value="contains">Contains</option>
                <option value="equals">Equals</option>
                <option value="startsWith">Starts with</option>
                <option value="endsWith">Ends with</option>
              </>
            ) : (
              <>
                <option value="equals">Equals</option>
                <option value="greaterThan">Greater than</option>
                <option value="lessThan">Less than</option>
                <option value="between">Between</option>
              </>
            )}
          </select>
        </div>
        <div className="filter-row">
          <label>Value:</label>
          <input
            type={filterType === 'number' ? 'number' : 'text'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter value..."
            autoFocus
          />
        </div>
        {condition === 'between' && (
          <div className="filter-row">
            <label>Value 2:</label>
            <input
              type={filterType === 'number' ? 'number' : 'text'}
              value={value2}
              onChange={(e) => setValue2(e.target.value)}
              placeholder="Enter second value..."
            />
          </div>
        )}
      </div>
      <div className="filter-menu-footer">
        <button className="btn btn-secondary btn-sm" onClick={() => onFilterChange(null)}>
          Clear
        </button>
        <button className="btn btn-primary btn-sm" onClick={handleApply}>
          Apply
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// COLUMNS VISIBILITY MENU
// ============================================================================

interface ColumnsMenuProps<T extends BaseRowData> {
  columns: DataGridColumn<T>[];
  bounds: Rectangle;
  onClose: () => void;
  onToggleColumn: (field: Extract<keyof T, string>) => void;
}

function ColumnsMenu<T extends BaseRowData>({
  columns,
  bounds,
  onClose,
  onToggleColumn,
}: ColumnsMenuProps<T>) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: bounds.x,
    top: bounds.y + bounds.height + 4,
    zIndex: 10000,
  };

  return (
    <div ref={menuRef} className="column-filter-menu columns-menu" style={menuStyle}>
      <div className="filter-menu-header">
        <strong>Choose Columns</strong>
      </div>
      <div className="filter-menu-body">
        <div className="filter-values-list">
          {columns.map((column) => (
            <label key={String(column.field)} className="filter-checkbox-item">
              <input
                type="checkbox"
                checked={!column.hide}
                onChange={() => onToggleColumn(column.field)}
              />
              <span className="checkbox-label">{column.headerName}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="filter-menu-footer">
        <button className="btn btn-primary btn-sm" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function DataGrid<T extends BaseRowData>({
  data: initialData,
  columns: initialColumns,
  onSave,
  validate,
  createEmptyRow,
  title = 'Data Grid',
  subtitle,
  enableHistory = true,
  enableKeyboardShortcuts = true,
  maxHistorySize = 50,
  enableExport = true,
  enableRowGrouping = false,
  defaultGroupBy = [],
  onDataChange,
}: DataGridProps<T>) {
  // ============================================================================
  // STATE
  // ============================================================================

  const [data, setData] = useState<T[]>(initialData);
  const [columns, setColumns] = useState<DataGridColumn<T>[]>(initialColumns);
  const [columnFilters, setColumnFilters] = useState<Map<Extract<keyof T, string>, ColumnFilter>>(new Map());
  const [sortConfig, setSortConfig] = useState<SortConfig<T> | null>(null);
  const [groupBy, setGroupBy] = useState<Extract<keyof T, string>[]>(defaultGroupBy);
  const [history, setHistory] = useState<HistoryState<T>[]>([{ data: initialData, timestamp: Date.now() }]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selection, setSelection] = useState<GridSelection>({
    rows: CompactSelection.empty(),
    columns: CompactSelection.empty(),
  });
  const [columnMenu, setColumnMenu] = useState<ColumnMenu | undefined>();
  const [showContextMenu, setShowContextMenu] = useState<{ x: number; y: number; row: number } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const gridRef = useRef<DataEditorRef>(null);
  const lastRightClickPos = useRef<{ x: number; y: number } | null>(null);
  const nextIdRef = useRef(Math.max(...initialData.map(r => r.id), 0) + 1);

  // ============================================================================
  // DATA PROCESSING
  // ============================================================================

  const filteredData = useMemo(() => {
    let result = [...data];

    columnFilters.forEach((filter, field) => {
      if (filter.type === 'set' && filter.values) {
        result = result.filter(row => filter.values!.has(String(row[field])));
      } else if (filter.condition && filter.value !== undefined) {
        result = result.filter(row => {
          const value = row[field];
          const filterValue = filter.value!;

          if (filter.type === 'number') {
            const numValue = Number(value);
            const numFilter = Number(filterValue);
            switch (filter.condition) {
              case 'equals': return numValue === numFilter;
              case 'greaterThan': return numValue > numFilter;
              case 'lessThan': return numValue < numFilter;
              case 'between': return numValue >= numFilter && numValue <= Number(filter.value2 || 0);
              default: return true;
            }
          } else {
            const strValue = String(value).toLowerCase();
            const strFilter = String(filterValue).toLowerCase();
            switch (filter.condition) {
              case 'contains': return strValue.includes(strFilter);
              case 'equals': return strValue === strFilter;
              case 'startsWith': return strValue.startsWith(strFilter);
              case 'endsWith': return strValue.endsWith(strFilter);
              default: return true;
            }
          }
        });
      }
    });

    if (sortConfig) {
      result.sort((a, b) => {
        const aVal = a[sortConfig.field];
        const bVal = b[sortConfig.field];
        if (aVal === bVal) return 0;
        const comparison = aVal < bVal ? -1 : 1;
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }

    return result;
  }, [data, columnFilters, sortConfig]);

  // FIX: Prepare columns for Glide with proper width and hasMenu
  const visibleColumns = useMemo(() => columns.filter(col => !col.hide), [columns]);
  
  const glideColumns: GridColumn[] = useMemo(() => {
    return visibleColumns.map((col): GridColumn => ({
      id: String(col.field),
      title: col.headerName,
      width: col.width ?? 150, // FIX: Default width if not specified
      grow: col.flex,
      hasMenu: true, // FIX: Enable header menu icon
    }));
  }, [visibleColumns]);

  // ============================================================================
  // CELL CONTENT
  // ============================================================================

  const getCellContent = useCallback(
    ([col, row]: Item): GridCell => {
      const rowData = filteredData[row];
      if (!rowData) {
        return {
          kind: GridCellKind.Text,
          data: '',
          displayData: '',
          allowOverlay: false,
        };
      }

      const column = visibleColumns[col];
      const value = rowData[column.field];
      const displayValue = column.valueFormatter 
        ? column.valueFormatter(value)
        : value !== null && value !== undefined 
          ? String(value) 
          : '';

      return {
        kind: GridCellKind.Text,
        data: displayValue,
        displayData: displayValue,
        allowOverlay: column.editable ?? false,
        readonly: !column.editable,
      };
    },
    [filteredData, visibleColumns]
  );

  // ============================================================================
  // HISTORY MANAGEMENT
  // ============================================================================

  const addToHistory = useCallback((newData: T[]) => {
    if (!enableHistory) return;

    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push({ data: newData, timestamp: Date.now() });
      
      if (newHistory.length > maxHistorySize) {
        return newHistory.slice(newHistory.length - maxHistorySize);
      }
      
      return newHistory;
    });
    
    setHistoryIndex(prev => Math.min(prev + 1, maxHistorySize - 1));
  }, [enableHistory, historyIndex, maxHistorySize]);

  // ============================================================================
  // EDITING - Single cell edit
  // ============================================================================

  const onCellEdited = useCallback(
    ([col, row]: Item, newValue: EditableGridCell) => {
      if (newValue.kind !== GridCellKind.Text) return;

      const column = visibleColumns[col];
      const rowData = filteredData[row];
      
      const originalIndex = data.findIndex(r => r.id === rowData.id);
      if (originalIndex === -1) return;

      const updatedData = [...data];
      updatedData[originalIndex] = {
        ...updatedData[originalIndex],
        [column.field]: newValue.data,
      };

      setData(updatedData);
      addToHistory(updatedData);
      onDataChange?.(updatedData);
    },
    [data, filteredData, visibleColumns, onDataChange, addToHistory]
  );

  // ============================================================================
  // FIX: FILL HANDLE - Multi-cell edit for drag-fill operations
  // ============================================================================

  const onCellsEdited = useCallback(
    (newValues: readonly { location: Item; value: EditableGridCell }[]) => {
      if (newValues.length === 0) return true;

      const updatedData = [...data];
      let hasChanges = false;

      for (const { location: [col, row], value: newValue } of newValues) {
        if (newValue.kind !== GridCellKind.Text) continue;

        const column = visibleColumns[col];
        if (!column?.editable) continue;

        const rowData = filteredData[row];
        if (!rowData) continue;

        const originalIndex = data.findIndex(r => r.id === rowData.id);
        if (originalIndex === -1) continue;

        updatedData[originalIndex] = {
          ...updatedData[originalIndex],
          [column.field]: newValue.data,
        };
        hasChanges = true;
      }

      if (hasChanges) {
        setData(updatedData);
        addToHistory(updatedData);
        onDataChange?.(updatedData);
      }

      return true;
    },
    [data, filteredData, visibleColumns, onDataChange, addToHistory]
  );

  // ============================================================================
  // FIX: FILL HANDLE PATTERN - Define how values are filled
  // ============================================================================

  const onFillPattern = useCallback(
    (
      _fillDestination: Item,
      fillSource: Item,
      _patternSource: readonly Item[],
      _direction: FillHandleDirection
    ): EditableGridCell | undefined => {
      const [sourceCol, sourceRow] = fillSource;
      const sourceRowData = filteredData[sourceRow];
      if (!sourceRowData) return undefined;

      const column = visibleColumns[sourceCol];
      if (!column) return undefined;

      const sourceValue = sourceRowData[column.field];
      const displayValue = column.valueFormatter 
        ? column.valueFormatter(sourceValue)
        : sourceValue !== null && sourceValue !== undefined 
          ? String(sourceValue) 
          : '';

      return {
        kind: GridCellKind.Text,
        data: displayValue,
        displayData: displayValue,
        allowOverlay: true,
      };
    },
    [filteredData, visibleColumns]
  );

  // ============================================================================
  // UNDO/REDO
  // ============================================================================

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setData(history[newIndex].data);
      setHistoryIndex(newIndex);
      onDataChange?.(history[newIndex].data);
    }
  }, [history, historyIndex, onDataChange]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setData(history[newIndex].data);
      setHistoryIndex(newIndex);
      onDataChange?.(history[newIndex].data);
    }
  }, [history, historyIndex, onDataChange]);

  // ============================================================================
  // ROW OPERATIONS
  // ============================================================================

  const handleAddRow = useCallback(() => {
    if (!createEmptyRow) return;

    const newRow = {
      ...createEmptyRow(),
      id: nextIdRef.current++,
    } as T;

    const updatedData = [...data, newRow];
    setData(updatedData);
    addToHistory(updatedData);
    onDataChange?.(updatedData);
  }, [data, createEmptyRow, onDataChange, addToHistory]);

  const handleDeleteRows = useCallback(() => {
    const selectedRows = Array.from(selection.rows);
    const updatedData = data.filter((_, index) => !selectedRows.includes(index));
    
    setData(updatedData);
    addToHistory(updatedData);
    setSelection({ rows: CompactSelection.empty(), columns: CompactSelection.empty() });
    setShowContextMenu(null);
    onDataChange?.(updatedData);
  }, [data, selection, onDataChange, addToHistory]);

  const handleDuplicateRow = useCallback((rowIndex: number) => {
    const rowToDuplicate = filteredData[rowIndex];
    const originalIndex = data.findIndex(r => r.id === rowToDuplicate.id);
    
    if (originalIndex === -1) return;

    const newRow = {
      ...rowToDuplicate,
      id: nextIdRef.current++,
    };

    const updatedData = [...data];
    updatedData.splice(originalIndex + 1, 0, newRow);
    
    setData(updatedData);
    addToHistory(updatedData);
    setShowContextMenu(null);
    onDataChange?.(updatedData);
  }, [data, filteredData, onDataChange, addToHistory]);

  const handleInsertRowAbove = useCallback((rowIndex: number) => {
    if (!createEmptyRow) return;

    const rowData = filteredData[rowIndex];
    const originalIndex = data.findIndex(r => r.id === rowData.id);
    
    if (originalIndex === -1) return;

    const newRow = {
      ...createEmptyRow(),
      id: nextIdRef.current++,
    } as T;

    const updatedData = [...data];
    updatedData.splice(originalIndex, 0, newRow);
    
    setData(updatedData);
    addToHistory(updatedData);
    setShowContextMenu(null);
    onDataChange?.(updatedData);
  }, [data, filteredData, createEmptyRow, onDataChange, addToHistory]);

  const handleInsertRowBelow = useCallback((rowIndex: number) => {
    if (!createEmptyRow) return;

    const rowData = filteredData[rowIndex];
    const originalIndex = data.findIndex(r => r.id === rowData.id);
    
    if (originalIndex === -1) return;

    const newRow = {
      ...createEmptyRow(),
      id: nextIdRef.current++,
    } as T;

    const updatedData = [...data];
    updatedData.splice(originalIndex + 1, 0, newRow);
    
    setData(updatedData);
    addToHistory(updatedData);
    setShowContextMenu(null);
    onDataChange?.(updatedData);
  }, [data, filteredData, createEmptyRow, onDataChange, addToHistory]);

  // ============================================================================
  // COLUMN OPERATIONS
  // ============================================================================

  const handleSort = useCallback((field: Extract<keyof T, string>, direction: 'asc' | 'desc') => {
    setSortConfig({ field, direction });
  }, []);

  const handlePin = useCallback((columnIndex: number, position: 'left' | 'right' | null) => {
    setColumns(prev => {
      const updated = [...prev];
      updated[columnIndex] = { ...updated[columnIndex], pinned: position };
      return updated;
    });
  }, []);

  const handleAutosize = useCallback((all: boolean) => {
    setColumns(prev => {
      return prev.map((col, idx) => ({
        ...col,
        width: all || idx === columnMenu?.col ? undefined : col.width,
        flex: all || idx === columnMenu?.col ? 1 : col.flex,
      }));
    });
  }, [columnMenu]);

  const handleGroupBy = useCallback((field: Extract<keyof T, string>) => {
    setGroupBy(prev => {
      if (prev.includes(field)) {
        return prev.filter(f => f !== field);
      }
      return [...prev, field];
    });
  }, []);

  const handleToggleColumn = useCallback((field: Extract<keyof T, string>) => {
    setColumns(prev => {
      return prev.map(col => {
        if (col.field === field) {
          return { ...col, hide: !col.hide };
        }
        return col;
      });
    });
  }, []);

  const handleResetColumns = useCallback(() => {
    setColumns(initialColumns);
    setSortConfig(null);
    setColumnFilters(new Map());
  }, [initialColumns]);

  // ============================================================================
  // FILTER OPERATIONS
  // ============================================================================

  const handleFilterChange = useCallback((field: Extract<keyof T, string>, filter: ColumnFilter | null) => {
    setColumnFilters(prev => {
      const updated = new Map(prev);
      if (filter === null) {
        updated.delete(field);
      } else {
        updated.set(field, filter);
      }
      return updated;
    });
  }, []);

  const handleClearAllFilters = useCallback(() => {
    setColumnFilters(new Map());
  }, []);

  // ============================================================================
  // SAVE OPERATIONS
  // ============================================================================

  const handleSave = useCallback(async () => {
    if (!onSave) return;

    if (validate) {
      const errors: string[] = [];
      data.forEach((row, index) => {
        const error = validate(row);
        if (error) {
          errors.push(`Row ${index + 1}: ${error.message}`);
        }
      });

      if (errors.length > 0) {
        setValidationErrors(errors);
        return;
      }
    }

    setValidationErrors([]);
    setIsSaving(true);
    setSaveMessage({ text: 'Saving...', isError: false });

    try {
      await onSave(data);
      setSaveMessage({ text: '✓ Saved successfully!', isError: false });
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (error) {
      setSaveMessage({ text: `✗ Save failed: ${error}`, isError: true });
    } finally {
      setIsSaving(false);
    }
  }, [data, onSave, validate]);

  // ============================================================================
  // EXPORT
  // ============================================================================

  const handleExport = useCallback(() => {
    const filename = `${title.toLowerCase().replace(/\s+/g, '_')}_export.csv`;
    exportToCSV(filteredData, columns, filename);
  }, [filteredData, columns, title]);

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useEffect(() => {
    if (!enableKeyboardShortcuts) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = e.ctrlKey || e.metaKey;

      if (isMod && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }

      if ((isMod && e.key === 'y') || (isMod && e.shiftKey && e.key === 'z')) {
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((isMod && e.key === 's') || e.key === 'F12') {
        e.preventDefault();
        handleSave();
        return;
      }

      if (e.key === 'F3') {
        e.preventDefault();
        handleAddRow();
        return;
      }

      if (e.key === 'F6' || (e.key === 'Delete' && !(e.target as HTMLElement)?.tagName?.match(/INPUT|TEXTAREA/i))) {
        e.preventDefault();
        handleDeleteRows();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableKeyboardShortcuts, handleUndo, handleRedo, handleSave, handleAddRow, handleDeleteRows]);

  // ============================================================================
  // HEADER MENU CLICK
  // ============================================================================

  const onHeaderMenuClick = useCallback((col: number, bounds: Rectangle) => {
    setColumnMenu({ col, bounds, type: 'main' });
  }, []);

  // ============================================================================
  // CONTEXT MENU
  // ============================================================================

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('.dvn-scroller')) {
        lastRightClickPos.current = { x: e.clientX, y: e.clientY };
      }
    };

    window.addEventListener('contextmenu', handleContextMenu, true);
    return () => window.removeEventListener('contextmenu', handleContextMenu, true);
  }, []);

  const onCellContextMenu = useCallback((cell: Item, event: CellClickedEventArgs) => {
    event.preventDefault();
    const [, row] = cell;
    const pos = lastRightClickPos.current;
    
    setShowContextMenu({ 
      x: pos?.x ?? event.bounds.x, 
      y: pos?.y ?? event.bounds.y, 
      row 
    });
  }, []);

  useEffect(() => {
    const handleClick = () => setShowContextMenu(null);
    if (showContextMenu) {
      window.addEventListener('click', handleClick);
      return () => window.removeEventListener('click', handleClick);
    }
    return undefined;
  }, [showContextMenu]);

  // ============================================================================
  // STATS
  // ============================================================================

  const stats = useMemo(() => {
    const selectedCount = selection.rows.length;
    return {
      total: data.length,
      filtered: filteredData.length,
      selected: selectedCount,
      edited: data.length !== initialData.length || JSON.stringify(data) !== JSON.stringify(initialData),
    };
  }, [data, initialData, filteredData, selection]);

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="App">
      {/* Header */}
      <div className="header">
        <div className="title-section">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="action-buttons">
          <button
            className="btn btn-secondary"
            onClick={handleUndo}
            disabled={historyIndex === 0}
            title="Undo (Ctrl+Z)"
          >
            ↶ Undo
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            title="Redo (Ctrl+Y)"
          >
            ↷ Redo
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleAddRow}
            disabled={!createEmptyRow}
            title="Add Row (F3)"
          >
            ➕ Add Row
          </button>
          {columnFilters.size > 0 && (
            <button
              className="btn btn-secondary filter-active"
              onClick={handleClearAllFilters}
              title="Clear all filters"
            >
              🔍 Clear Filters ({columnFilters.size})
            </button>
          )}
          {enableExport && (
            <button
              className="btn btn-secondary"
              onClick={handleExport}
              title="Export to CSV"
            >
              📥 Export
            </button>
          )}
          {onSave && (
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={isSaving}
              title="Save (Ctrl+S)"
            >
              💾 Save
            </button>
          )}
        </div>
      </div>

      {/* Save Progress Message */}
      {saveMessage && (
        <div className={`save-progress ${saveMessage.isError ? 'error' : ''}`}>
          {saveMessage.text}
        </div>
      )}

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="validation-errors">
          <h4>⚠️ Validation Errors:</h4>
          <ul>
            {validationErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Keyboard Shortcuts Info */}
      {enableKeyboardShortcuts && (
        <div className="shortcuts-info">
          <h3>⌨️ Keyboard Shortcuts</h3>
          <div className="shortcuts-grid">
            <div><kbd>Ctrl/Cmd</kbd> + <kbd>Z</kbd> <span>Undo</span></div>
            <div><kbd>Ctrl/Cmd</kbd> + <kbd>Y</kbd> <span>Redo</span></div>
            <div><kbd>Ctrl/Cmd</kbd> + <kbd>S</kbd> or <kbd>F12</kbd> <span>Save</span></div>
            <div><kbd>F3</kbd> <span>Add Row</span></div>
            <div><kbd>F6</kbd> or <kbd>Delete</kbd> <span>Delete Selected</span></div>
            <div><kbd>Ctrl/Cmd</kbd> + <kbd>A</kbd> <span>Select All</span></div>
            <div><kbd>Ctrl</kbd> + <kbd>C</kbd> / <kbd>V</kbd> <span>Copy/Paste</span></div>
          </div>
        </div>
      )}

      {/* Row Grouping Info */}
      {groupBy.length > 0 && (
        <div className="grouping-info">
          <strong>Grouped by:</strong> {groupBy.join(', ')}
          <button className="btn btn-sm" onClick={() => setGroupBy([])}>
            Clear Grouping
          </button>
        </div>
      )}

      {/* Data Grid - FIX: Added onCellsEdited and onFillPattern */}
      <div className="grid-container">
        <DataEditor
          ref={gridRef}
          getCellContent={getCellContent}
          columns={glideColumns}
          rows={filteredData.length}
          onCellEdited={onCellEdited}
          onCellsEdited={onCellsEdited}
          onFillPattern={onFillPattern}
          onHeaderMenuClick={onHeaderMenuClick}
          gridSelection={selection}
          onGridSelectionChange={setSelection}
          onCellContextMenu={onCellContextMenu}
          theme={{
            accentColor: '#667eea',
            accentLight: 'rgba(102, 126, 234, 0.2)',
            textDark: '#e0e0e0',
            textMedium: '#b0b0b0',
            textLight: '#888',
            textBubble: '#e0e0e0',
            bgIconHeader: '#21272a',
            fgIconHeader: '#888',
            textHeader: '#e0e0e0',
            textGroupHeader: '#e0e0e0',
            bgCell: '#1a1f21',
            bgCellMedium: '#21272a',
            bgHeader: '#181d1f',
            bgHeaderHasFocus: '#21272a',
            bgHeaderHovered: '#21272a',
            bgBubble: '#21272a',
            bgBubbleSelected: '#2d3436',
            bgSearchResult: 'rgba(102, 126, 234, 0.2)',
            borderColor: '#2d3436',
            drilldownBorder: '#667eea',
            linkColor: '#667eea',
            headerFontStyle: '600 13px',
            baseFontStyle: '13px',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
          }}
          width="100%"
          height="100%"
          rowMarkers="both"
          smoothScrollX={true}
          smoothScrollY={true}
          getCellsForSelection={true}
          onPaste={true}
          fillHandle={true}
        />
      </div>

      {/* Status Bar */}
      <div className="status-bar">
        <div className="status-item">
          <strong>Total Rows:</strong> {stats.total}
          {columnFilters.size > 0 && ` (${stats.filtered} filtered)`}
        </div>
        <div className="status-item">
          <strong>Selected:</strong> {stats.selected}
        </div>
        <div className="status-item">
          <strong>Status:</strong> {stats.edited ? '✏️ Modified' : '✓ Saved'}
        </div>
        <div className="status-item">
          <strong>History:</strong> {historyIndex + 1}/{history.length}
        </div>
        {sortConfig && (
          <div className="status-item">
            <strong>Sort:</strong> {sortConfig.field} ({sortConfig.direction})
          </div>
        )}
      </div>

      {/* Context Menu */}
      {showContextMenu && (
        <div
          className="custom-context-menu"
          style={{
            position: 'fixed',
            left: showContextMenu.x,
            top: showContextMenu.y,
            zIndex: 1000,
          }}
        >
          <div className="menu-item" onClick={() => handleInsertRowAbove(showContextMenu.row)}>
            ⬆️ Insert Row Above
          </div>
          <div className="menu-item" onClick={() => handleInsertRowBelow(showContextMenu.row)}>
            ⬇️ Insert Row Below
          </div>
          <div className="menu-separator" />
          <div className="menu-item" onClick={() => handleDuplicateRow(showContextMenu.row)}>
            📋 Duplicate Row
          </div>
          <div className="menu-separator" />
          <div className="menu-item delete" onClick={handleDeleteRows}>
            🗑️ Delete Row
          </div>
        </div>
      )}

      {/* Column Header Menu */}
      {columnMenu && columnMenu.type === 'main' && (
        <ColumnHeaderMenu
          column={columns[columnMenu.col]}
          columnIndex={columnMenu.col}
          bounds={columnMenu.bounds}
          currentSort={sortConfig || undefined}
          onClose={() => setColumnMenu(undefined)}
          onSort={(direction) => handleSort(columns[columnMenu.col].field, direction)}
          onPin={(position) => handlePin(columnMenu.col, position)}
          onAutosize={handleAutosize}
          onGroupBy={() => handleGroupBy(columns[columnMenu.col].field)}
          onShowFilterMenu={() => setColumnMenu({ ...columnMenu, type: 'filter' })}
          onShowColumnsMenu={() => setColumnMenu({ ...columnMenu, type: 'columns' })}
          onResetColumns={handleResetColumns}
        />
      )}

      {/* Filter Menu */}
      {columnMenu && columnMenu.type === 'filter' && (
        <>
          {columns[columnMenu.col].filter === 'set' ? (
            <SetFilterMenu
              column={columns[columnMenu.col]}
              bounds={columnMenu.bounds}
              data={data}
              currentFilter={columnFilters.get(columns[columnMenu.col].field)}
              onFilterChange={(filter) => {
                handleFilterChange(columns[columnMenu.col].field, filter);
                setColumnMenu(undefined);
              }}
              onClose={() => setColumnMenu(undefined)}
            />
          ) : (
            <RangeFilterMenu
              column={columns[columnMenu.col]}
              bounds={columnMenu.bounds}
              currentFilter={columnFilters.get(columns[columnMenu.col].field)}
              onFilterChange={(filter) => {
                handleFilterChange(columns[columnMenu.col].field, filter);
                setColumnMenu(undefined);
              }}
              onClose={() => setColumnMenu(undefined)}
            />
          )}
        </>
      )}

      {/* Columns Menu */}
      {columnMenu && columnMenu.type === 'columns' && (
        <ColumnsMenu
          columns={columns}
          bounds={columnMenu.bounds}
          onClose={() => setColumnMenu(undefined)}
          onToggleColumn={handleToggleColumn}
        />
      )}
    </div>
  );
}
