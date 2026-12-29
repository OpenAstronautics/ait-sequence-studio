import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useRef, useState } from "react";
export function CommandBar({ commands, onCommand, ariaLabel, className, }) {
    return (_jsx("div", { role: "group", "aria-label": ariaLabel, className: ["ait-ui-commandbar", className].filter(Boolean).join(" "), children: commands.map(command => (_jsxs("button", { type: "button", disabled: command.disabled, "aria-pressed": command.pressed, className: command.className, title: command.title, "aria-keyshortcuts": command.shortcut, onClick: () => onCommand(command.id), children: [command.icon != null && _jsx("span", { "aria-hidden": "true", children: command.icon }), command.label] }, command.id))) }));
}
export function MenuBar({ menus, onCommand, ariaLabel, className }) {
    const instanceId = useId();
    const root = useRef(null);
    const [active, setActive] = useState();
    const [open, setOpen] = useState();
    const [focus, setFocus] = useState();
    const current = menus.find(menu => menu.id === active) ?? menus[0];
    const triggerId = (index) => instanceId + "-trigger-" + index;
    const popupId = (index) => instanceId + "-menu-" + index;
    useEffect(() => {
        if (!focus)
            return;
        const position = menus.findIndex(menu => menu.id === focus.menu);
        if (position < 0)
            return;
        const document = root.current?.ownerDocument;
        const id = focus.item === undefined ? triggerId(position) : popupId(position) + "-" + focus.item;
        document?.getElementById(id)?.focus();
        setFocus(undefined);
    }, [focus, instanceId, menus]);
    useEffect(() => {
        if (!open)
            return;
        const element = root.current;
        const document = element?.ownerDocument;
        const dismiss = (event) => {
            if (event.target instanceof Node && !element?.contains(event.target))
                setOpen(undefined);
        };
        document?.addEventListener("pointerdown", dismiss);
        return () => document?.removeEventListener("pointerdown", dismiss);
    }, [open]);
    function show(menu, last = false) {
        setActive(menu.id);
        if (!menu.commands.length) {
            setOpen(undefined);
            setFocus({ menu: menu.id });
            return;
        }
        setOpen(menu.id);
        setFocus({ menu: menu.id, item: last ? menu.commands.length - 1 : 0 });
    }
    function close(menu, restore) {
        setOpen(undefined);
        setFocus(restore ? { menu: menu.id } : undefined);
    }
    function moveMenu(key, index, showItems) {
        const next = key === "Home" ? 0 : key === "End" ? menus.length - 1 :
            (index + (key === "ArrowRight" ? 1 : menus.length - 1)) % menus.length;
        const menu = menus[next];
        if (showItems)
            show(menu);
        else {
            setActive(menu.id);
            setFocus({ menu: menu.id });
        }
    }
    function triggerKey(event, menu, index) {
        const { key } = event;
        if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) {
            event.preventDefault();
            moveMenu(key, index, open !== undefined);
        }
        else if (key === "ArrowDown" || key === "ArrowUp") {
            event.preventDefault();
            show(menu, key === "ArrowUp");
        }
        else if (key === "Escape" && open) {
            event.preventDefault();
            close(menu, true);
        }
    }
    function itemKey(event, menu, index, item) {
        const { key } = event;
        if (key === "Escape") {
            event.preventDefault();
            close(menu, true);
            return;
        }
        if (key === "ArrowLeft" || key === "ArrowRight") {
            event.preventDefault();
            moveMenu(key, index, true);
            return;
        }
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(key))
            return;
        event.preventDefault();
        const count = menu.commands.length;
        const next = key === "Home" ? 0 : key === "End" ? count - 1 :
            (item + (key === "ArrowDown" ? 1 : count - 1)) % count;
        setFocus({ menu: menu.id, item: next });
    }
    return _jsx("div", { ref: root, role: "menubar", "aria-label": ariaLabel, className: ["ait-ui-menubar", className].filter(Boolean).join(" "), onBlur: event => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
                setOpen(undefined);
                setFocus(undefined);
            }
        }, children: menus.map((menu, index) => {
            const shown = menu.id === open;
            return _jsxs("div", { role: "none", className: "ait-ui-menubar__group", children: [_jsxs("button", { type: "button", role: "menuitem", id: triggerId(index), tabIndex: menu.id === current?.id ? 0 : -1, "aria-haspopup": "menu", "aria-expanded": shown, "aria-controls": shown ? popupId(index) : undefined, "aria-disabled": !menu.commands.length || undefined, onFocus: () => setActive(menu.id), onKeyDown: event => triggerKey(event, menu, index), onClick: () => shown ? close(menu, true) : show(menu), children: [menu.icon != null && _jsx("span", { "aria-hidden": "true", children: menu.icon }), menu.label] }), shown && _jsx("div", { role: "menu", id: popupId(index), "aria-labelledby": triggerId(index), className: "ait-ui-menubar__popup", children: menu.commands.map((command, item) => (_jsxs("button", { type: "button", id: popupId(index) + "-" + item, tabIndex: -1, role: command.pressed === undefined ? "menuitem" : "menuitemcheckbox", "aria-checked": command.pressed, "aria-disabled": command.disabled || undefined, "aria-keyshortcuts": command.shortcut, className: command.className, title: command.title, onKeyDown: event => itemKey(event, menu, index, item), onClick: () => {
                                if (command.disabled)
                                    return;
                                close(menu, true);
                                onCommand(command.id);
                            }, children: [command.icon != null && _jsx("span", { "aria-hidden": "true", children: command.icon }), command.label] }, command.id))) })] }, menu.id);
        }) });
}
export function useCommandShortcuts({ commands, shortcuts, onCommand, enabled = true, allowInEditable = false, consumeBlocked = false, shouldHandle, }) {
    useEffect(() => {
        if (!enabled)
            return;
        const onKey = (event) => {
            if (event.defaultPrevented || event.repeat || event.isComposing)
                return;
            const target = event.target;
            if (!allowInEditable && target instanceof HTMLElement &&
                (target.isContentEditable || target.closest("input, textarea, select, [role=textbox]")))
                return;
            const shortcut = shortcuts.find(binding => binding.key.toLowerCase() === event.key.toLowerCase() &&
                Boolean(binding.ctrl) === event.ctrlKey && Boolean(binding.alt) === event.altKey &&
                Boolean(binding.shift) === event.shiftKey && Boolean(binding.meta) === event.metaKey);
            if (!shortcut)
                return;
            const command = commands.find(item => item.id === shortcut.id);
            if (!command)
                return;
            if (command.disabled || shouldHandle?.(command.id, event) === false) {
                if (consumeBlocked)
                    event.preventDefault();
                return;
            }
            event.preventDefault();
            onCommand(command.id);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [commands, shortcuts, onCommand, enabled, allowInEditable, consumeBlocked, shouldHandle]);
}
