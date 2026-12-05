"use client";
import React, { useState } from "react";
import styled from "styled-components";
import { motion } from "framer-motion";
import { money } from "@/lib/format";

/**
 * Anneau de répartition des dépenses.
 * Couleurs : palette catégorielle validée (daltonisme), attribuée dans l’ordre fixe des catégories
 * de dépense de l’utilisateur : une catégorie garde toujours la même couleur, quel que soit son rang.
 * Au-delà de 8 catégories, ou pour les petites parts, tout passe dans « Autres » (gris).
 */
export const SERIES = [
  "var(--viz-1)", "var(--viz-2)", "var(--viz-3)", "var(--viz-4)",
  "var(--viz-5)", "var(--viz-6)", "var(--viz-7)", "var(--viz-8)",
];
export const OTHER = "var(--viz-other)";

export interface Slice { id: string; name: string; value: number; color: string }

const Wrap = styled.div`
  display:flex; justify-content:center; padding:18px 0 6px;
  .ring{ position:relative; width:184px; height:184px; }
  svg{ width:100%; height:100%; transform:rotate(-90deg); overflow:visible; }
  circle{ cursor:pointer; transition:stroke-width .2s var(--pb-ease), opacity .2s; }
  .center{ position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center;
    text-align:center; pointer-events:none; padding:0 34px; }
  .l{ font-size:12px; color:var(--pb-muted); font-weight:500; max-width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .v{ font-family:var(--pb-font-display); font-weight:600; font-size:20px; letter-spacing:-.02em; font-variant-numeric:tabular-nums; margin-top:2px; }
  .p{ font-size:12px; color:var(--pb-muted); margin-top:1px; font-variant-numeric:tabular-nums; }
`;

export function Donut({ slices, total, label }: { slices: Slice[]; total: number; label: string }) {
  const [active, setActive] = useState<string | null>(null);
  const R = 76, SW = 22, C = 2 * Math.PI * R, GAP = slices.length > 1 ? 2.5 : 0;
  let acc = 0;
  const cur = slices.find((s) => s.id === active);

  return (
    <Wrap>
      <div className="ring" onMouseLeave={() => setActive(null)}>
        <svg viewBox="0 0 184 184" role="img" aria-label={`Répartition des dépenses : ${slices.map((s) => `${s.name} ${Math.round((s.value / (total || 1)) * 100)} %`).join(", ")}`}>
          <circle cx="92" cy="92" r={R} fill="none" stroke="var(--pb-surface-2)" strokeWidth={SW} />
          {slices.map((s, i) => {
            const len = (s.value / (total || 1)) * C;
            const off = acc; acc += len;
            const on = active === s.id;
            return (
              <motion.circle key={s.id} cx="92" cy="92" r={R} fill="none" stroke={s.color}
                strokeWidth={on ? SW + 6 : SW}
                strokeDasharray={`${Math.max(0, len - GAP)} ${C}`}
                initial={{ strokeDashoffset: -off + 30, opacity: 0 }}
                animate={{ strokeDashoffset: -off, opacity: active && !on ? 0.35 : 1 }}
                transition={{ duration: 0.6, delay: i * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
                onMouseEnter={() => setActive(s.id)} onClick={() => setActive(on ? null : s.id)}>
                <title>{`${s.name} : ${money(s.value)}`}</title>
              </motion.circle>
            );
          })}
        </svg>
        <div className="center" aria-live="polite">
          <div className="l">{cur ? cur.name : label}</div>
          <div className="v">{money(cur ? cur.value : total)}</div>
          {cur && <div className="p">{Math.round((cur.value / (total || 1)) * 100)} %</div>}
        </div>
      </div>
    </Wrap>
  );
}

/** Construit les parts : couleur fixe par catégorie, petites parts et catégories au-delà de 8 regroupées. */
export function buildSlices(byCat: [string, number][], expenseIds: string[], nameOf: (id: string) => string, total: number) {
  const slot = (id: string) => { const i = expenseIds.indexOf(id); return i >= 0 && i < 8 && id !== "autre" ? SERIES[i] : null; };
  const main: Slice[] = []; let other = 0;
  for (const [id, v] of byCat) {
    const color = slot(id);
    if (color && main.length < 5 && v / (total || 1) >= 0.04) main.push({ id, name: nameOf(id), value: v, color });
    else other += v;
  }
  if (other > 0) main.push({ id: "__other", name: "Autres", value: other, color: OTHER });
  const colorOf = (id: string) => main.find((s) => s.id === id)?.color || OTHER;
  return { slices: main, colorOf };
}
