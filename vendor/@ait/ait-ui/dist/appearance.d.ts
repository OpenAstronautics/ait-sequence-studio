export type Theme = "light" | "dark" | "system";
export type Density = "compact" | "comfortable";
export type AppearanceDensity = Density | "spacious";
export type Appearance<T extends string = Theme, D extends string = AppearanceDensity> = Readonly<{
    theme: T;
    density: D;
}>;
export type AppearancePolicy<T extends string = Theme, D extends string = AppearanceDensity> = Readonly<{
    themes: readonly T[];
    densities: readonly D[];
    defaults: Appearance<T, D>;
}>;
type AppearanceStorage = Pick<Storage, "getItem" | "setItem">;
export declare function readAppearance<T extends string, D extends string>(storage: Pick<AppearanceStorage, "getItem"> | null | undefined, key: string, { themes, densities, defaults }: AppearancePolicy<T, D>): Appearance<T, D>;
export declare function writeAppearance<T extends string, D extends string>(storage: Pick<AppearanceStorage, "setItem"> | null | undefined, key: string, { theme, density }: Appearance<T, D>): boolean;
export {};
