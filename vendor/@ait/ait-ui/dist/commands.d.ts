import type { ReactNode } from "react";
export type Command<Id extends string = string> = Readonly<{
    id: Id;
    label: string;
    icon?: ReactNode;
    disabled?: boolean;
    pressed?: boolean;
    shortcut?: string;
    title?: string;
    className?: string;
}>;
export type CommandBarProps<Id extends string> = {
    commands: readonly Command<Id>[];
    onCommand: (id: Id) => void;
    ariaLabel: string;
    className?: string;
};
export declare function CommandBar<Id extends string>({ commands, onCommand, ariaLabel, className, }: CommandBarProps<Id>): import("react").JSX.Element;
export type CommandMenu<Id extends string = string> = Readonly<{
    id: string;
    label: string;
    icon?: ReactNode;
    commands: readonly Command<Id>[];
}>;
export type MenuBarProps<Id extends string> = {
    menus: readonly CommandMenu<Id>[];
    onCommand: (id: Id) => void;
    ariaLabel: string;
    className?: string;
};
export declare function MenuBar<Id extends string>({ menus, onCommand, ariaLabel, className }: MenuBarProps<Id>): import("react").JSX.Element;
export type CommandShortcut<Id extends string = string> = Readonly<{
    id: Id;
    key: string;
    ctrl?: boolean;
    alt?: boolean;
    shift?: boolean;
    meta?: boolean;
}>;
export type CommandShortcutsOptions<Id extends string> = {
    commands: readonly Command<Id>[];
    shortcuts: readonly CommandShortcut<Id>[];
    onCommand: (id: Id) => void;
    enabled?: boolean;
    allowInEditable?: boolean;
    consumeBlocked?: boolean;
    shouldHandle?: (id: Id, event: KeyboardEvent) => boolean;
};
export declare function useCommandShortcuts<Id extends string>({ commands, shortcuts, onCommand, enabled, allowInEditable, consumeBlocked, shouldHandle, }: CommandShortcutsOptions<Id>): void;
