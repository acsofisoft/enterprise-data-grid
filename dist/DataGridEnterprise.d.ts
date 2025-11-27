import '@glideapps/glide-data-grid/dist/index.css';
import './DataGridEnterprise.css';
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
export declare function DataGrid<T extends BaseRowData>({ data: initialData, columns: initialColumns, onSave, validate, createEmptyRow, title, subtitle, enableHistory, enableKeyboardShortcuts, maxHistorySize, enableExport, enableRowGrouping, defaultGroupBy, onDataChange, }: DataGridProps<T>): import("react/jsx-runtime").JSX.Element;
