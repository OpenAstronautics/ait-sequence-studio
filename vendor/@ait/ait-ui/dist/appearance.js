export function readAppearance(storage, key, { themes, densities, defaults }) {
    try {
        const raw = storage?.getItem(key);
        if (raw == null)
            return defaults;
        const value = JSON.parse(raw);
        if (!value || typeof value !== "object" || Array.isArray(value))
            return defaults;
        const fields = value;
        return {
            theme: themes.find(theme => theme === fields.theme) ?? defaults.theme,
            density: densities.find(density => density === fields.density) ?? defaults.density,
        };
    }
    catch {
        return defaults;
    }
}
export function writeAppearance(storage, key, { theme, density }) {
    if (!storage)
        return false;
    try {
        storage.setItem(key, JSON.stringify({ theme, density }));
        return true;
    }
    catch {
        return false;
    }
}
