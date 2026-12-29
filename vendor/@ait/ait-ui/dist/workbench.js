import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export { CommandBar } from "./commands.js";
function classes(owned, supplied) {
    return supplied ? owned + " " + supplied : owned;
}
export function ThemeScope({ theme, density, className, style, tokens, ...attributes }) {
    return _jsx("div", { ...attributes, className: classes("ait-ui-scope", className), style: tokens ? { ...tokens, ...style } : style, "data-ait-ui-theme": theme, "data-ait-ui-density": density });
}
export function TitleBar({ title, leading, actions, onDragStart, dragAttributes, className, ...attributes }) {
    return (_jsxs("div", { ...attributes, className: classes("ait-ui-titlebar", className), children: [leading, _jsx("div", { ...dragAttributes, className: classes("ait-ui-titlebar__title", dragAttributes?.className), onPointerDown: onDragStart, children: title }), actions] }));
}
export function StatusBar({ children, start, end, ariaLabel, live, className, ...attributes }) {
    return (_jsxs("div", { ...attributes, role: attributes.role ?? (ariaLabel ? "group" : undefined), "aria-label": ariaLabel ?? attributes["aria-label"], className: classes("ait-ui-statusbar", className), children: [start, _jsx("div", { className: "ait-ui-statusbar__message", "aria-live": live, "aria-atomic": live && live !== "off" ? true : undefined, children: children }), end] }));
}
export function WorkbenchHeader({ leading, actions, leadingClassName, actionsClassName, className, children, ...attributes }) {
    return _jsxs("header", { ...attributes, className: classes("ait-ui-workbench-header", className), children: [_jsx("div", { className: classes("ait-ui-workbench-header__leading", leadingClassName), children: leading }), actions != null && _jsx("div", { className: classes("ait-ui-workbench-header__actions", actionsClassName), children: actions }), children] });
}
export function Workbench({ titleBar, activity, sidebar, workspace, bottomPanel, statusBar, aiPanel, labels, className, partClasses, responsive, flush, workspaceElement: Workspace = "section", ...attributes }) {
    const part = (name) => classes("ait-ui-workbench__" + name, partClasses?.[name]);
    return (_jsxs("div", { ...attributes, className: classes("ait-ui-workbench", className), "data-ait-ui-responsive": responsive, "data-ait-ui-flush": flush || undefined, children: [titleBar != null && _jsx("div", { className: part("title"), children: titleBar }), _jsxs("div", { className: part("body"), children: [activity != null && _jsx("nav", { className: part("activity"), "aria-label": labels?.activity, children: activity }), sidebar != null && _jsx("aside", { className: part("sidebar"), "aria-label": labels?.sidebar, children: sidebar }), _jsxs("div", { className: part("center"), children: [_jsx(Workspace, { className: part("workspace"), "aria-label": labels?.workspace, children: workspace }), bottomPanel != null && (_jsx("section", { className: part("bottom"), "aria-label": labels?.bottomPanel, children: bottomPanel }))] }), aiPanel != null && _jsx("aside", { className: part("ai"), "aria-label": labels?.aiPanel, children: aiPanel })] }), statusBar != null && _jsx("div", { className: part("status"), children: statusBar })] }));
}
