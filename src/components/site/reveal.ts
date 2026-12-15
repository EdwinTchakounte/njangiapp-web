"use client";

import { useEffect, useRef } from "react";

/**
 * Apparition au défilement des éléments .reveal sous le conteneur, y compris ceux ajoutés après le premier rendu (repris des vitrines ZAYRA DRIVE et AGRO).
 * La classe « js » est posée sur <html> au chargement : sans JavaScript, tout reste visible.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    document.documentElement.classList.add("js");
    if (!("IntersectionObserver" in window)) {
      root.querySelectorAll<HTMLElement>(".reveal").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const watch = () => root.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)").forEach((el) => io.observe(el));
    watch();
    // Contenus chargés après coup (forfaits lus sur l'API) : observés dès leur insertion.
    const mo = new MutationObserver(watch);
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return ref;
}
