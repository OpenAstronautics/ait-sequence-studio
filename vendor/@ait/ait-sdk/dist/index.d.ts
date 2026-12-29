export type Runtime = "web" | "native";
export type ActionSpec<Input, Output> = {
    readonly input: Input;
    readonly output: Output;
};
type ActionMap<Actions> = {
    readonly [Name in keyof Actions]: ActionSpec<unknown, unknown>;
};
type ActionName<Actions> = Extract<keyof Actions, string>;
export type PlatformErrorCode = "unsupported" | "forbidden" | "invalid" | "unavailable" | "cancelled";
export type PlatformResult<Output> = {
    readonly ok: true;
    readonly value: Output;
} | {
    readonly ok: false;
    readonly error: {
        readonly code: PlatformErrorCode;
    };
};
export type TransportReply = {
    readonly ok: true;
    readonly value: unknown;
} | {
    readonly ok: false;
    readonly code: PlatformErrorCode;
};
export interface ActionRequestOptions {
    readonly signal?: AbortSignal;
}
export type PlatformTransport<Actions extends ActionMap<Actions>> = <Name extends ActionName<Actions>>(action: Name, input: Actions[Name]["input"], options: ActionRequestOptions) => Promise<TransportReply>;
type ActionRule<Spec extends ActionSpec<unknown, unknown>, Capability> = {
    readonly capability?: Capability;
    readonly validateInput: (value: unknown) => value is Spec["input"];
    readonly validateOutput: (value: unknown) => value is Spec["output"];
};
type PlatformRules<Actions extends ActionMap<Actions>, Capability> = {
    readonly [Name in ActionName<Actions>]?: ActionRule<Actions[Name], Capability>;
};
export interface PlatformAdapterOptions<Actions extends ActionMap<Actions>, Capability extends string> {
    readonly runtime: Runtime;
    readonly capabilities: readonly Capability[];
    readonly rules: PlatformRules<Actions, Capability>;
    readonly transport: PlatformTransport<Actions>;
}
export interface PlatformAdapter<Actions extends ActionMap<Actions>, Capability extends string> {
    readonly runtime: Runtime;
    supports(capability: Capability): boolean;
    invoke<Name extends ActionName<Actions>>(action: Name, input: Actions[Name]["input"], options?: ActionRequestOptions): Promise<PlatformResult<Actions[Name]["output"]>>;
}
export declare function createPlatformAdapter<Actions extends ActionMap<Actions>, Capability extends string = string>(options: PlatformAdapterOptions<Actions, Capability>): PlatformAdapter<Actions, Capability>;
export * from "./desktop.js";
export * from "./assistant.js";
