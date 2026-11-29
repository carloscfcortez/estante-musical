// Intl polyfills for Tolgee's ICU formatter (plurals, ordinals, `#` numbers) on Hermes,
// which may lack Intl.PluralRules / Intl.NumberFormat (Android emulator error:
// "Intl.PluralRules is not available in this environment"). Each `polyfill.js` only
// installs itself when the engine is missing the feature. Order matters.
import "./intl-global";
import "@formatjs/intl-getcanonicallocales/polyfill.js";
import "@formatjs/intl-locale/polyfill.js";
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";
import "@formatjs/intl-pluralrules/locale-data/pt.js";
import "@formatjs/intl-numberformat/polyfill.js";
import "@formatjs/intl-numberformat/locale-data/en.js";
import "@formatjs/intl-numberformat/locale-data/pt.js";
