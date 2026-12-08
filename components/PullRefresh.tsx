"use client";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { RefreshCw } from "lucide-react";

/**
 * Tirer l'écran vers le bas (en haut de page) pour recharger l'app et récupérer la dernière version.
 * Le rechargement natif du navigateur reste désactivé (overscroll-behavior) : celui-ci ne se déclenche
 * qu'au-delà d'un seuil volontaire, jamais depuis une fenêtre ouverte.
 */
const THRESHOLD = 72;   // distance à atteindre (après amortissement) pour déclencher
const MAX = 110;

const Bubble = styled.div<{ $ready: boolean }>`
  position:fixed; top:calc(env(safe-area-inset-top,0px) - 48px); left:50%; z-index:80; pointer-events:none;
  width:44px; height:44px; margin-left:-22px; border-radius:50%; display:grid; place-items:center;
  background:var(--pb-surface); color:${(p) => (p.$ready ? "var(--pb-accent)" : "var(--pb-muted)")};
  box-shadow:0 8px 22px -10px rgba(0,0,0,.35); border:1px solid var(--pb-line);
  .spin{ animation:pb-spin .8s linear infinite; }
  @keyframes pb-spin{ to{ transform:rotate(360deg); } }
`;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function PullRefresh() {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);
  const pullRef = useRef(0);

  useEffect(() => {
    // Nettoie le paramètre ajouté au rechargement pour garder une adresse propre.
    const u = new URL(location.href);
    if (u.searchParams.has("r")) { u.searchParams.delete("r"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
  }, []);

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      if (busy || window.scrollY > 0 || e.touches.length !== 1) { start.current = null; return; }
      if (document.querySelector('[role="dialog"]')) { start.current = null; return; }   // pas depuis une fenêtre ouverte
      start.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (start.current === null) return;
      const dy = e.touches[0].clientY - start.current;
      if (dy <= 0 || window.scrollY > 0) { pullRef.current = 0; setPull(0); return; }
      const v = Math.min(MAX, dy * 0.5);                 // amortissement
      pullRef.current = v; setPull(v);
    };
    const onEnd = async () => {
      if (start.current === null) return;
      start.current = null;
      const v = pullRef.current; pullRef.current = 0;
      if (v < THRESHOLD) { setPull(0); return; }
      setBusy(true); setPull(THRESHOLD);
      try {
        const reg = await navigator.serviceWorker?.getRegistration();
        await Promise.race([reg?.update(), new Promise((r) => setTimeout(r, 1500))]);
      } catch {}
      // Paramètre unique : contourne le cache de GitHub Pages pour charger la dernière version.
      location.replace(`${BASE}/?r=${Date.now()}`);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [busy]);

  if (!pull && !busy) return null;
  const ready = pull >= THRESHOLD;
  return (
    <Bubble $ready={ready || busy} aria-hidden="true"
      style={{ transform: `translateY(${pull + 48}px)`, transition: start.current === null ? "transform .2s ease" : "none", opacity: Math.min(1, pull / 40) }}>
      <RefreshCw size={20} className={busy ? "spin" : ""} style={busy ? undefined : { transform: `rotate(${pull * 3}deg)` }} />
    </Bubble>
  );
}
