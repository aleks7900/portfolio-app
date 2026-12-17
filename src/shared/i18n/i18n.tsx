import React, {createContext, startTransition, use, useCallback, useContext, useEffect, useMemo, useState} from "react";

export type Dictionary = Record<Lang, Record<string, string>>;
// eslint-disable-next-line react-refresh/only-export-components
export const dict: Dictionary = {ru: {}, ro: {}, en: {}};

// Each language is its own chunk: visitors download only the language they read.
const LOADERS: Record<Lang, () => Promise<{ default: Record<string, string> }>> = {
    ru: () => import("./locales/ru.ts"),
    ro: () => import("./locales/ro.ts"),
    en: () => import("./locales/en.ts"),
};
const pending: Partial<Record<Lang, Promise<void>>> = {};

// eslint-disable-next-line react-refresh/only-export-components
export function isLocaleLoaded(l: Lang): boolean {
    return Object.keys(dict[l]).length > 0;
}

// eslint-disable-next-line react-refresh/only-export-components
export function loadLocale(l: Lang): Promise<void> {
    if (isLocaleLoaded(l)) return Promise.resolve();
    pending[l] ??= LOADERS[l]().then((m) => {
        dict[l] = m.default;
    });
    return pending[l];
}
;


type Vars = Record<string, string | number>;
export type Lang = "ru" | "ro" | "en";
const SUPPORTED: Lang[] = ["ru", "ro", "en"];

// простая интерполяция {{var}} → значение
function langFromPath(pathname: string): Lang | null {
    const path = pathname.replace(/\/+$/, "");
    const last = path.split("/").pop()?.toLowerCase();
    return (last && SUPPORTED.includes(last as Lang)) ? (last as Lang) : null;
}

function withLangInPath(pathname: string, lang: Lang): string {
    const clean = pathname.replace(/\/+$/, "");
    const parts = clean.split("/");
    const last = parts[parts.length - 1]?.toLowerCase() || "";
    if (SUPPORTED.includes(last as Lang)) {
        parts[parts.length - 1] = lang;
    } else {
        parts.push(lang);
    }
    let next = parts.join("/");
    if (!next.startsWith("/")) next = "/" + next;
    return next;
}

function pickInitialLang(): Lang {
    const urlLang = typeof window !== "undefined" ? langFromPath(window.location.pathname) : null;
    if (urlLang) return urlLang;
    const saved = (localStorage.getItem("lang") || "").toLowerCase();
    if (saved.startsWith("ro")) return "ro";
    if (saved.startsWith("en")) return "en";
    const nav = typeof navigator !== "undefined" ? (navigator.language || navigator.languages?.[0] || "") : "";
    if (nav.toLowerCase().startsWith("ro")) return "ro";
    if (nav.toLowerCase().startsWith("en")) return "en";
    return "ru";
}

// простая интерполяция {{var}} → значение
function interpolate(template: string, vars?: Vars): string {
    if (!vars) return template;
    let out = template;
    for (const [k, v] of Object.entries(vars)) {
        // {{var}} с пробелами/без
        const re = new RegExp(`{{\\s*${k}\\s*}}`, "g");
        out = out.replace(re, String(v));
    }
    return out;
}


const I18nCtx = createContext<{
    lang: Lang;
    t: (k: string, vars?: Vars) => string;
    setLang: (l: Lang) => void;
} | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
    const ctx = useContext(I18nCtx);
    if (!ctx) throw new Error("I18n provider missing");
    return ctx;
}

export function I18nProvider({children}: { children: React.ReactNode }) {
    const [lang, setLangState] = useState<Lang>(() => pickInitialLang());

    // Wait for the active language chunk. The first render runs inside startTransition (main.tsx),
    // so the prerendered HTML stays on screen meanwhile.
    if (!isLocaleLoaded(lang)) use(loadLocale(lang));

    // Switching language: fetch the chunk first, then switch without a loading flash.
    const setLang = useCallback((l: Lang) => {
        void loadLocale(l).then(() => startTransition(() => setLangState(l)));
    }, []);

    // sync → localStorage + URL (последний сегмент)
    useEffect(() => {
        localStorage.setItem("lang", lang);
        document.documentElement.lang = lang;
        if (typeof window !== "undefined") {
            const currentInUrl = langFromPath(window.location.pathname);
            const nextPath = withLangInPath(window.location.pathname, lang);
            if (currentInUrl !== lang) {
                // не трогаем query/hash
                const next = nextPath + window.location.search + window.location.hash;
                window.history.replaceState(null, "", next);
            }
        }
    }, [lang]);

    useEffect(() => {
        const onPop = () => {
            const l = langFromPath(window.location.pathname);
            if (l && l !== lang) setLang(l);
        };
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, [lang, setLang]);

    const t = useCallback(
        (k: string, vars?: Vars) => {
            const template = dict[lang]?.[k] ?? dict["ru"]?.[k] ?? k; // если ключа нет — вернём сам ключ
            return interpolate(template, vars);
        },
        [lang]
    );

    const value = useMemo(() => ({lang, t, setLang}), [lang, t, setLang]);
    return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

/** Отрисовка HTML-переводов с подстановкой переменных.
 *  ВНИМАНИЕ: сюда передавайте только безопасные значения!
 */
export function TransHTML({k, vars}: { k: string; vars?: Vars }) {
    const {t} = useI18n();
    return <span dangerouslySetInnerHTML={{__html: t(k, vars)}}/>;
}

// Используй для <a href={toLangHref('/about', lang)}> или Link
// eslint-disable-next-line react-refresh/only-export-components
export function toLangHref(href: string, lang: "ru" | "ro" | "en"): string {
    try {
        const u = new URL(href, window.location.origin);
        const p = withLangInPath(u.pathname, lang);
        return p + u.search + u.hash;
    } catch {
        return withLangInPath(href, lang);
    }
}