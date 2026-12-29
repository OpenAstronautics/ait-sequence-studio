export interface AssistantLabels {
    title: string;
    description: string;
    connection: string;
    endpoint: string;
    model: string;
    credential: string;
    optIn: string;
    prompt: string;
    send: string;
    cancel: string;
    clear: string;
    busy: string;
    user: string;
    assistant: string;
    error: string;
    local: string;
    remote: string;
}
export interface AssistantPanelProps {
    labels: AssistantLabels;
    messages: readonly {
        role: "user" | "assistant";
        text: string;
    }[];
    busy: boolean;
    error?: string;
    allowRemote?: boolean;
    allowContext?: boolean;
    prefix?: string;
    providers?: readonly {
        id: string;
        label: string;
        endpoint: string;
        model: string;
        requiresKey?: boolean;
        hint?: string;
        placeholder?: string;
    }[];
    suggestions?: readonly string[];
    contextPreview?: string;
    onSend: (question: string, connection: {
        provider?: string;
        endpoint: string;
        model: string;
        credential: string;
        include: boolean;
    }) => void;
    onCancel: () => void;
    onClear: () => void;
}
/** The host owns lifecycle, authorization, transport and message content. */
export declare function AssistantPanel(p: AssistantPanelProps): import("react").JSX.Element;
export interface DockTabsProps {
    items: readonly {
        id: string;
        title: string;
    }[];
    active: string;
    addLabel: string;
    closeLabel: string;
    onSelect: (id: string) => void;
    onClose: (id: string) => void;
    onAdd: () => void;
    addId?: string;
}
export declare function DockTabs(p: DockTabsProps): import("react").JSX.Element;
