import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useRef, useState } from "react";
export function PanelResizeHandle({ label, controls, value, min, max, onChange, onCommit, onReset, orientation = "vertical", step = 8, precision = 0, unitsPerPixel, className, title, children, }) {
    const drag = useRef(undefined);
    const [dragging, setDragging] = useState(false);
    const horizontal = orientation === "horizontal";
    const coordinate = (event) => horizontal ? event.clientY : event.clientX;
    const round = 10 ** Math.max(0, Math.min(6, precision));
    const clamp = (next) => Math.max(min, Math.min(max, Math.round(next * round) / round));
    function finish(event, commit) {
        const active = drag.current;
        if (!active || active.id !== event.pointerId)
            return;
        drag.current = undefined;
        setDragging(false);
        if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
        if (commit)
            onCommit?.(active.last);
        else if (active.last !== active.value)
            onChange(active.value);
    }
    return _jsx("span", { role: "separator", "aria-orientation": orientation, "aria-label": label, "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": value, "aria-controls": controls, tabIndex: 0, title: title, className: ["ait-ui-resize-handle", className].filter(Boolean).join(" "), "data-ait-ui-dragging": dragging || undefined, onPointerDown: event => {
            if (event.button !== 0 || drag.current)
                return;
            const handle = event.currentTarget;
            const ratio = unitsPerPixel?.(handle) ?? 1;
            if (!Number.isFinite(ratio))
                return;
            event.preventDefault();
            handle.focus();
            handle.setPointerCapture(event.pointerId);
            drag.current = { id: event.pointerId, origin: coordinate(event), value, last: value, ratio };
            setDragging(true);
        }, onPointerMove: event => {
            const active = drag.current;
            if (!active || active.id !== event.pointerId)
                return;
            const next = clamp(active.value + (coordinate(event) - active.origin) * active.ratio);
            if (active.last === next)
                return;
            active.last = next;
            onChange(next);
        }, onPointerUp: event => finish(event, true), onPointerCancel: event => finish(event, false), onLostPointerCapture: event => finish(event, false), onDoubleClick: onReset, onKeyDown: event => {
            const before = horizontal ? "ArrowUp" : "ArrowLeft";
            const after = horizontal ? "ArrowDown" : "ArrowRight";
            if (event.key === "Enter" && onReset) {
                event.preventDefault();
                onReset();
                return;
            }
            if (!["Home", "End", before, after].includes(event.key))
                return;
            event.preventDefault();
            const next = clamp(event.key === "Home" ? min : event.key === "End" ? max :
                value + (event.key === after ? step : -step) * (event.shiftKey ? 5 : 1));
            onChange(next);
            onCommit?.(next);
        }, children: children });
}
export function Sidebar({ label, heading, children, collapsed = false, onCollapsedChange, toggleLabel, toggleContent, showContentWhenCollapsed, resize, className, contentClassName, headingClassName, width, collapsedWidth, }) {
    const id = useId();
    const effective = collapsed ? collapsedWidth : width;
    const style = effective !== undefined && Number.isFinite(effective)
        ? { "--ait-ui-pane-width": Math.min(960, Math.max(0, effective)) + "px" }
        : undefined;
    return _jsxs("section", { className: ["ait-ui-sidebar", className].filter(Boolean).join(" "), "aria-label": label, "data-ait-ui-collapsed": collapsed || undefined, style: style, children: [(heading != null || (toggleLabel && onCollapsedChange)) && _jsxs("div", { className: ["ait-ui-sidebar__heading", headingClassName].filter(Boolean).join(" "), children: [heading, toggleLabel && onCollapsedChange && _jsx("button", { type: "button", "aria-label": toggleLabel, "aria-expanded": !collapsed, "aria-controls": id, onClick: () => onCollapsedChange(!collapsed), children: toggleContent ?? toggleLabel })] }), _jsx("div", { id: id, className: ["ait-ui-sidebar__content", contentClassName].filter(Boolean).join(" "), hidden: collapsed && !showContentWhenCollapsed, children: children }), !collapsed && resize && _jsx(PanelResizeHandle, { ...resize, controls: resize.controls ?? id })] });
}
export function BottomPanel({ label, tabs, activeTab, onTabChange, open = true, onOpenChange, toggleLabel, className, }) {
    const id = useId();
    const enabled = tabs.filter(tab => !tab.disabled);
    const selected = enabled.find(tab => tab.id === activeTab) ?? enabled[0];
    return _jsxs("section", { "aria-label": label, className: ["ait-ui-bottom-panel", className].filter(Boolean).join(" "), "data-ait-ui-collapsed": !open || undefined, children: [_jsxs("div", { className: "ait-ui-bottom-panel__heading", children: [_jsx("div", { role: "tablist", "aria-label": label, children: tabs.map((tab, index) => _jsx("button", { type: "button", role: "tab", disabled: tab.disabled, id: id + "-tab-" + index, "aria-selected": selected?.id === tab.id, "aria-controls": id + "-panel-" + index, tabIndex: selected?.id === tab.id ? 0 : -1, onClick: () => {
                                onTabChange(tab.id);
                                if (!open)
                                    onOpenChange?.(true);
                            }, onKeyDown: event => {
                                const { key } = event;
                                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key))
                                    return;
                                event.preventDefault();
                                const position = enabled.indexOf(tab);
                                const count = enabled.length;
                                const next = key === "Home" ? 0 : key === "End" ? count - 1 :
                                    (position + (key === "ArrowRight" ? 1 : count - 1)) % count;
                                const choice = enabled[next];
                                const nextIndex = tabs.indexOf(choice);
                                event.currentTarget.ownerDocument.getElementById(id + "-tab-" + nextIndex)?.focus();
                                onTabChange(choice.id);
                            }, children: tab.label }, tab.id)) }), toggleLabel && onOpenChange && _jsx("button", { type: "button", "aria-expanded": open, "aria-controls": id, onClick: () => onOpenChange(!open), children: toggleLabel })] }), _jsx("div", { id: id, hidden: !open, children: tabs.map((tab, index) => _jsx("div", { role: "tabpanel", id: id + "-panel-" + index, "aria-labelledby": id + "-tab-" + index, hidden: selected?.id !== tab.id, tabIndex: 0, children: tab.content }, tab.id)) })] });
}
export function AIPanel({ label, open, onOpenChange, toggleLabel, toggleContent, status, context, children, className, }) {
    const id = useId();
    return _jsxs("section", { "aria-label": label, className: ["ait-ui-ai-panel", className].filter(Boolean).join(" "), "data-ait-ui-collapsed": !open || undefined, children: [toggleLabel && onOpenChange && _jsx("button", { type: "button", "aria-label": toggleLabel, "aria-expanded": open, "aria-controls": id, onClick: () => onOpenChange(!open), children: toggleContent ?? toggleLabel }), _jsxs("div", { id: id, className: "ait-ui-ai-panel__content", hidden: !open, children: [status != null && _jsx("div", { role: "status", children: status }), context, children] })] });
}
