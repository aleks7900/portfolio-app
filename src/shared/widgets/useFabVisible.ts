import { useEffect, useState } from "react";

/**
 * Floating action buttons cover the hero CTAs on phones. On small screens show them only after
 * the visitor has scrolled half a screen; on tablets and desktops they are always visible.
 */
export function useFabVisible(): boolean {
  const [visible, setVisible] = useState(
    () => typeof window === "undefined" || window.matchMedia("(min-width: 768px)").matches
  );
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const update = () => setVisible(desktop.matches || window.scrollY > window.innerHeight * 0.5);
    update();
    window.addEventListener("scroll", update, { passive: true });
    desktop.addEventListener?.("change", update);
    return () => {
      window.removeEventListener("scroll", update);
      desktop.removeEventListener?.("change", update);
    };
  }, []);
  return visible;
}

/** Tailwind classes for the FAB container. */
export function fabClass(visible: boolean): string {
  return `fixed transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0 pointer-events-none"}`;
}
