import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
export const desktopThemes = ["system", "light", "dark", "nasa", "oled"];
export function appearanceFor(theme, darkSystem) {
    const active = theme === "system" ? (darkSystem ? "dark" : "light") : theme;
    return { skin: active, base: active === "oled" || active === "dark" ? "dark" : "light" };
}
export function WindowControls({ invoke, maximized }) {
    return _jsx(_Fragment, { children: ["min", "max", "close"].map((k, i) => {
            const label = ["最小化", maximized ? "还原窗口" : "最大化窗口", "关闭"][i];
            return _jsx("button", { type: "button", "data-win": k, title: label, "aria-label": label, onClick: () => invoke(k), children: _jsx("svg", { width: "16", height: "16", viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: "1.5", "aria-hidden": "true", children: _jsx("path", { d: ["M3 10h14", maximized ? "M3 7h10v10H3z M7 5V3h10v10h-2" : "M4 4h12v12H4z", "M4 4l12 12M16 4L4 16"][i] }) }) }, k);
        }) });
}
export function AboutPanel(props) {
    const [msg, message] = useState("");
    const report = [props.name + " " + props.version, props.edition, ...props.facts.map(r => r.join("  "))].join("\n");
    return _jsxs("section", { className: "ait-info", children: [_jsx("small", { children: props.edition }), _jsxs("h2", { children: [props.name, "\u3000v", props.version] }), _jsx("dl", { children: props.facts.map(([k, v]) => _jsxs("div", { children: [_jsx("dt", { children: k }), _jsx("dd", { children: v })] }, k)) }), _jsx("div", { role: "status", children: msg }), _jsxs("footer", { children: [_jsx("button", { onClick: async () => { try {
                            await props.copy(report);
                            message("已复制版本摘要");
                        }
                        catch {
                            message("复制失败，请手动选择文本");
                        } }, children: "\u590D\u5236\u8BCA\u65AD\u6458\u8981" }), _jsx("button", { className: "main", onClick: props.close, children: "\u5173\u95ED" })] })] });
}
export function ThemePicker({ value, onChange, labels }) {
    return _jsx("select", { "aria-label": "\u5916\u89C2\u4E3B\u9898", value: value, onChange: e => onChange(e.target.value), children: desktopThemes.map(t => _jsx("option", { value: t, children: labels[t] }, t)) });
}
export function RecordList({ items, action }) {
    return _jsx("div", { className: "ait-records", children: items.map(r => _jsxs("article", { children: [_jsxs("div", { children: [_jsx("strong", { children: r.title }), _jsx("small", { children: r.detail })] }), _jsx("div", { children: r.actions.map(a => _jsx("button", { type: "button", disabled: a.disabled, "data-operation": a.id, onClick: () => action(r.id, a.id), children: a.label }, a.id)) })] }, r.id)) });
}
/** Shared shell works with React editors and stable DOM islands alike. */
export function DesktopShell(p) {
    return _jsxs("div", { className: "ait-desktop", children: [_jsx("header", { className: "ait-title", children: p.title }), _jsx("section", { className: "ait-command", children: p.commands }), _jsxs("div", { className: "ait-center", children: [p.left && _jsx("aside", { className: "ait-dock", children: p.left }), _jsx("main", { children: p.children }), p.right && _jsx("aside", { className: "ait-dock", children: p.right })] }), p.status && _jsx("footer", { className: "ait-status", children: p.status })] });
}
export function attachDesktop(parts) {
    parts.root.classList.add('ait-desktop');
    parts.title.classList.add('ait-title');
    parts.commands?.classList.add('ait-command');
    parts.center?.classList.add('ait-center');
    parts.status?.classList.add('ait-status');
    for (const p of parts.panels || [])
        p.classList.add('ait-dock');
}
export function showDock(panel, toggle, show) {
    panel.classList.toggle("fold", !show);
    panel.inert = !show;
    toggle.setAttribute("aria-expanded", String(show));
    if (!show && panel.contains(document.activeElement))
        toggle.focus();
}
export function populateMenu(menu, trigger, items, action, disabled, focus = true) {
    menu.dataset.owner = trigger.id;
    menu.hidden = false;
    menu.setAttribute("aria-labelledby", trigger.id);
    trigger.setAttribute("aria-expanded", "true");
    menu.replaceChildren();
    for (const item of items) {
        if (!item) {
            const sep = document.createElement("hr");
            sep.setAttribute("role", "separator");
            menu.append(sep);
            continue;
        }
        const [title, id, shortcut] = item, b = document.createElement("button"), k = document.createElement("small");
        b.type = "button";
        b.dataset.go = id;
        b.setAttribute("role", "menuitem");
        b.disabled = disabled(id);
        b.textContent = title;
        k.textContent = shortcut || "";
        b.append(k);
        b.onclick = () => { trigger.focus(); action(id); };
        menu.append(b);
    }
    const rect = trigger.getBoundingClientRect();
    menu.style.left = Math.max(0, Math.min(window.innerWidth - menu.offsetWidth, rect.left)) + "px";
    menu.style.top = (trigger.closest('header')?.getBoundingClientRect().bottom ?? rect.bottom) + "px";
    if (focus)
        menu.querySelector('button:not(:disabled)')?.focus();
}
/** Independent tool windows use the same caption and window commands as the main editor. */
export function ToolTitleBar(p) {
    return _jsxs(_Fragment, { children: [_jsxs("div", { className: "ait-caption", children: [p.icon && _jsx("img", { src: p.icon, alt: "", width: 18, height: 18 }), _jsx("span", { children: p.caption })] }), _jsx("div", { className: "ait-window-buttons", children: _jsx(WindowControls, { invoke: p.invoke, maximized: p.maximized }) })] });
}
/** Default to the system palette when the setting is absent or no longer supported. */
export function applyDesktopTheme(root, preference, darkSystem) {
    const selected = desktopThemes.find(theme => theme === preference) ?? "system";
    const result = appearanceFor(selected, darkSystem);
    root.dataset.theme = result.base;
    root.dataset.skin = result.skin;
    return result;
}
