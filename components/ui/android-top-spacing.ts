"use client";
import { createContext, useEffect, useState } from "react";
import { isShellEnvironment } from "@/lib/shell-detect";

// Reuse the preference that was initially exposed on the message list.
const TOP_SPACING_KEY = "float.chatList.topSpacing.v1";
export const AndroidTopSpacing = createContext({
    nativeInset: null as number | null, systemSpacing: false, toggle: () => {},
});

export function useAndroidTopSpacingState() {
    const [systemSpacing, setSystemSpacing] = useState(false);
    const [nativeInset, setNativeInset] = useState<number | null>(null);
    useEffect(() => {
        if (!isShellEnvironment()) return;
        // Android sends inset updates as a CSS variable. Its read-only getter
        // also covers cold starts where the first notification preceded navigation.
        let fallback = 24;
        try {
            const shell = (window as unknown as { AndroidShell?: { getStatusBarHeightPx?: () => number } }).AndroidShell;
            const px = Number(shell?.getStatusBarHeightPx?.());
            if (Number.isFinite(px) && px > 0) fallback = px;
        } catch { /* Older shells may only expose the injected CSS variable. */ }
        try { setSystemSpacing(window.localStorage.getItem(TOP_SPACING_KEY) === "system"); } catch { /* Storage is optional. */ }
        setNativeInset(fallback);
    }, []);
    function toggle() {
        const next = !systemSpacing;
        setSystemSpacing(next);
        try {
            if (next) window.localStorage.setItem(TOP_SPACING_KEY, "system");
            else window.localStorage.removeItem(TOP_SPACING_KEY);
        } catch { /* The open app still uses this choice. */ }
    }
    return { nativeInset, systemSpacing, toggle };
}
