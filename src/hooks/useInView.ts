import { useEffect, useRef, useState } from "react";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Reports once when an element scrolls into view. Without IntersectionObserver
 * (or with reduced motion) the element is treated as visible immediately so
 * content is never hidden.
 */
export function useInView<T extends Element>(options: { threshold?: number; rootMargin?: string } = {}) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(() =>
    typeof window === "undefined" || !("IntersectionObserver" in window) || prefersReducedMotion()
  );
  const { threshold = 0.2, rootMargin = "0px 0px -8% 0px" } = options;

  useEffect(() => {
    if (inView) return;
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setInView(true);
        observer.disconnect();
      }
    }, { threshold, rootMargin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, threshold, rootMargin]);

  return { ref, inView };
}

/** Tracks which page section is currently being read, for nav active states. */
export function useScrollSpy(ids: readonly string[], fallback: string) {
  const [active, setActive] = useState(fallback);
  const key = ids.join("|");

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio);
        else visible.delete(entry.target.id);
      });
      // The section nearest the top of the reading band wins.
      const ordered = key.split("|").filter((id) => visible.has(id));
      if (ordered.length) setActive(ordered[0]);
    }, { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.01] });
    key.split("|").forEach((id) => {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    });
    return () => observer.disconnect();
  }, [key]);

  return active;
}
