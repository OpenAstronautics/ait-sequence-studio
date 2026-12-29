import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
/** The host owns lifecycle, authorization, transport and message content. */
export function AssistantPanel(p) {
    const l = p.labels, id = p.prefix ?? "ait";
    const [draft, write] = useState(""), [endpoint, setEndpoint] = useState(""), [model, setModel] = useState("");
    const [mode, setMode] = useState(""), [include, setInclude] = useState(false);
    const secret = useRef(null), log = useRef(null);
    const provider = p.providers?.find(item => item.id === mode);
    const remote = !!p.allowRemote && (p.providers ? !!provider : !!endpoint.trim());
    useEffect(() => { if (log.current)
        log.current.scrollTop = log.current.scrollHeight; }, [p.messages, p.busy]);
    function resetDisclosure() {
        setInclude(false);
        if (secret.current)
            secret.current.value = "";
    }
    function choose(value) {
        const next = p.providers?.find(item => item.id === value);
        resetDisclosure();
        setMode(value);
        setModel(next?.model ?? "");
        setEndpoint(next?.endpoint ?? "");
    }
    function send() {
        if (!draft.trim() || p.busy)
            return;
        const credential = remote ? secret.current?.value.trim() ?? "" : "";
        p.onSend(draft.trim(), { ...(remote && provider ? { provider: provider.id } : {}), endpoint: remote ? endpoint : "", model: remote ? model : "", credential, include: remote && !!p.allowContext && include });
        if (!remote || (endpoint.trim() && model.trim() && (!provider?.requiresKey || credential)))
            write("");
    }
    const fields = _jsxs(_Fragment, { children: [_jsxs("label", { children: [l.endpoint, _jsx("input", { type: "url", id: id + "-endpoint", autoComplete: "off", value: endpoint, readOnly: !!provider?.endpoint, disabled: p.busy, placeholder: provider?.placeholder, onChange: e => { setEndpoint(e.target.value); resetDisclosure(); } })] }), _jsxs("label", { children: [l.model, _jsx("input", { id: id + "-model", disabled: p.busy, value: model, onChange: e => setModel(e.target.value) })] }), _jsxs("label", { children: [l.credential, provider?.requiresKey ? " *" : "", _jsx("input", { type: "password", ref: secret, autoComplete: "off", disabled: p.busy, id: id + "-key" })] }), provider?.hint && _jsx("p", { children: provider.hint })] });
    return _jsxs("section", { className: "ait-assistant", "aria-label": l.title, children: [_jsxs("div", { className: "ait-assistant-head", children: [_jsx("strong", { children: l.title }), _jsx("small", { children: remote ? provider?.label ?? l.remote : l.local })] }), _jsxs("div", { className: "ait-assistant-options", children: [p.allowRemote && p.providers && _jsxs("select", { id: id + "-provider", value: mode, "aria-label": l.connection, disabled: p.busy, onChange: e => choose(e.target.value), children: [_jsx("option", { value: "", children: l.local }), p.providers.map(item => _jsx("option", { value: item.id, children: item.label }, item.id))] }), _jsx("p", { children: l.description }), p.allowRemote && (!p.providers || remote) && _jsxs("details", { open: !!provider, children: [_jsx("summary", { children: l.connection }), fields] }, mode), remote && p.allowContext && _jsxs("label", { className: "ait-assistant-share", children: [_jsx("input", { type: "checkbox", checked: include, disabled: p.busy, id: id + "-context", onChange: e => setInclude(e.target.checked) }), " ", l.optIn] }), remote && p.allowContext && include && p.contextPreview && _jsx("div", { className: "ait-assistant-preview", "data-user-content": "true", children: p.contextPreview })] }), _jsxs("div", { className: "ait-assistant-log", ref: log, role: "log", "aria-live": "polite", id: id + "-chat-history", children: [!p.messages.length && p.suggestions?.map(text => _jsx("button", { type: "button", className: "ait-assistant-suggestion", onClick: () => write(text), children: text }, text)), p.messages.map((m, i) => _jsxs("div", { className: "ait-message " + m.role, children: [_jsx("small", { children: l[m.role] }), _jsx("p", { "data-user-content": "true", dir: "auto", children: m.text })] }, i)), p.busy && _jsx("p", { role: "status", children: l.busy }), p.error && _jsx("p", { role: "alert", children: p.error || l.error })] }), _jsx("textarea", { value: draft, maxLength: 8000, placeholder: l.prompt, "aria-label": l.prompt, id: id + "-question", rows: 3, onChange: e => write(e.target.value), onKeyDown: e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                } } }), _jsxs("div", { className: "ait-assistant-actions", children: [_jsx("button", { type: "button", onClick: () => { resetDisclosure(); write(""); p.onClear(); }, children: l.clear }), p.busy ? _jsx("button", { type: "button", onClick: p.onCancel, children: l.cancel }) : _jsx("button", { type: "button", className: "main", id: id + "-ask", disabled: !draft.trim(), onClick: send, children: l.send })] })] });
}
export function DockTabs(p) {
    const rail = useRef(null);
    useEffect(() => { rail.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [p.active]);
    return _jsxs("div", { className: "ait-tabs", children: [_jsx("div", { role: "tablist", ref: rail, children: p.items.map((t, i) => _jsxs("div", { className: "ait-tab", role: "presentation", children: [_jsx("button", { type: "button", role: "tab", "data-tab-id": t.id, "aria-selected": t.id === p.active, tabIndex: t.id === p.active ? 0 : -1, title: t.title, onClick: () => p.onSelect(t.id), onKeyDown: e => {
                                if (e.key === "Delete")
                                    p.onClose(t.id);
                                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                                    const index = (i + (e.key === "ArrowLeft" ? -1 : 1) + p.items.length) % p.items.length;
                                    p.onSelect(p.items[index].id);
                                    rail.current?.querySelectorAll("button[role=tab]")[index]?.focus();
                                }
                            }, children: t.title }), _jsx("button", { type: "button", "aria-label": p.closeLabel + " " + t.title, "data-tab-close": t.id, onClick: () => p.onClose(t.id), children: "\u00D7" })] }, t.id)) }), _jsx("button", { type: "button", title: p.addLabel, "aria-label": p.addLabel, id: p.addId, onClick: p.onAdd, children: "\uFF0B" })] });
}
