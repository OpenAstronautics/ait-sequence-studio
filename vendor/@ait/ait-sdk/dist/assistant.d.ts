/** Presets only. The host must enforce destination policy again at its transport boundary. */
export declare const assistantProviders: readonly [{
    readonly id: "deepseek-lan";
    readonly endpoint: "";
    readonly model: "";
    readonly requiresKey: false;
    readonly protocol: "chat";
}, {
    readonly id: "deepseek";
    readonly endpoint: "https://api.deepseek.com/chat/completions";
    readonly model: "deepseek-flash";
    readonly requiresKey: true;
    readonly protocol: "chat";
}, {
    readonly id: "openai";
    readonly endpoint: "https://api.openai.com/v1/responses";
    readonly model: "gpt-5-mini";
    readonly requiresKey: true;
    readonly protocol: "responses";
}, {
    readonly id: "compatible";
    readonly endpoint: "";
    readonly model: "";
    readonly requiresKey: false;
    readonly protocol: "chat";
}];
export type AssistantProvider = typeof assistantProviders[number]["id"];
export declare function assistantEndpoint(provider: AssistantProvider, address: string): string;
/** Per-conversation ephemeral state. The application supplies its own authorized transport. */
export type AssistantMessage = Readonly<{
    role: "user" | "assistant";
    text: string;
}>;
export interface AssistantConnection {
    provider?: AssistantProvider;
    endpoint: string;
    model: string;
    credential: string;
    include: boolean;
}
export interface AssistantRequest {
    readonly question: string;
    readonly history: readonly AssistantMessage[];
    readonly context?: string;
    readonly signal: AbortSignal;
}
export interface AssistantAdapter {
    local: (request: AssistantRequest) => string | Promise<string>;
    remote?: (request: AssistantRequest, connection: Readonly<Omit<AssistantConnection, "include">>) => Promise<string>;
    context?: () => string;
}
export interface AssistantSnapshot {
    readonly messages: readonly AssistantMessage[];
    readonly busy: boolean;
    readonly error?: "endpoint" | "credential" | "model" | "unavailable" | "failed";
}
export declare function createAssistantSession(adapter: AssistantAdapter): {
    send: (value: string, connection?: Readonly<AssistantConnection>) => Promise<boolean>;
    cancel: () => void;
    clear: () => void;
    getSnapshot: () => AssistantSnapshot;
    subscribe(fn: () => void): () => void;
};
/** Work-area and requested dimensions are logical pixels, independent of DPI. */
export declare function fitWindow(available: {
    width: number;
    height: number;
}, preferred: {
    width: number;
    height: number;
}, minimum?: {
    width: number;
    height: number;
}): {
    width: number;
    height: number;
    minWidth: number;
    minHeight: number;
};
