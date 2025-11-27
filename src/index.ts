/**
 * Enterprise Data Grid - Main Entry Point
 * 
 * A powerful, AG-Grid style React data grid component with enterprise features
 * including advanced filtering, sorting, grouping, column management, and 
 * Excel-like editing capabilities.
 * 
 * @packageDocumentation
 */

// Main component
export { DataGrid } from './DataGridEnterprise';

// Type exports
export type {
  BaseRowData,
  DataGridColumn,
  DataGridProps,
  ValidationError,
} from './DataGridEnterprise';

// CSS is imported in the component, but users may also import it directly:
// import '@akramchawki/enterprise-data-grid/dist/style.css';
