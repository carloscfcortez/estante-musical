// Some JS engines (Hermes builds without Intl) have no global `Intl` at all; the
// formatjs polyfills below need the object to exist before they attach to it.
const g = globalThis as { Intl?: object };
if (typeof g.Intl === "undefined") g.Intl = {};
export {};
