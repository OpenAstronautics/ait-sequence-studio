export declare const desktopThemes: readonly ["system", "light", "dark", "nasa", "oled"];
export type DesktopTheme = typeof desktopThemes[number];
export declare function appearanceFor(theme: DesktopTheme, darkSystem: boolean): {
    readonly skin: "dark" | "light" | "nasa" | "oled";
    readonly base: "dark" | "light";
};
export declare function WindowControls({ invoke, maximized }: {
    invoke: (cmd: "min" | "max" | "close") => void;
    maximized: boolean;
}): import("react").JSX.Element;
export declare function AboutPanel(props: {
    name: string;
    version: string;
    edition: string;
    facts: ReadonlyArray<[string, string]>;
    copy: (text: string) => Promise<void>;
    close: () => void;
}): import("react").JSX.Element;
export declare function ThemePicker({ value, onChange, labels }: {
    value: DesktopTheme;
    onChange: (k: DesktopTheme) => void;
    labels: Record<DesktopTheme, string>;
}): import("react").JSX.Element;
export type RecordAction = {
    id: string;
    label: string;
    disabled?: boolean;
};
export declare function RecordList({ items, action }: {
    items: ReadonlyArray<{
        id: string;
        title: string;
        detail: string;
        actions: RecordAction[];
    }>;
    action: (id: string, cmd: string) => void;
}): import("react").JSX.Element;
/** Shared shell works with React editors and stable DOM islands alike. */
export declare function DesktopShell(p: {
    title: React.ReactNode;
    commands: React.ReactNode;
    children: React.ReactNode;
    left?: React.ReactNode;
    right?: React.ReactNode;
    status?: React.ReactNode;
    compact?: boolean;
}): import("react").JSX.Element;
export declare function attachDesktop(parts: {
    root: HTMLElement;
    title: HTMLElement;
    commands?: HTMLElement | null;
    center?: HTMLElement | null;
    panels?: HTMLElement[];
    status?: HTMLElement | null;
}): void;
export declare function showDock(panel: HTMLElement, toggle: HTMLElement, show: boolean): void;
type MenuRow = readonly [string, string, string?] | null;
export declare function populateMenu(menu: HTMLElement, trigger: HTMLElement, items: readonly MenuRow[], action: (id: string) => void, disabled: (id: string) => boolean, focus?: boolean): void;
/** Independent tool windows use the same caption and window commands as the main editor. */
export declare function ToolTitleBar(p: {
    caption: string;
    icon?: string;
    invoke: (cmd: "min" | "max" | "close") => void;
    maximized: boolean;
}): import("react").JSX.Element;
/** Default to the system palette when the setting is absent or no longer supported. */
export declare function applyDesktopTheme(root: Pick<HTMLElement, "dataset">, preference: unknown, darkSystem: boolean): {
    readonly skin: "dark" | "light" | "nasa" | "oled";
    readonly base: "dark" | "light";
};
export {};
