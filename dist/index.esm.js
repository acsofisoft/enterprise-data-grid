import { jsxs, jsx, Fragment } from 'react/jsx-runtime';
import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import DataEditor, { CompactSelection, GridCellKind } from '@glideapps/glide-data-grid';

/******************************************************************************
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
***************************************************************************** */
/* global Reflect, Promise, SuppressedError, Symbol, Iterator */


function __awaiter(thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
}

typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================
function exportToCSV(data, columns, filename = 'data.csv') {
    const visibleColumns = columns.filter(col => !col.hide);
    const headers = visibleColumns.map(col => col.headerName).join(',');
    const rows = data.map(row => visibleColumns.map(col => {
        const value = row[col.field];
        const formatted = col.valueFormatter ? col.valueFormatter(value) : value;
        const stringValue = String(formatted !== null && formatted !== void 0 ? formatted : '');
        return stringValue.includes(',') || stringValue.includes('"')
            ? `"${stringValue.replace(/"/g, '""')}"`
            : stringValue;
    }).join(',')).join('\n');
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
function getUniqueValues(data, field) {
    const values = new Set();
    data.forEach(row => {
        const value = row[field];
        if (value !== null && value !== undefined) {
            values.add(String(value));
        }
    });
    return Array.from(values).sort();
}
function ColumnHeaderMenu({ column, bounds, onClose, onSort, onPin, onAutosize, onGroupBy, onShowFilterMenu, onShowColumnsMenu, onResetColumns, currentSort, }) {
    const menuRef = useRef(null);
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                onClose();
            }
        };
        setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);
    const menuStyle = {
        position: 'fixed',
        left: bounds.x,
        top: bounds.y + bounds.height + 4,
        zIndex: 10000,
    };
    const isSortedAsc = (currentSort === null || currentSort === void 0 ? void 0 : currentSort.field) === column.field && (currentSort === null || currentSort === void 0 ? void 0 : currentSort.direction) === 'asc';
    const isSortedDesc = (currentSort === null || currentSort === void 0 ? void 0 : currentSort.field) === column.field && (currentSort === null || currentSort === void 0 ? void 0 : currentSort.direction) === 'desc';
    return (jsxs("div", { ref: menuRef, className: "custom-context-menu", style: menuStyle, children: [jsx("div", { className: `menu-item ${isSortedAsc ? 'active' : ''}`, onClick: () => { onSort('asc'); onClose(); }, children: "\u2191 Sort Ascending" }), jsx("div", { className: `menu-item ${isSortedDesc ? 'active' : ''}`, onClick: () => { onSort('desc'); onClose(); }, children: "\u2193 Sort Descending" }), jsx("div", { className: "menu-separator" }), jsxs("div", { className: "menu-item", onClick: () => { onPin(column.pinned === 'left' ? null : 'left'); onClose(); }, children: ["\uD83D\uDCCC ", column.pinned === 'left' ? 'Unpin' : 'Pin Left'] }), jsxs("div", { className: "menu-item", onClick: () => { onPin(column.pinned === 'right' ? null : 'right'); onClose(); }, children: ["\uD83D\uDCCC ", column.pinned === 'right' ? 'Unpin' : 'Pin Right'] }), jsx("div", { className: "menu-separator" }), jsx("div", { className: "menu-item", onClick: () => { onAutosize(false); onClose(); }, children: "\u2194\uFE0F Autosize This Column" }), jsx("div", { className: "menu-item", onClick: () => { onAutosize(true); onClose(); }, children: "\u2194\uFE0F Autosize All Columns" }), jsx("div", { className: "menu-separator" }), column.enableRowGroup && (jsxs(Fragment, { children: [jsxs("div", { className: "menu-item", onClick: () => { onGroupBy(); onClose(); }, children: ["\uD83D\uDCCA Group by ", column.headerName] }), jsx("div", { className: "menu-separator" })] })), jsx("div", { className: "menu-item", onClick: () => { onShowFilterMenu(); }, children: "\uD83D\uDD0D Filter..." }), jsx("div", { className: "menu-item", onClick: () => { onShowColumnsMenu(); }, children: "\uD83D\uDC41\uFE0F Choose Columns..." }), jsx("div", { className: "menu-separator" }), jsx("div", { className: "menu-item", onClick: () => { onResetColumns(); onClose(); }, children: "\uD83D\uDD04 Reset Columns" })] }));
}
function SetFilterMenu({ column, bounds, data, currentFilter, onFilterChange, onClose, }) {
    const uniqueValues = useMemo(() => getUniqueValues(data, column.field), [data, column.field]);
    const [selectedValues, setSelectedValues] = useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.values) || new Set(uniqueValues));
    const [searchTerm, setSearchTerm] = useState('');
    const menuRef = useRef(null);
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                onClose();
            }
        };
        setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);
    const filteredValues = uniqueValues.filter(value => value.toLowerCase().includes(searchTerm.toLowerCase()));
    const handleToggle = (value) => {
        const newSelected = new Set(selectedValues);
        if (newSelected.has(value)) {
            newSelected.delete(value);
        }
        else {
            newSelected.add(value);
        }
        setSelectedValues(newSelected);
    };
    const handleSelectAll = () => {
        if (selectedValues.size === uniqueValues.length) {
            setSelectedValues(new Set());
        }
        else {
            setSelectedValues(new Set(uniqueValues));
        }
    };
    const handleApply = () => {
        if (selectedValues.size === 0 || selectedValues.size === uniqueValues.length) {
            onFilterChange(null);
        }
        else {
            onFilterChange({ type: 'set', values: selectedValues });
        }
    };
    const menuStyle = {
        position: 'fixed',
        left: bounds.x,
        top: bounds.y + bounds.height + 4,
        zIndex: 10000,
    };
    return (jsxs("div", { ref: menuRef, className: "column-filter-menu set-filter-menu", style: menuStyle, children: [jsx("div", { className: "filter-menu-header", children: jsx("strong", { children: "Text Filter" }) }), jsxs("div", { className: "filter-menu-body", children: [jsx("div", { className: "filter-row", children: jsx("input", { type: "text", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), placeholder: "Search...", className: "filter-search-input", autoFocus: true }) }), jsxs("div", { className: "filter-values-list", children: [jsxs("label", { className: "filter-checkbox-item", children: [jsx("input", { type: "checkbox", checked: selectedValues.size === uniqueValues.length, onChange: handleSelectAll }), jsx("span", { className: "checkbox-label", children: "(Select All)" })] }), filteredValues.map((value) => (jsxs("label", { className: "filter-checkbox-item", children: [jsx("input", { type: "checkbox", checked: selectedValues.has(value), onChange: () => handleToggle(value) }), jsx("span", { className: "checkbox-label", children: value })] }, value)))] })] }), jsxs("div", { className: "filter-menu-footer", children: [jsx("button", { className: "btn btn-secondary btn-sm", onClick: () => onFilterChange(null), children: "Clear" }), jsx("button", { className: "btn btn-primary btn-sm", onClick: handleApply, children: "Apply" })] })] }));
}
function RangeFilterMenu({ column, bounds, currentFilter, onFilterChange, onClose, }) {
    const [filterType, setFilterType] = useState(((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.type) === 'text' || (currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.type) === 'number')
        ? currentFilter.type
        : (column.filter === 'number' ? 'number' : 'text'));
    const [condition, setCondition] = useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.condition) || (filterType === 'number' ? 'equals' : 'contains'));
    const [value, setValue] = useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.value) !== undefined ? String(currentFilter.value) : '');
    const [value2, setValue2] = useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.value2) !== undefined ? String(currentFilter.value2) : '');
    const menuRef = useRef(null);
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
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
        const filter = {
            type: filterType,
            condition,
            value: filterType === 'number' ? parseFloat(value) : value,
            value2: condition === 'between' && value2 ? (filterType === 'number' ? parseFloat(value2) : value2) : undefined,
        };
        onFilterChange(filter);
    };
    const menuStyle = {
        position: 'fixed',
        left: bounds.x,
        top: bounds.y + bounds.height + 4,
        zIndex: 10000,
    };
    return (jsxs("div", { ref: menuRef, className: "column-filter-menu", style: menuStyle, children: [jsx("div", { className: "filter-menu-header", children: jsxs("strong", { children: ["Filter: ", column.headerName] }) }), jsxs("div", { className: "filter-menu-body", children: [jsxs("div", { className: "filter-row", children: [jsx("label", { children: "Type:" }), jsxs("select", { value: filterType, onChange: (e) => {
                                    const newType = e.target.value;
                                    setFilterType(newType);
                                    setCondition(newType === 'number' ? 'equals' : 'contains');
                                }, children: [jsx("option", { value: "text", children: "Text" }), jsx("option", { value: "number", children: "Number" })] })] }), jsxs("div", { className: "filter-row", children: [jsx("label", { children: "Condition:" }), jsx("select", { value: condition, onChange: (e) => setCondition(e.target.value), children: filterType === 'text' ? (jsxs(Fragment, { children: [jsx("option", { value: "contains", children: "Contains" }), jsx("option", { value: "equals", children: "Equals" }), jsx("option", { value: "startsWith", children: "Starts with" }), jsx("option", { value: "endsWith", children: "Ends with" })] })) : (jsxs(Fragment, { children: [jsx("option", { value: "equals", children: "Equals" }), jsx("option", { value: "greaterThan", children: "Greater than" }), jsx("option", { value: "lessThan", children: "Less than" }), jsx("option", { value: "between", children: "Between" })] })) })] }), jsxs("div", { className: "filter-row", children: [jsx("label", { children: "Value:" }), jsx("input", { type: filterType === 'number' ? 'number' : 'text', value: value, onChange: (e) => setValue(e.target.value), placeholder: "Enter value...", autoFocus: true })] }), condition === 'between' && (jsxs("div", { className: "filter-row", children: [jsx("label", { children: "Value 2:" }), jsx("input", { type: filterType === 'number' ? 'number' : 'text', value: value2, onChange: (e) => setValue2(e.target.value), placeholder: "Enter second value..." })] }))] }), jsxs("div", { className: "filter-menu-footer", children: [jsx("button", { className: "btn btn-secondary btn-sm", onClick: () => onFilterChange(null), children: "Clear" }), jsx("button", { className: "btn btn-primary btn-sm", onClick: handleApply, children: "Apply" })] })] }));
}
function ColumnsMenu({ columns, bounds, onClose, onToggleColumn, }) {
    const menuRef = useRef(null);
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                onClose();
            }
        };
        setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);
    const menuStyle = {
        position: 'fixed',
        left: bounds.x,
        top: bounds.y + bounds.height + 4,
        zIndex: 10000,
    };
    return (jsxs("div", { ref: menuRef, className: "column-filter-menu columns-menu", style: menuStyle, children: [jsx("div", { className: "filter-menu-header", children: jsx("strong", { children: "Choose Columns" }) }), jsx("div", { className: "filter-menu-body", children: jsx("div", { className: "filter-values-list", children: columns.map((column) => (jsxs("label", { className: "filter-checkbox-item", children: [jsx("input", { type: "checkbox", checked: !column.hide, onChange: () => onToggleColumn(column.field) }), jsx("span", { className: "checkbox-label", children: column.headerName })] }, String(column.field)))) }) }), jsx("div", { className: "filter-menu-footer", children: jsx("button", { className: "btn btn-primary btn-sm", onClick: onClose, children: "Done" }) })] }));
}
// ============================================================================
// MAIN COMPONENT
// ============================================================================
function DataGrid({ data: initialData, columns: initialColumns, onSave, validate, createEmptyRow, title = 'Data Grid', subtitle, enableHistory = true, enableKeyboardShortcuts = true, maxHistorySize = 50, enableExport = true, enableRowGrouping = false, defaultGroupBy = [], onDataChange, }) {
    // ============================================================================
    // STATE
    // ============================================================================
    const [data, setData] = useState(initialData);
    const [columns, setColumns] = useState(initialColumns);
    const [columnFilters, setColumnFilters] = useState(new Map());
    const [sortConfig, setSortConfig] = useState(null);
    const [groupBy, setGroupBy] = useState(defaultGroupBy);
    const [history, setHistory] = useState([{ data: initialData, timestamp: Date.now() }]);
    const [historyIndex, setHistoryIndex] = useState(0);
    const [selection, setSelection] = useState({
        rows: CompactSelection.empty(),
        columns: CompactSelection.empty(),
    });
    const [columnMenu, setColumnMenu] = useState();
    const [showContextMenu, setShowContextMenu] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState(null);
    const [validationErrors, setValidationErrors] = useState([]);
    const gridRef = useRef(null);
    const lastRightClickPos = useRef(null);
    const nextIdRef = useRef(Math.max(...initialData.map(r => r.id), 0) + 1);
    // ============================================================================
    // DATA PROCESSING
    // ============================================================================
    const filteredData = useMemo(() => {
        let result = [...data];
        columnFilters.forEach((filter, field) => {
            if (filter.type === 'set' && filter.values) {
                result = result.filter(row => filter.values.has(String(row[field])));
            }
            else if (filter.condition && filter.value !== undefined) {
                result = result.filter(row => {
                    const value = row[field];
                    const filterValue = filter.value;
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
                    }
                    else {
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
                if (aVal === bVal)
                    return 0;
                const comparison = aVal < bVal ? -1 : 1;
                return sortConfig.direction === 'asc' ? comparison : -comparison;
            });
        }
        return result;
    }, [data, columnFilters, sortConfig]);
    // FIX: Prepare columns for Glide with proper width and hasMenu
    const visibleColumns = useMemo(() => columns.filter(col => !col.hide), [columns]);
    const glideColumns = useMemo(() => {
        return visibleColumns.map((col) => {
            var _a;
            return ({
                id: String(col.field),
                title: col.headerName,
                width: (_a = col.width) !== null && _a !== void 0 ? _a : 150, // FIX: Default width if not specified
                grow: col.flex,
                hasMenu: true, // FIX: Enable header menu icon
            });
        });
    }, [visibleColumns]);
    // ============================================================================
    // CELL CONTENT
    // ============================================================================
    const getCellContent = useCallback(([col, row]) => {
        var _a;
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
            allowOverlay: (_a = column.editable) !== null && _a !== void 0 ? _a : false,
            readonly: !column.editable,
        };
    }, [filteredData, visibleColumns]);
    // ============================================================================
    // HISTORY MANAGEMENT
    // ============================================================================
    const addToHistory = useCallback((newData) => {
        if (!enableHistory)
            return;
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
    const onCellEdited = useCallback(([col, row], newValue) => {
        if (newValue.kind !== GridCellKind.Text)
            return;
        const column = visibleColumns[col];
        const rowData = filteredData[row];
        const originalIndex = data.findIndex(r => r.id === rowData.id);
        if (originalIndex === -1)
            return;
        const updatedData = [...data];
        updatedData[originalIndex] = Object.assign(Object.assign({}, updatedData[originalIndex]), { [column.field]: newValue.data });
        setData(updatedData);
        addToHistory(updatedData);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, filteredData, visibleColumns, onDataChange, addToHistory]);
    // ============================================================================
    // FIX: FILL HANDLE - Multi-cell edit for drag-fill operations
    // ============================================================================
    const onCellsEdited = useCallback((newValues) => {
        if (newValues.length === 0)
            return true;
        const updatedData = [...data];
        let hasChanges = false;
        for (const { location: [col, row], value: newValue } of newValues) {
            if (newValue.kind !== GridCellKind.Text)
                continue;
            const column = visibleColumns[col];
            if (!(column === null || column === void 0 ? void 0 : column.editable))
                continue;
            const rowData = filteredData[row];
            if (!rowData)
                continue;
            const originalIndex = data.findIndex(r => r.id === rowData.id);
            if (originalIndex === -1)
                continue;
            updatedData[originalIndex] = Object.assign(Object.assign({}, updatedData[originalIndex]), { [column.field]: newValue.data });
            hasChanges = true;
        }
        if (hasChanges) {
            setData(updatedData);
            addToHistory(updatedData);
            onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
        }
        return true;
    }, [data, filteredData, visibleColumns, onDataChange, addToHistory]);
    // ============================================================================
    // FIX: FILL HANDLE PATTERN - Define how values are filled
    // ============================================================================
    const onFillPattern = useCallback((_fillDestination, fillSource, _patternSource, _direction) => {
        const [sourceCol, sourceRow] = fillSource;
        const sourceRowData = filteredData[sourceRow];
        if (!sourceRowData)
            return undefined;
        const column = visibleColumns[sourceCol];
        if (!column)
            return undefined;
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
    }, [filteredData, visibleColumns]);
    // ============================================================================
    // UNDO/REDO
    // ============================================================================
    const handleUndo = useCallback(() => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setData(history[newIndex].data);
            setHistoryIndex(newIndex);
            onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(history[newIndex].data);
        }
    }, [history, historyIndex, onDataChange]);
    const handleRedo = useCallback(() => {
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            setData(history[newIndex].data);
            setHistoryIndex(newIndex);
            onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(history[newIndex].data);
        }
    }, [history, historyIndex, onDataChange]);
    // ============================================================================
    // ROW OPERATIONS
    // ============================================================================
    const handleAddRow = useCallback(() => {
        if (!createEmptyRow)
            return;
        const newRow = Object.assign(Object.assign({}, createEmptyRow()), { id: nextIdRef.current++ });
        const updatedData = [...data, newRow];
        setData(updatedData);
        addToHistory(updatedData);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, createEmptyRow, onDataChange, addToHistory]);
    const handleDeleteRows = useCallback(() => {
        const selectedRows = Array.from(selection.rows);
        const updatedData = data.filter((_, index) => !selectedRows.includes(index));
        setData(updatedData);
        addToHistory(updatedData);
        setSelection({ rows: CompactSelection.empty(), columns: CompactSelection.empty() });
        setShowContextMenu(null);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, selection, onDataChange, addToHistory]);
    const handleDuplicateRow = useCallback((rowIndex) => {
        const rowToDuplicate = filteredData[rowIndex];
        const originalIndex = data.findIndex(r => r.id === rowToDuplicate.id);
        if (originalIndex === -1)
            return;
        const newRow = Object.assign(Object.assign({}, rowToDuplicate), { id: nextIdRef.current++ });
        const updatedData = [...data];
        updatedData.splice(originalIndex + 1, 0, newRow);
        setData(updatedData);
        addToHistory(updatedData);
        setShowContextMenu(null);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, filteredData, onDataChange, addToHistory]);
    const handleInsertRowAbove = useCallback((rowIndex) => {
        if (!createEmptyRow)
            return;
        const rowData = filteredData[rowIndex];
        const originalIndex = data.findIndex(r => r.id === rowData.id);
        if (originalIndex === -1)
            return;
        const newRow = Object.assign(Object.assign({}, createEmptyRow()), { id: nextIdRef.current++ });
        const updatedData = [...data];
        updatedData.splice(originalIndex, 0, newRow);
        setData(updatedData);
        addToHistory(updatedData);
        setShowContextMenu(null);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, filteredData, createEmptyRow, onDataChange, addToHistory]);
    const handleInsertRowBelow = useCallback((rowIndex) => {
        if (!createEmptyRow)
            return;
        const rowData = filteredData[rowIndex];
        const originalIndex = data.findIndex(r => r.id === rowData.id);
        if (originalIndex === -1)
            return;
        const newRow = Object.assign(Object.assign({}, createEmptyRow()), { id: nextIdRef.current++ });
        const updatedData = [...data];
        updatedData.splice(originalIndex + 1, 0, newRow);
        setData(updatedData);
        addToHistory(updatedData);
        setShowContextMenu(null);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, filteredData, createEmptyRow, onDataChange, addToHistory]);
    // ============================================================================
    // COLUMN OPERATIONS
    // ============================================================================
    const handleSort = useCallback((field, direction) => {
        setSortConfig({ field, direction });
    }, []);
    const handlePin = useCallback((columnIndex, position) => {
        setColumns(prev => {
            const updated = [...prev];
            updated[columnIndex] = Object.assign(Object.assign({}, updated[columnIndex]), { pinned: position });
            return updated;
        });
    }, []);
    const handleAutosize = useCallback((all) => {
        setColumns(prev => {
            return prev.map((col, idx) => (Object.assign(Object.assign({}, col), { width: all || idx === (columnMenu === null || columnMenu === void 0 ? void 0 : columnMenu.col) ? undefined : col.width, flex: all || idx === (columnMenu === null || columnMenu === void 0 ? void 0 : columnMenu.col) ? 1 : col.flex })));
        });
    }, [columnMenu]);
    const handleGroupBy = useCallback((field) => {
        setGroupBy(prev => {
            if (prev.includes(field)) {
                return prev.filter(f => f !== field);
            }
            return [...prev, field];
        });
    }, []);
    const handleToggleColumn = useCallback((field) => {
        setColumns(prev => {
            return prev.map(col => {
                if (col.field === field) {
                    return Object.assign(Object.assign({}, col), { hide: !col.hide });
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
    const handleFilterChange = useCallback((field, filter) => {
        setColumnFilters(prev => {
            const updated = new Map(prev);
            if (filter === null) {
                updated.delete(field);
            }
            else {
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
    const handleSave = useCallback(() => __awaiter(this, void 0, void 0, function* () {
        if (!onSave)
            return;
        if (validate) {
            const errors = [];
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
            yield onSave(data);
            setSaveMessage({ text: '✓ Saved successfully!', isError: false });
            setTimeout(() => setSaveMessage(null), 3000);
        }
        catch (error) {
            setSaveMessage({ text: `✗ Save failed: ${error}`, isError: true });
        }
        finally {
            setIsSaving(false);
        }
    }), [data, onSave, validate]);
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
        if (!enableKeyboardShortcuts)
            return;
        const handleKeyDown = (e) => {
            var _a, _b;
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
            if (e.key === 'F6' || (e.key === 'Delete' && !((_b = (_a = e.target) === null || _a === void 0 ? void 0 : _a.tagName) === null || _b === void 0 ? void 0 : _b.match(/INPUT|TEXTAREA/i)))) {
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
    const onHeaderMenuClick = useCallback((col, bounds) => {
        setColumnMenu({ col, bounds, type: 'main' });
    }, []);
    // ============================================================================
    // CONTEXT MENU
    // ============================================================================
    useEffect(() => {
        const handleContextMenu = (e) => {
            const target = e.target;
            if (target.closest('.dvn-scroller')) {
                lastRightClickPos.current = { x: e.clientX, y: e.clientY };
            }
        };
        window.addEventListener('contextmenu', handleContextMenu, true);
        return () => window.removeEventListener('contextmenu', handleContextMenu, true);
    }, []);
    const onCellContextMenu = useCallback((cell, event) => {
        var _a, _b;
        event.preventDefault();
        const [, row] = cell;
        const pos = lastRightClickPos.current;
        setShowContextMenu({
            x: (_a = pos === null || pos === void 0 ? void 0 : pos.x) !== null && _a !== void 0 ? _a : event.bounds.x,
            y: (_b = pos === null || pos === void 0 ? void 0 : pos.y) !== null && _b !== void 0 ? _b : event.bounds.y,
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
    return (jsxs("div", { className: "App", children: [jsxs("div", { className: "header", children: [jsxs("div", { className: "title-section", children: [jsx("h1", { children: title }), subtitle && jsx("p", { children: subtitle })] }), jsxs("div", { className: "action-buttons", children: [jsx("button", { className: "btn btn-secondary", onClick: handleUndo, disabled: historyIndex === 0, title: "Undo (Ctrl+Z)", children: "\u21B6 Undo" }), jsx("button", { className: "btn btn-secondary", onClick: handleRedo, disabled: historyIndex >= history.length - 1, title: "Redo (Ctrl+Y)", children: "\u21B7 Redo" }), jsx("button", { className: "btn btn-secondary", onClick: handleAddRow, disabled: !createEmptyRow, title: "Add Row (F3)", children: "\u2795 Add Row" }), columnFilters.size > 0 && (jsxs("button", { className: "btn btn-secondary filter-active", onClick: handleClearAllFilters, title: "Clear all filters", children: ["\uD83D\uDD0D Clear Filters (", columnFilters.size, ")"] })), enableExport && (jsx("button", { className: "btn btn-secondary", onClick: handleExport, title: "Export to CSV", children: "\uD83D\uDCE5 Export" })), onSave && (jsx("button", { className: "btn btn-primary", onClick: handleSave, disabled: isSaving, title: "Save (Ctrl+S)", children: "\uD83D\uDCBE Save" }))] })] }), saveMessage && (jsx("div", { className: `save-progress ${saveMessage.isError ? 'error' : ''}`, children: saveMessage.text })), validationErrors.length > 0 && (jsxs("div", { className: "validation-errors", children: [jsx("h4", { children: "\u26A0\uFE0F Validation Errors:" }), jsx("ul", { children: validationErrors.map((error, index) => (jsx("li", { children: error }, index))) })] })), enableKeyboardShortcuts && (jsxs("div", { className: "shortcuts-info", children: [jsx("h3", { children: "\u2328\uFE0F Keyboard Shortcuts" }), jsxs("div", { className: "shortcuts-grid", children: [jsxs("div", { children: [jsx("kbd", { children: "Ctrl/Cmd" }), " + ", jsx("kbd", { children: "Z" }), " ", jsx("span", { children: "Undo" })] }), jsxs("div", { children: [jsx("kbd", { children: "Ctrl/Cmd" }), " + ", jsx("kbd", { children: "Y" }), " ", jsx("span", { children: "Redo" })] }), jsxs("div", { children: [jsx("kbd", { children: "Ctrl/Cmd" }), " + ", jsx("kbd", { children: "S" }), " or ", jsx("kbd", { children: "F12" }), " ", jsx("span", { children: "Save" })] }), jsxs("div", { children: [jsx("kbd", { children: "F3" }), " ", jsx("span", { children: "Add Row" })] }), jsxs("div", { children: [jsx("kbd", { children: "F6" }), " or ", jsx("kbd", { children: "Delete" }), " ", jsx("span", { children: "Delete Selected" })] }), jsxs("div", { children: [jsx("kbd", { children: "Ctrl/Cmd" }), " + ", jsx("kbd", { children: "A" }), " ", jsx("span", { children: "Select All" })] }), jsxs("div", { children: [jsx("kbd", { children: "Ctrl" }), " + ", jsx("kbd", { children: "C" }), " / ", jsx("kbd", { children: "V" }), " ", jsx("span", { children: "Copy/Paste" })] })] })] })), groupBy.length > 0 && (jsxs("div", { className: "grouping-info", children: [jsx("strong", { children: "Grouped by:" }), " ", groupBy.join(', '), jsx("button", { className: "btn btn-sm", onClick: () => setGroupBy([]), children: "Clear Grouping" })] })), jsx("div", { className: "grid-container", children: jsx(DataEditor, { ref: gridRef, getCellContent: getCellContent, columns: glideColumns, rows: filteredData.length, onCellEdited: onCellEdited, onCellsEdited: onCellsEdited, onFillPattern: onFillPattern, onHeaderMenuClick: onHeaderMenuClick, gridSelection: selection, onGridSelectionChange: setSelection, onCellContextMenu: onCellContextMenu, theme: {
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
                    }, width: "100%", height: "100%", rowMarkers: "both", smoothScrollX: true, smoothScrollY: true, getCellsForSelection: true, onPaste: true, fillHandle: true }) }), jsxs("div", { className: "status-bar", children: [jsxs("div", { className: "status-item", children: [jsx("strong", { children: "Total Rows:" }), " ", stats.total, columnFilters.size > 0 && ` (${stats.filtered} filtered)`] }), jsxs("div", { className: "status-item", children: [jsx("strong", { children: "Selected:" }), " ", stats.selected] }), jsxs("div", { className: "status-item", children: [jsx("strong", { children: "Status:" }), " ", stats.edited ? '✏️ Modified' : '✓ Saved'] }), jsxs("div", { className: "status-item", children: [jsx("strong", { children: "History:" }), " ", historyIndex + 1, "/", history.length] }), sortConfig && (jsxs("div", { className: "status-item", children: [jsx("strong", { children: "Sort:" }), " ", sortConfig.field, " (", sortConfig.direction, ")"] }))] }), showContextMenu && (jsxs("div", { className: "custom-context-menu", style: {
                    position: 'fixed',
                    left: showContextMenu.x,
                    top: showContextMenu.y,
                    zIndex: 1000,
                }, children: [jsx("div", { className: "menu-item", onClick: () => handleInsertRowAbove(showContextMenu.row), children: "\u2B06\uFE0F Insert Row Above" }), jsx("div", { className: "menu-item", onClick: () => handleInsertRowBelow(showContextMenu.row), children: "\u2B07\uFE0F Insert Row Below" }), jsx("div", { className: "menu-separator" }), jsx("div", { className: "menu-item", onClick: () => handleDuplicateRow(showContextMenu.row), children: "\uD83D\uDCCB Duplicate Row" }), jsx("div", { className: "menu-separator" }), jsx("div", { className: "menu-item delete", onClick: handleDeleteRows, children: "\uD83D\uDDD1\uFE0F Delete Row" })] })), columnMenu && columnMenu.type === 'main' && (jsx(ColumnHeaderMenu, { column: columns[columnMenu.col], columnIndex: columnMenu.col, bounds: columnMenu.bounds, currentSort: sortConfig || undefined, onClose: () => setColumnMenu(undefined), onSort: (direction) => handleSort(columns[columnMenu.col].field, direction), onPin: (position) => handlePin(columnMenu.col, position), onAutosize: handleAutosize, onGroupBy: () => handleGroupBy(columns[columnMenu.col].field), onShowFilterMenu: () => setColumnMenu(Object.assign(Object.assign({}, columnMenu), { type: 'filter' })), onShowColumnsMenu: () => setColumnMenu(Object.assign(Object.assign({}, columnMenu), { type: 'columns' })), onResetColumns: handleResetColumns })), columnMenu && columnMenu.type === 'filter' && (jsx(Fragment, { children: columns[columnMenu.col].filter === 'set' ? (jsx(SetFilterMenu, { column: columns[columnMenu.col], bounds: columnMenu.bounds, data: data, currentFilter: columnFilters.get(columns[columnMenu.col].field), onFilterChange: (filter) => {
                        handleFilterChange(columns[columnMenu.col].field, filter);
                        setColumnMenu(undefined);
                    }, onClose: () => setColumnMenu(undefined) })) : (jsx(RangeFilterMenu, { column: columns[columnMenu.col], bounds: columnMenu.bounds, currentFilter: columnFilters.get(columns[columnMenu.col].field), onFilterChange: (filter) => {
                        handleFilterChange(columns[columnMenu.col].field, filter);
                        setColumnMenu(undefined);
                    }, onClose: () => setColumnMenu(undefined) })) })), columnMenu && columnMenu.type === 'columns' && (jsx(ColumnsMenu, { columns: columns, bounds: columnMenu.bounds, onClose: () => setColumnMenu(undefined), onToggleColumn: handleToggleColumn }))] }));
}

export { DataGrid };
//# sourceMappingURL=index.esm.js.map
