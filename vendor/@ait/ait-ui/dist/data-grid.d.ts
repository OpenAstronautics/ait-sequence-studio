import type { ComponentPropsWithoutRef, Key, ReactNode } from "react";
export type ColumnWidthLimits = {
    min?: number;
    max?: number;
    fallback?: number;
};
export declare function constrainColumnWidth(width: number | undefined, limits?: ColumnWidthLimits): number;
export type DataGridColumn<Row> = Readonly<{
    id: string;
    header: ReactNode;
    renderCell: (row: Row) => ReactNode;
    width?: number;
    minWidth?: number;
    maxWidth?: number;
    wrap?: boolean;
    rowHeader?: boolean;
}>;
type GridDataAttributes = {
    [Name in `data-${string}`]?: string | number | boolean;
};
type GridPartProps<Element extends "table" | "tr" | "td"> = Omit<ComponentPropsWithoutRef<Element>, "children"> & GridDataAttributes;
export type DataGridProps<Row> = {
    rows: readonly Row[];
    columns: readonly DataGridColumn<Row>[];
    getRowKey: (row: Row) => Key;
    ariaLabel: string;
    className?: string;
    tableProps?: GridPartProps<"table">;
    getRowProps?: (row: Row) => GridPartProps<"tr">;
    getCellProps?: (row: Row, column: DataGridColumn<Row>) => GridPartProps<"td">;
};
export declare function DataGrid<Row>({ rows, columns, getRowKey, ariaLabel, className, tableProps, getRowProps, getCellProps, }: DataGridProps<Row>): import("react").JSX.Element;
export type ColumnResizeHandleProps = {
    label: string;
    width: number;
    limits?: ColumnWidthLimits;
    onChange: (width: number) => void;
    onPreview?: (width: number) => void;
    onReset?: () => void;
    step?: number;
    className?: string;
    title?: string;
};
export declare function ColumnResizeHandle({ label, width, limits, onChange, onPreview, onReset, step, className, title, }: ColumnResizeHandleProps): import("react").JSX.Element;
export {};
