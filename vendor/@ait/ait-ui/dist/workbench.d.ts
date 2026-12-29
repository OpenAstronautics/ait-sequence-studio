import type { ComponentPropsWithRef, ComponentPropsWithoutRef, PointerEventHandler, ReactNode } from "react";
import type { AppearanceDensity, Theme } from "./appearance.js";
export type { Density, Theme } from "./appearance.js";
export { CommandBar } from "./commands.js";
export type { Command, CommandBarProps } from "./commands.js";
export type ThemeTokens = Partial<Record<`--ait-ui-${string}`, string>>;
export type ThemeScopeProps = ComponentPropsWithRef<"div"> & {
    theme: Theme;
    density: AppearanceDensity;
    tokens?: ThemeTokens;
};
export declare function ThemeScope({ theme, density, className, style, tokens, ...attributes }: ThemeScopeProps): import("react").JSX.Element;
type DragAttributes = Omit<ComponentPropsWithoutRef<"div">, "children" | "onPointerDown"> & {
    "data-tauri-drag-region"?: boolean;
};
export type TitleBarProps = Omit<ComponentPropsWithoutRef<"div">, "title" | "children" | "onDragStart"> & {
    title: ReactNode;
    leading?: ReactNode;
    actions?: ReactNode;
    onDragStart?: PointerEventHandler<HTMLDivElement>;
    dragAttributes?: DragAttributes;
};
export declare function TitleBar({ title, leading, actions, onDragStart, dragAttributes, className, ...attributes }: TitleBarProps): import("react").JSX.Element;
export type StatusBarProps = ComponentPropsWithoutRef<"div"> & {
    start?: ReactNode;
    end?: ReactNode;
    ariaLabel?: string;
    live?: "off" | "polite" | "assertive";
};
export declare function StatusBar({ children, start, end, ariaLabel, live, className, ...attributes }: StatusBarProps): import("react").JSX.Element;
export type WorkbenchHeaderProps = ComponentPropsWithoutRef<"header"> & {
    leading: ReactNode;
    actions?: ReactNode;
    leadingClassName?: string;
    actionsClassName?: string;
};
export declare function WorkbenchHeader({ leading, actions, leadingClassName, actionsClassName, className, children, ...attributes }: WorkbenchHeaderProps): import("react").JSX.Element;
export type WorkbenchLabels = Partial<Record<"activity" | "sidebar" | "workspace" | "bottomPanel" | "aiPanel", string>>;
export type WorkbenchPart = "title" | "body" | "activity" | "sidebar" | "center" | "workspace" | "bottom" | "ai" | "status";
export type WorkbenchProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
    titleBar?: ReactNode;
    activity?: ReactNode;
    sidebar?: ReactNode;
    workspace: ReactNode;
    bottomPanel?: ReactNode;
    statusBar?: ReactNode;
    aiPanel?: ReactNode;
    labels?: WorkbenchLabels;
    partClasses?: Partial<Record<WorkbenchPart, string>>;
    responsive?: "stack" | "keep-rails";
    flush?: boolean;
    workspaceElement?: "section" | "main";
};
export declare function Workbench({ titleBar, activity, sidebar, workspace, bottomPanel, statusBar, aiPanel, labels, className, partClasses, responsive, flush, workspaceElement: Workspace, ...attributes }: WorkbenchProps): import("react").JSX.Element;
