import { useState } from "react";

const SHOW_HIDDEN_KEY = "savapav.showHidden";

/** Afficher ou non les activités cachées : même choix sur Activités et Graphes, retenu par le navigateur. */
export function useShowHidden() {
  const [show, setShow] = useState(() => {
    try {
      return localStorage.getItem(SHOW_HIDDEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const update = (next: boolean) => {
    setShow(next);
    try {
      localStorage.setItem(SHOW_HIDDEN_KEY, next ? "1" : "0");
    } catch {
      // stockage indisponible (navigation privée) : le choix vaut pour cette page seulement
    }
  };
  return [show, update] as const;
}
