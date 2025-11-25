'use strict';

var react = require('react');
var DataEditor = require('@glideapps/glide-data-grid');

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
/**
 * Export data to CSV
 */
function exportToCSV(data, columns, filename = 'data.csv') {
    const visibleColumns = columns.filter(col => !col.hide);
    // Create header row
    const headers = visibleColumns.map(col => col.headerName).join(',');
    // Create data rows
    const rows = data.map(row => visibleColumns.map(col => {
        const value = row[col.field];
        const formatted = col.valueFormatter ? col.valueFormatter(value) : value;
        // Escape values containing commas or quotes
        const stringValue = String(formatted !== null && formatted !== void 0 ? formatted : '');
        return stringValue.includes(',') || stringValue.includes('"')
            ? `"${stringValue.replace(/"/g, '""')}"`
            : stringValue;
    }).join(',')).join('\n');
    const csv = `${headers}\n${rows}`;
    // Create download link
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
/**
 * Get unique values from a column
 */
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
    const menuRef = react.useRef(null);
    react.useEffect(() => {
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
    return (React.createElement("div", { ref: menuRef, className: "custom-context-menu", style: menuStyle },
        React.createElement("div", { className: `menu-item ${isSortedAsc ? 'active' : ''}`, onClick: () => { onSort('asc'); onClose(); } }, "\u2191 Sort Ascending"),
        React.createElement("div", { className: `menu-item ${isSortedDesc ? 'active' : ''}`, onClick: () => { onSort('desc'); onClose(); } }, "\u2193 Sort Descending"),
        React.createElement("div", { className: "menu-separator" }),
        React.createElement("div", { className: "menu-item", onClick: () => { onPin(column.pinned === 'left' ? null : 'left'); onClose(); } },
            "\uD83D\uDCCC ",
            column.pinned === 'left' ? 'Unpin' : 'Pin Left'),
        React.createElement("div", { className: "menu-item", onClick: () => { onPin(column.pinned === 'right' ? null : 'right'); onClose(); } },
            "\uD83D\uDCCC ",
            column.pinned === 'right' ? 'Unpin' : 'Pin Right'),
        React.createElement("div", { className: "menu-separator" }),
        React.createElement("div", { className: "menu-item", onClick: () => { onAutosize(false); onClose(); } }, "\u2194\uFE0F Autosize This Column"),
        React.createElement("div", { className: "menu-item", onClick: () => { onAutosize(true); onClose(); } }, "\u2194\uFE0F Autosize All Columns"),
        React.createElement("div", { className: "menu-separator" }),
        column.enableRowGroup && (React.createElement(React.Fragment, null,
            React.createElement("div", { className: "menu-item", onClick: () => { onGroupBy(); onClose(); } },
                "\uD83D\uDCCA Group by ",
                column.headerName),
            React.createElement("div", { className: "menu-separator" }))),
        React.createElement("div", { className: "menu-item", onClick: () => { onShowFilterMenu(); } }, "\uD83D\uDD0D Filter..."),
        React.createElement("div", { className: "menu-item", onClick: () => { onShowColumnsMenu(); } }, "\uD83D\uDC41\uFE0F Choose Columns..."),
        React.createElement("div", { className: "menu-separator" }),
        React.createElement("div", { className: "menu-item", onClick: () => { onResetColumns(); onClose(); } }, "\uD83D\uDD04 Reset Columns")));
}
function SetFilterMenu({ column, bounds, data, currentFilter, onFilterChange, onClose, }) {
    const uniqueValues = react.useMemo(() => getUniqueValues(data, column.field), [data, column.field]);
    const [selectedValues, setSelectedValues] = react.useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.values) || new Set(uniqueValues));
    const [searchTerm, setSearchTerm] = react.useState('');
    const menuRef = react.useRef(null);
    react.useEffect(() => {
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
            onFilterChange({
                type: 'set',
                values: selectedValues,
            });
        }
    };
    const menuStyle = {
        position: 'fixed',
        left: bounds.x,
        top: bounds.y + bounds.height + 4,
        zIndex: 10000,
    };
    return (React.createElement("div", { ref: menuRef, className: "column-filter-menu set-filter-menu", style: menuStyle },
        React.createElement("div", { className: "filter-menu-header" },
            React.createElement("strong", null, "Text Filter")),
        React.createElement("div", { className: "filter-menu-body" },
            React.createElement("div", { className: "filter-row" },
                React.createElement("input", { type: "text", value: searchTerm, onChange: (e) => setSearchTerm(e.target.value), placeholder: "Search...", className: "filter-search-input", autoFocus: true })),
            React.createElement("div", { className: "filter-values-list" },
                React.createElement("label", { className: "filter-checkbox-item" },
                    React.createElement("input", { type: "checkbox", checked: selectedValues.size === uniqueValues.length, onChange: handleSelectAll }),
                    React.createElement("span", { className: "checkbox-label" }, "(Select All)")),
                filteredValues.map((value) => (React.createElement("label", { key: value, className: "filter-checkbox-item" },
                    React.createElement("input", { type: "checkbox", checked: selectedValues.has(value), onChange: () => handleToggle(value) }),
                    React.createElement("span", { className: "checkbox-label" }, value)))))),
        React.createElement("div", { className: "filter-menu-footer" },
            React.createElement("button", { className: "btn btn-secondary btn-sm", onClick: () => onFilterChange(null) }, "Clear"),
            React.createElement("button", { className: "btn btn-primary btn-sm", onClick: handleApply }, "Apply"))));
}
function RangeFilterMenu({ column, bounds, currentFilter, onFilterChange, onClose, }) {
    const [filterType, setFilterType] = react.useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.type) || (column.filter === 'number' ? 'number' : 'text'));
    const [condition, setCondition] = react.useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.condition) || (filterType === 'number' ? 'equals' : 'contains'));
    const [value, setValue] = react.useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.value) !== undefined ? String(currentFilter.value) : '');
    const [value2, setValue2] = react.useState((currentFilter === null || currentFilter === void 0 ? void 0 : currentFilter.value2) !== undefined ? String(currentFilter.value2) : '');
    const menuRef = react.useRef(null);
    react.useEffect(() => {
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
    return (React.createElement("div", { ref: menuRef, className: "column-filter-menu", style: menuStyle },
        React.createElement("div", { className: "filter-menu-header" },
            React.createElement("strong", null,
                "Filter: ",
                column.headerName)),
        React.createElement("div", { className: "filter-menu-body" },
            React.createElement("div", { className: "filter-row" },
                React.createElement("label", null, "Type:"),
                React.createElement("select", { value: filterType, onChange: (e) => {
                        const newType = e.target.value;
                        setFilterType(newType);
                        setCondition(newType === 'number' ? 'equals' : 'contains');
                    } },
                    React.createElement("option", { value: "text" }, "Text"),
                    React.createElement("option", { value: "number" }, "Number"))),
            React.createElement("div", { className: "filter-row" },
                React.createElement("label", null, "Condition:"),
                React.createElement("select", { value: condition, onChange: (e) => setCondition(e.target.value) }, filterType === 'text' ? (React.createElement(React.Fragment, null,
                    React.createElement("option", { value: "contains" }, "Contains"),
                    React.createElement("option", { value: "equals" }, "Equals"),
                    React.createElement("option", { value: "startsWith" }, "Starts with"),
                    React.createElement("option", { value: "endsWith" }, "Ends with"))) : (React.createElement(React.Fragment, null,
                    React.createElement("option", { value: "equals" }, "Equals"),
                    React.createElement("option", { value: "greaterThan" }, "Greater than"),
                    React.createElement("option", { value: "lessThan" }, "Less than"),
                    React.createElement("option", { value: "between" }, "Between"))))),
            React.createElement("div", { className: "filter-row" },
                React.createElement("label", null, "Value:"),
                React.createElement("input", { type: filterType === 'number' ? 'number' : 'text', value: value, onChange: (e) => setValue(e.target.value), placeholder: "Enter value...", autoFocus: true })),
            condition === 'between' && (React.createElement("div", { className: "filter-row" },
                React.createElement("label", null, "Value 2:"),
                React.createElement("input", { type: filterType === 'number' ? 'number' : 'text', value: value2, onChange: (e) => setValue2(e.target.value), placeholder: "Enter second value..." })))),
        React.createElement("div", { className: "filter-menu-footer" },
            React.createElement("button", { className: "btn btn-secondary btn-sm", onClick: () => onFilterChange(null) }, "Clear"),
            React.createElement("button", { className: "btn btn-primary btn-sm", onClick: handleApply }, "Apply"))));
}
function ColumnsMenu({ columns, bounds, onClose, onToggleColumn, }) {
    const menuRef = react.useRef(null);
    react.useEffect(() => {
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
    return (React.createElement("div", { ref: menuRef, className: "column-filter-menu columns-menu", style: menuStyle },
        React.createElement("div", { className: "filter-menu-header" },
            React.createElement("strong", null, "Choose Columns")),
        React.createElement("div", { className: "filter-menu-body" },
            React.createElement("div", { className: "filter-values-list" }, columns.map((column) => (React.createElement("label", { key: String(column.field), className: "filter-checkbox-item" },
                React.createElement("input", { type: "checkbox", checked: !column.hide, onChange: () => onToggleColumn(column.field) }),
                React.createElement("span", { className: "checkbox-label" }, column.headerName)))))),
        React.createElement("div", { className: "filter-menu-footer" },
            React.createElement("button", { className: "btn btn-primary btn-sm", onClick: onClose }, "Done"))));
}
// ============================================================================
// MAIN COMPONENT
// ============================================================================
function DataGrid({ data: initialData, columns: initialColumns, onSave, validate, createEmptyRow, title = 'Data Grid', subtitle, enableHistory = true, enableKeyboardShortcuts = true, maxHistorySize = 50, enableExport = true, enableRowGrouping = false, defaultGroupBy = [], onDataChange, }) {
    // ============================================================================
    // STATE
    // ============================================================================
    const [data, setData] = react.useState(initialData);
    const [columns, setColumns] = react.useState(initialColumns);
    const [columnFilters, setColumnFilters] = react.useState(new Map());
    const [sortConfig, setSortConfig] = react.useState(null);
    const [groupBy, setGroupBy] = react.useState(defaultGroupBy);
    const [history, setHistory] = react.useState([{ data: initialData, timestamp: Date.now() }]);
    const [historyIndex, setHistoryIndex] = react.useState(0);
    const [selection, setSelection] = react.useState({
        rows: DataEditor.CompactSelection.empty(),
        columns: DataEditor.CompactSelection.empty(),
    });
    const [columnMenu, setColumnMenu] = react.useState();
    const [showContextMenu, setShowContextMenu] = react.useState(null);
    const [isSaving, setIsSaving] = react.useState(false);
    const [saveMessage, setSaveMessage] = react.useState(null);
    const [validationErrors, setValidationErrors] = react.useState([]);
    const gridRef = react.useRef(null);
    const lastRightClickPos = react.useRef(null);
    react.useRef(null);
    const nextIdRef = react.useRef(Math.max(...initialData.map(r => r.id), 0) + 1);
    // ============================================================================
    // DATA PROCESSING
    // ============================================================================
    // Apply filters
    const filteredData = react.useMemo(() => {
        let result = [...data];
        // Apply column filters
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
        // Apply sorting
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
    // Prepare columns for Glide
    const visibleColumns = react.useMemo(() => columns.filter(col => !col.hide), [columns]);
    const glideColumns = react.useMemo(() => {
        return visibleColumns.map((col) => ({
            id: String(col.field),
            title: col.headerName,
            width: col.width,
            grow: col.flex,
        }));
    }, [visibleColumns]);
    // ============================================================================
    // CELL CONTENT
    // ============================================================================
    const getCellContent = react.useCallback(([col, row]) => {
        var _a;
        const rowData = filteredData[row];
        if (!rowData) {
            return {
                kind: DataEditor.GridCellKind.Text,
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
            kind: DataEditor.GridCellKind.Text,
            data: displayValue,
            displayData: displayValue,
            allowOverlay: (_a = column.editable) !== null && _a !== void 0 ? _a : false,
            readonly: !column.editable,
        };
    }, [filteredData, visibleColumns]);
    // ============================================================================
    // EDITING
    // ============================================================================
    const onCellEdited = react.useCallback(([col, row], newValue) => {
        if (newValue.kind !== DataEditor.GridCellKind.Text)
            return;
        const column = visibleColumns[col];
        const rowData = filteredData[row];
        // Find the original row in unfiltered data
        const originalIndex = data.findIndex(r => r.id === rowData.id);
        if (originalIndex === -1)
            return;
        const updatedData = [...data];
        updatedData[originalIndex] = Object.assign(Object.assign({}, updatedData[originalIndex]), { [column.field]: newValue.data });
        setData(updatedData);
        addToHistory(updatedData);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, filteredData, visibleColumns, onDataChange]);
    // ============================================================================
    // HISTORY MANAGEMENT
    // ============================================================================
    const addToHistory = react.useCallback((newData) => {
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
    const handleUndo = react.useCallback(() => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setData(history[newIndex].data);
            setHistoryIndex(newIndex);
            onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(history[newIndex].data);
        }
    }, [history, historyIndex, onDataChange]);
    const handleRedo = react.useCallback(() => {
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
    const handleAddRow = react.useCallback(() => {
        if (!createEmptyRow)
            return;
        const newRow = Object.assign(Object.assign({}, createEmptyRow()), { id: nextIdRef.current++ });
        const updatedData = [...data, newRow];
        setData(updatedData);
        addToHistory(updatedData);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, createEmptyRow, onDataChange]);
    const handleDeleteRows = react.useCallback(() => {
        const selectedRows = Array.from(selection.rows);
        const updatedData = data.filter((_, index) => !selectedRows.includes(index));
        setData(updatedData);
        addToHistory(updatedData);
        setSelection({ rows: DataEditor.CompactSelection.empty(), columns: DataEditor.CompactSelection.empty() });
        setShowContextMenu(null);
        onDataChange === null || onDataChange === void 0 ? void 0 : onDataChange(updatedData);
    }, [data, selection, onDataChange]);
    const handleDuplicateRow = react.useCallback((rowIndex) => {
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
    }, [data, filteredData, onDataChange]);
    const handleInsertRowAbove = react.useCallback((rowIndex) => {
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
    }, [data, filteredData, createEmptyRow, onDataChange]);
    const handleInsertRowBelow = react.useCallback((rowIndex) => {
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
    }, [data, filteredData, createEmptyRow, onDataChange]);
    // ============================================================================
    // COLUMN OPERATIONS
    // ============================================================================
    const handleSort = react.useCallback((field, direction) => {
        setSortConfig({ field, direction });
    }, []);
    const handlePin = react.useCallback((columnIndex, position) => {
        setColumns(prev => {
            const updated = [...prev];
            updated[columnIndex] = Object.assign(Object.assign({}, updated[columnIndex]), { pinned: position });
            return updated;
        });
    }, []);
    const handleAutosize = react.useCallback((all) => {
        // This would require measuring actual content - simplified for now
        setColumns(prev => {
            return prev.map((col, idx) => (Object.assign(Object.assign({}, col), { width: all || idx === (columnMenu === null || columnMenu === void 0 ? void 0 : columnMenu.col) ? undefined : col.width, flex: all || idx === (columnMenu === null || columnMenu === void 0 ? void 0 : columnMenu.col) ? 1 : col.flex })));
        });
    }, [columnMenu]);
    const handleGroupBy = react.useCallback((field) => {
        setGroupBy(prev => {
            if (prev.includes(field)) {
                return prev.filter(f => f !== field);
            }
            return [...prev, field];
        });
    }, []);
    const handleToggleColumn = react.useCallback((field) => {
        setColumns(prev => {
            return prev.map(col => col.field === field ? Object.assign(Object.assign({}, col), { hide: !col.hide }) : col);
        });
    }, []);
    const handleResetColumns = react.useCallback(() => {
        setColumns(initialColumns);
        setColumnFilters(new Map());
        setSortConfig(null);
        setGroupBy([]);
    }, [initialColumns]);
    const handleFilterChange = react.useCallback((field, filter) => {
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
    const handleClearAllFilters = react.useCallback(() => {
        setColumnFilters(new Map());
    }, []);
    // ============================================================================
    // EXPORT
    // ============================================================================
    const handleExport = react.useCallback(() => {
        exportToCSV(filteredData, columns, `${title.replace(/[^a-z0-9]/gi, '_')}.csv`);
    }, [filteredData, columns, title]);
    // ============================================================================
    // SAVE
    // ============================================================================
    const handleSave = react.useCallback(() => __awaiter(this, void 0, void 0, function* () {
        if (!onSave)
            return;
        // Validate all data
        if (validate) {
            const errors = [];
            data.forEach((row, index) => {
                const error = validate(row);
                if (error) {
                    errors.push(`Row ${index + 1} - ${error.field}: ${error.message}`);
                }
            });
            if (errors.length > 0) {
                setValidationErrors(errors);
                return;
            }
        }
        setValidationErrors([]);
        setIsSaving(true);
        setSaveMessage({ text: '💾 Saving...', isError: false });
        try {
            yield onSave(data);
            setSaveMessage({ text: '✅ Saved successfully!', isError: false });
            setTimeout(() => setSaveMessage(null), 3000);
        }
        catch (error) {
            setSaveMessage({
                text: `❌ Save failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                isError: true
            });
        }
        finally {
            setIsSaving(false);
        }
    }), [data, onSave, validate]);
    // ============================================================================
    // KEYBOARD SHORTCUTS
    // ============================================================================
    react.useEffect(() => {
        if (!enableKeyboardShortcuts)
            return;
        const handleKeyDown = (e) => {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const modKey = isMac ? e.metaKey : e.ctrlKey;
            // Ctrl/Cmd + Z: Undo
            if (modKey && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                handleUndo();
            }
            // Ctrl/Cmd + Y: Redo
            if (modKey && e.key === 'y') {
                e.preventDefault();
                handleRedo();
            }
            // Ctrl/Cmd + S or F12: Save
            if ((modKey && e.key === 's') || e.key === 'F12') {
                e.preventDefault();
                handleSave();
            }
            // F3: Add Row
            if (e.key === 'F3') {
                e.preventDefault();
                handleAddRow();
            }
            // F6 or Delete: Delete selected rows
            if (e.key === 'F6' || (e.key === 'Delete' && selection.rows.length > 0)) {
                e.preventDefault();
                handleDeleteRows();
            }
            // Ctrl/Cmd + A: Select all
            if (modKey && e.key === 'a') {
                e.preventDefault();
                setSelection({
                    rows: DataEditor.CompactSelection.fromSingleSelection([0, filteredData.length]),
                    columns: DataEditor.CompactSelection.empty(),
                });
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [enableKeyboardShortcuts, handleUndo, handleRedo, handleSave, handleAddRow, handleDeleteRows, selection, filteredData]);
    // ============================================================================
    // COLUMN HEADER MENU HANDLERS
    // ============================================================================
    const onHeaderMenuClick = react.useCallback((col, bounds) => {
        setColumnMenu({ col, bounds, type: 'main' });
    }, []);
    // ============================================================================
    // CONTEXT MENU
    // ============================================================================
    react.useEffect(() => {
        const handleContextMenu = (e) => {
            const target = e.target;
            if (target.closest('.dvn-scroller')) {
                lastRightClickPos.current = { x: e.clientX, y: e.clientY };
            }
        };
        window.addEventListener('contextmenu', handleContextMenu, true);
        return () => window.removeEventListener('contextmenu', handleContextMenu, true);
    }, []);
    const onCellContextMenu = react.useCallback((cell, event) => {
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
    react.useEffect(() => {
        const handleClick = () => setShowContextMenu(null);
        if (showContextMenu) {
            window.addEventListener('click', handleClick);
            return () => window.removeEventListener('click', handleClick);
        }
    }, [showContextMenu]);
    // ============================================================================
    // STATS
    // ============================================================================
    const stats = react.useMemo(() => {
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
    return (React.createElement("div", { className: "App" },
        React.createElement("div", { className: "header" },
            React.createElement("div", { className: "title-section" },
                React.createElement("h1", null, title),
                subtitle && React.createElement("p", null, subtitle)),
            React.createElement("div", { className: "action-buttons" },
                React.createElement("button", { className: "btn btn-secondary", onClick: handleUndo, disabled: historyIndex === 0, title: "Undo (Ctrl+Z)" }, "\u21B6 Undo"),
                React.createElement("button", { className: "btn btn-secondary", onClick: handleRedo, disabled: historyIndex >= history.length - 1, title: "Redo (Ctrl+Y)" }, "\u21B7 Redo"),
                React.createElement("button", { className: "btn btn-secondary", onClick: handleAddRow, disabled: !createEmptyRow, title: "Add Row (F3)" }, "\u2795 Add Row"),
                columnFilters.size > 0 && (React.createElement("button", { className: "btn btn-secondary filter-active", onClick: handleClearAllFilters, title: "Clear all filters" },
                    "\uD83D\uDD0D Clear Filters (",
                    columnFilters.size,
                    ")")),
                enableExport && (React.createElement("button", { className: "btn btn-secondary", onClick: handleExport, title: "Export to CSV" }, "\uD83D\uDCE5 Export")),
                onSave && (React.createElement("button", { className: "btn btn-primary", onClick: handleSave, disabled: isSaving, title: "Save (Ctrl+S)" }, "\uD83D\uDCBE Save")))),
        saveMessage && (React.createElement("div", { className: `save-progress ${saveMessage.isError ? 'error' : ''}` }, saveMessage.text)),
        validationErrors.length > 0 && (React.createElement("div", { className: "validation-errors" },
            React.createElement("h4", null, "\u26A0\uFE0F Validation Errors:"),
            React.createElement("ul", null, validationErrors.map((error, index) => (React.createElement("li", { key: index }, error)))))),
        enableKeyboardShortcuts && (React.createElement("div", { className: "shortcuts-info" },
            React.createElement("h3", null, "\u2328\uFE0F Keyboard Shortcuts"),
            React.createElement("div", { className: "shortcuts-grid" },
                React.createElement("div", null,
                    React.createElement("kbd", null, "Ctrl/Cmd"),
                    " + ",
                    React.createElement("kbd", null, "Z"),
                    " ",
                    React.createElement("span", null, "Undo")),
                React.createElement("div", null,
                    React.createElement("kbd", null, "Ctrl/Cmd"),
                    " + ",
                    React.createElement("kbd", null, "Y"),
                    " ",
                    React.createElement("span", null, "Redo")),
                React.createElement("div", null,
                    React.createElement("kbd", null, "Ctrl/Cmd"),
                    " + ",
                    React.createElement("kbd", null, "S"),
                    " or ",
                    React.createElement("kbd", null, "F12"),
                    " ",
                    React.createElement("span", null, "Save")),
                React.createElement("div", null,
                    React.createElement("kbd", null, "F3"),
                    " ",
                    React.createElement("span", null, "Add Row")),
                React.createElement("div", null,
                    React.createElement("kbd", null, "F6"),
                    " or ",
                    React.createElement("kbd", null, "Delete"),
                    " ",
                    React.createElement("span", null, "Delete Selected")),
                React.createElement("div", null,
                    React.createElement("kbd", null, "Ctrl/Cmd"),
                    " + ",
                    React.createElement("kbd", null, "A"),
                    " ",
                    React.createElement("span", null, "Select All")),
                React.createElement("div", null,
                    React.createElement("kbd", null, "Ctrl"),
                    " + ",
                    React.createElement("kbd", null, "C"),
                    " / ",
                    React.createElement("kbd", null, "V"),
                    " ",
                    React.createElement("span", null, "Copy/Paste"))))),
        groupBy.length > 0 && (React.createElement("div", { className: "grouping-info" },
            React.createElement("strong", null, "Grouped by:"),
            " ",
            groupBy.join(', '),
            React.createElement("button", { className: "btn btn-sm", onClick: () => setGroupBy([]) }, "Clear Grouping"))),
        React.createElement("div", { className: "grid-container" },
            React.createElement(DataEditor, { ref: gridRef, getCellContent: getCellContent, columns: glideColumns, rows: filteredData.length, onCellEdited: onCellEdited, onHeaderMenuClick: onHeaderMenuClick, gridSelection: selection, onGridSelectionChange: setSelection, onCellContextMenu: onCellContextMenu, theme: {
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
                }, width: "100%", height: "100%", rowMarkers: "both", smoothScrollX: true, smoothScrollY: true, getCellsForSelection: true, onPaste: true, fillHandle: true })),
        React.createElement("div", { className: "status-bar" },
            React.createElement("div", { className: "status-item" },
                React.createElement("strong", null, "Total Rows:"),
                " ",
                stats.total,
                columnFilters.size > 0 && ` (${stats.filtered} filtered)`),
            React.createElement("div", { className: "status-item" },
                React.createElement("strong", null, "Selected:"),
                " ",
                stats.selected),
            React.createElement("div", { className: "status-item" },
                React.createElement("strong", null, "Status:"),
                " ",
                stats.edited ? '✏️ Modified' : '✓ Saved'),
            React.createElement("div", { className: "status-item" },
                React.createElement("strong", null, "History:"),
                " ",
                historyIndex + 1,
                "/",
                history.length),
            sortConfig && (React.createElement("div", { className: "status-item" },
                React.createElement("strong", null, "Sort:"),
                " ",
                sortConfig.field,
                " (",
                sortConfig.direction,
                ")"))),
        showContextMenu && (React.createElement("div", { className: "custom-context-menu", style: {
                position: 'fixed',
                left: showContextMenu.x,
                top: showContextMenu.y,
                zIndex: 1000,
            } },
            React.createElement("div", { className: "menu-item", onClick: () => handleInsertRowAbove(showContextMenu.row) }, "\u2B06\uFE0F Insert Row Above"),
            React.createElement("div", { className: "menu-item", onClick: () => handleInsertRowBelow(showContextMenu.row) }, "\u2B07\uFE0F Insert Row Below"),
            React.createElement("div", { className: "menu-separator" }),
            React.createElement("div", { className: "menu-item", onClick: () => handleDuplicateRow(showContextMenu.row) }, "\uD83D\uDCCB Duplicate Row"),
            React.createElement("div", { className: "menu-separator" }),
            React.createElement("div", { className: "menu-item delete", onClick: handleDeleteRows }, "\uD83D\uDDD1\uFE0F Delete Row"))),
        columnMenu && columnMenu.type === 'main' && (React.createElement(ColumnHeaderMenu, { column: columns[columnMenu.col], columnIndex: columnMenu.col, bounds: columnMenu.bounds, currentSort: sortConfig || undefined, onClose: () => setColumnMenu(undefined), onSort: (direction) => handleSort(columns[columnMenu.col].field, direction), onPin: (position) => handlePin(columnMenu.col, position), onAutosize: handleAutosize, onGroupBy: () => handleGroupBy(columns[columnMenu.col].field), onShowFilterMenu: () => setColumnMenu(Object.assign(Object.assign({}, columnMenu), { type: 'filter' })), onShowColumnsMenu: () => setColumnMenu(Object.assign(Object.assign({}, columnMenu), { type: 'columns' })), onResetColumns: handleResetColumns })),
        columnMenu && columnMenu.type === 'filter' && (React.createElement(React.Fragment, null, columns[columnMenu.col].filter === 'set' ? (React.createElement(SetFilterMenu, { column: columns[columnMenu.col], bounds: columnMenu.bounds, data: data, currentFilter: columnFilters.get(columns[columnMenu.col].field), onFilterChange: (filter) => {
                handleFilterChange(columns[columnMenu.col].field, filter);
                setColumnMenu(undefined);
            }, onClose: () => setColumnMenu(undefined) })) : (React.createElement(RangeFilterMenu, { column: columns[columnMenu.col], bounds: columnMenu.bounds, currentFilter: columnFilters.get(columns[columnMenu.col].field), onFilterChange: (filter) => {
                handleFilterChange(columns[columnMenu.col].field, filter);
                setColumnMenu(undefined);
            }, onClose: () => setColumnMenu(undefined) })))),
        columnMenu && columnMenu.type === 'columns' && (React.createElement(ColumnsMenu, { columns: columns, bounds: columnMenu.bounds, onClose: () => setColumnMenu(undefined), onToggleColumn: handleToggleColumn }))));
}

exports.DataGrid = DataGrid;
//# sourceMappingURL=index.js.map
