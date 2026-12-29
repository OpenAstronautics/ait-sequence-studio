import { createElement as _createElement } from "react";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { PanelResizeHandle } from "./panels.js";
const minimumWidth = 48;
const maximumWidth = 960;
const defaultWidth = 160;
function safeWidth(value, fallback) {
    if (value === undefined || !Number.isFinite(value))
        return fallback;
    return Math.min(4096, Math.max(1, Math.round(value)));
}
export function constrainColumnWidth(width, limits = {}) {
    const min = safeWidth(limits.min, minimumWidth);
    const max = Math.max(min, safeWidth(limits.max, maximumWidth));
    const requested = safeWidth(width, safeWidth(limits.fallback, defaultWidth));
    return Math.min(max, Math.max(min, requested));
}
export function DataGrid({ rows, columns, getRowKey, ariaLabel, className, tableProps, getRowProps, getCellProps, }) {
    const widths = columns.map(column => constrainColumnWidth(column.width, {
        min: column.minWidth,
        max: column.maxWidth,
    }));
    const tableWidth = widths.reduce((sum, width) => sum + width, 0);
    return (_jsx("div", { className: ["ait-ui-grid-region", className].filter(Boolean).join(" "), tabIndex: 0, role: "region", "aria-label": ariaLabel, children: _jsxs("table", { ...tableProps, className: ["ait-ui-grid", tableProps?.className].filter(Boolean).join(" "), "aria-label": tableProps?.["aria-label"] ?? ariaLabel, style: { ...tableProps?.style, width: tableWidth }, children: [_jsx("colgroup", { children: columns.map((column, index) => _jsx("col", { style: { width: widths[index] } }, column.id)) }), _jsx("thead", { children: _jsx("tr", { children: columns.map(column => _jsx("th", { scope: "col", children: column.header }, column.id)) }) }), _jsx("tbody", { children: rows.map(row => (_createElement("tr", { ...getRowProps?.(row), key: getRowKey(row) }, columns.map(column => {
                        const Cell = column.rowHeader ? "th" : "td";
                        return _createElement(Cell, { ...getCellProps?.(row, column), key: column.id, scope: column.rowHeader ? "row" : undefined, "data-ait-ui-wrap": column.wrap ? "" : undefined },
                            _jsx("div", { className: "ait-ui-grid__cell", children: column.renderCell(row) }));
                    })))) })] }) }));
}
export function ColumnResizeHandle({ label, width, limits, onChange, onPreview, onReset, step = 16, className, title, }) {
    return _jsx(PanelResizeHandle, { label: label, value: constrainColumnWidth(width, limits), min: constrainColumnWidth(1, limits), max: constrainColumnWidth(4096, limits), step: step, onChange: onPreview ?? onChange, onCommit: onPreview ? onChange : undefined, onReset: onReset, title: title, className: ["ait-ui-column-resize", className].filter(Boolean).join(" ") });
}
