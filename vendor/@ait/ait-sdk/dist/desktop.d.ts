import { type ActionSpec } from "./index.js";
export declare function windowAdapter(native: boolean, allowed: readonly string[], dispatch: (action: string, input?: string) => Promise<string>): import("./index.js").PlatformAdapter<Record<string, ActionSpec<string | undefined, string>>, string>;
export declare function formatDuration(seconds: number, days?: boolean): string;
export declare function parseDuration(s: string, maxSeconds?: number): number;
export declare function scopedId(...parts: string[]): string;
export declare function bindTitleRegion(header: HTMLElement, invoke: (command: string) => unknown): () => void;
export declare function roleActions(role: string, roles: Readonly<Record<string, readonly string[]>>): string[];
export declare const captionActions: readonly ["min", "max", "state", "drag", "close"];
export declare function bindWindowCaption(header: HTMLElement, invoke: (cmd: string) => Promise<string>, render: (maximized: boolean) => void): () => void;
/** Apply system changes immediately without writing a preference or a document revision. */
export declare function observeSystemColor(listener: (dark: boolean) => void, source?: Pick<MediaQueryList, "matches" | "addEventListener" | "removeEventListener">): () => void;
