"use client";
import React, { useMemo } from "react";
import { AnimatePresence } from "framer-motion";
import styled from "styled-components";
import { motion } from "framer-motion";
import { ArrowDownLeft, ChevronDown, ChevronLeft, ChevronRight, Cloud, CloudLightning, CloudSun, FileText, Gift, Plus, Search, Sun } from "lucide-react";
import { Seg, TONE_LABEL, Tone, accountWeather } from "@/lib/weather";
import { useStore } from "@/lib/store";
import { useWeatherPref } from "@/lib/prefs";
import { Tx, asideOf, byCat, goalLeft, goalSaved, money, moneyShort, ratioTone, shiftYM, shortDate, sortTx, totals, ymMonth, ymOf, ymShort } from "@/lib/format";
import { GoalPhoto } from "./Goals";
import { Donut, buildSlices } from "../Donut";
import { AnimatedAmount, Card, CatIcon, Empty, LinkButton, Progress, RoundButton, Row, Screen, SectionHead } from "../ui";

const Hero = styled.section`
  background:var(--pb-hero);
  padding:calc(14px + env(safe-area-inset-top,0px)) 16px 26px;
  @media (min-width:900px){ border-radius:0 0 32px 32px; padding-top:24px; }
`;
const Inner = styled.div` max-width:760px; margin:0 auto; `;
const Top = styled.div` display:flex; align-items:center; justify-content:space-between; gap:12px; `;
const Avatar = styled(motion.button)`
  width:40px; height:40px; border-radius:50%; overflow:hidden; flex:none;
  background:var(--pb-ink); color:var(--pb-bg); font-weight:600; display:grid; place-items:center;
  img{ width:100%; height:100%; object-fit:cover; }
`;
const Brand = styled.div`
  height:40px; padding:0 16px; border-radius:var(--pb-pill); background:var(--pb-glass);
  backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px);
  display:flex; align-items:center; gap:8px; font-family:var(--pb-font-display); font-weight:600; font-size:15px;
  i{ width:8px; height:8px; border-radius:50%; background:var(--pb-accent); display:block; }
`;
const BalanceZone = styled.div` text-align:center; margin-top:30px; `;
const MonthSwitch = styled.div`
  display:inline-flex; align-items:center; gap:2px; color:var(--pb-muted); font-size:15px; font-weight:500;
  button{ width:30px; height:30px; border-radius:50%; display:grid; place-items:center; color:var(--pb-ink); }
  button:disabled{ opacity:.25; }
  span{ min-width:132px; }
`;
const Tiles = styled.div`
  display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin:20px auto 0; max-width:440px;
  > button, > div{ background:var(--pb-glass); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px);
    border-radius:16px; padding:10px 8px; text-align:center; min-width:0; }
  .l{ font-size:12px; color:var(--pb-muted); font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .v{ font-family:var(--pb-font-display); font-weight:600; font-size:16px; margin-top:2px; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .v.over{ color:var(--pb-danger); } .v.link{ color:var(--pb-accent); font-size:14px; }
`;
const Actions = styled.div`
  display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:28px auto 0; max-width:400px;
`;
const Action = styled(motion.button)`
  display:flex; flex-direction:column; align-items:center; gap:8px; font-size:13px; font-weight:500;
  .c{ width:52px; height:52px; border-radius:50%; display:grid; place-items:center; background:var(--pb-glass);
      backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); color:var(--pb-ink); }
  &.primary .c{ background:var(--pb-ink); color:var(--pb-bg); }
`;
const SpendCard = styled(Card)`
  padding:20px;
  .cols{ display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .lbl{ color:var(--pb-muted); font-size:13px; font-weight:500; }
  .v{ font-family:var(--pb-font-display); font-weight:500; font-size:22px; letter-spacing:-.02em; margin-top:2px; font-variant-numeric:tabular-nums; }
  .v.in{ color:var(--pb-income); }
`;
const GoalStrip = styled.div`
  display:flex; gap:10px; overflow-x:auto; margin:0 -16px; padding:0 16px 4px; scrollbar-width:none;
  &::-webkit-scrollbar{ display:none; }
`;
const MiniGoal = styled(motion.button)`
  flex:none; width:168px; text-align:left; background:var(--pb-surface); border-radius:var(--pb-r-md); padding:12px;
  .n{ font-weight:600; font-size:14px; margin:10px 0 8px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .s{ font-size:12px; color:var(--pb-muted); margin-top:6px; font-variant-numeric:tabular-nums; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
`;
const Bars = styled.div`
  display:grid; grid-template-columns:repeat(6,1fr); gap:10px; align-items:end; height:96px; margin-top:20px;
  .col{ display:flex; flex-direction:column; align-items:center; gap:6px; height:100%; justify-content:flex-end; }
  .b{ width:100%; max-width:38px; border-radius:10px; background:var(--pb-surface-2); }
  .b.cur{ background:var(--pb-accent); }
  .m{ font-size:12px; color:var(--pb-muted); text-transform:capitalize; }
  .m.cur{ color:var(--pb-ink); font-weight:600; }
`;
const TONE_BG: Record<Tone, string> = { sun: "var(--pb-gold-soft)", mild: "var(--pb-accent-soft)", cloud: "var(--pb-surface-2)", storm: "var(--pb-danger-soft)" };
const TONE_FG: Record<Tone, string> = { sun: "var(--pb-gold-ink)", mild: "var(--pb-accent)", cloud: "var(--pb-muted)", storm: "var(--pb-danger)" };
const TONE_ICON = { sun: Sun, mild: CloudSun, cloud: Cloud, storm: CloudLightning };
const Insight = styled(motion.div)<{ $tone: Tone }>`
  display:flex; gap:12px; align-items:flex-start; margin-top:12px; padding:16px 18px; border-radius:var(--pb-r-md);
  background:${(p) => TONE_BG[p.$tone]}; color:var(--pb-ink); font-size:15px; line-height:1.45;
  > svg{ color:${(p) => TONE_FG[p.$tone]}; flex:none; margin-top:2px; }
  .body{ flex:1; min-width:0; }
  .head{ width:100%; display:flex; align-items:center; justify-content:space-between; gap:8px; text-align:left; color:inherit; }
  .head svg{ color:${(p) => TONE_FG[p.$tone]}; flex:none; transition:transform .2s ease; }
  .head[aria-expanded="false"] svg{ transform:rotate(-90deg); }
  .lbl{ font-size:12px; font-weight:600; letter-spacing:.02em; color:${(p) => TONE_FG[p.$tone]}; }
  .txt{ padding-top:3px; }
  .x{ margin-top:8px; padding-top:8px; border-top:1px solid color-mix(in srgb, var(--pb-ink) 10%, transparent); font-size:14px; color:var(--pb-muted); }
  b{ font-weight:600; color:var(--pb-ink); }
`;
const Segs = ({ s }: { s: Seg[] }) => <>{s.map((x, i) => (x.b ? <b key={i}>{x.t}</b> : <React.Fragment key={i}>{x.t}</React.Fragment>))}</>;

const Analysis = styled.ul`
  list-style:none; margin:4px 10px 10px; padding:12px 14px; border-radius:16px; background:var(--pb-bg);
  display:grid; gap:7px; font-size:14px; line-height:1.4; color:var(--pb-muted);
  b{ color:var(--pb-ink); font-weight:600; }
`;
const Dot = styled.i` display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:7px; vertical-align:1px; `;

const listVariants = { show: { transition: { staggerChildren: 0.04 } } };
const itemVariants = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

export default function Home({ month, setMonth, openTx, onEdit, go }: {
  month: string; setMonth: (m: string) => void; openTx: (type?: "in" | "out") => void; onEdit: (t: Tx) => void; go: (tab: string) => void;
}) {
  const { user, settings, txs, catById, goals, sim } = useStore();
  const isNow = month === ymOf(new Date());
  const isFuture = month > ymOf(new Date());
  const maxMonth = shiftYM(ymOf(new Date()), 12);
  const list = useMemo(() => txs.filter((t) => (t.date || "").startsWith(month)), [txs, month]);
  const t = totals(list);
  const prevOut = useMemo(() => totals(txs.filter((x) => (x.date || "").startsWith(shiftYM(month, -1)))).out, [txs, month]);
  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => shiftYM(month, i - 5)), [month]);
  const monthOut = months.map((m) => totals(txs.filter((x) => (x.date || "").startsWith(m))).out);
  const max = Math.max(...monthOut, 1);
  const cats = Object.entries(byCat(list)).sort((a, b) => b[1] - a[1]);
  const { cats: allCats } = useStore();
  // Analyse en clair de la répartition, comparée au mois précédent
  const analysis = useMemo(() => {
    const prev: Record<string, number> = {};
    txs.filter((x) => x.type !== "in" && (x.date || "").startsWith(shiftYM(month, -1))).forEach((x) => { prev[x.cat] = (prev[x.cat] || 0) + x.amount; });
    const lines: { key: string; parts: React.ReactNode }[] = [];
    if (!cats.length || !t.out) return lines;
    const pct = (v: number) => Math.round((v / t.out) * 100);
    const evo = (id: string, v: number) => {
      const p = prev[id] || 0; if (!p) return null;
      const d = Math.round(((v - p) / p) * 100); if (Math.abs(d) < 5) return <>, stable par rapport au mois dernier</>;
      return <>, {d > 0 ? "en hausse" : "en baisse"} de <b>{Math.abs(d)} %</b> par rapport au mois dernier</>;
    };
    const [topId, topV] = cats[0];
    lines.push({ key: "top", parts: <>Premier poste : <b>{catById(topId).name}</b>, {pct(topV)} % de tes dépenses{evo(topId, topV)}.</> });
    const ids = new Set([...cats.map(([id]) => id), ...Object.keys(prev)]);
    const deltas = [...ids].map((id) => ({ id, d: (cats.find(([c]) => c === id)?.[1] || 0) - (prev[id] || 0) }));
    const up = deltas.filter((x) => x.id !== topId && x.d >= 500).sort((a, b) => b.d - a.d)[0];
    const down = deltas.filter((x) => x.id !== topId && x.d <= -500).sort((a, b) => a.d - b.d)[0];
    if (up) lines.push({ key: "up", parts: <>Plus forte hausse : <b>{catById(up.id).name}</b>, +{money(up.d)} par rapport au mois dernier.</> });
    if (down) lines.push({ key: "down", parts: <>Plus belle économie : <b>{catById(down.id).name}</b>, −{money(-down.d)} par rapport au mois dernier.</> });
    if (lines.length < 3 && cats.length > 2) {
      const [lowId, lowV] = cats[cats.length - 1];
      lines.push({ key: "low", parts: <>Poste le plus léger : <b>{catById(lowId).name}</b> ({money(lowV)}).</> });
    }
    return lines.slice(0, 3);
  }, [cats, txs, month, t.out, catById]);

  const donut = useMemo(() => buildSlices(cats, allCats.filter((c) => c.type !== "in").map((c) => c.id), (id) => catById(id).name, t.out),
    [cats, allCats, catById, t.out]);
  const recent = sortTx(list).slice(0, 5);
  const aside = sim?.blank ? 0 : asideOf(goals, month);     // versé sur les objectifs ce mois-ci (ignoré en simulation à zéro)
  const available = t.bal - aside;                           // ce qu’il reste réellement de disponible
  const budget = settings.monthlyBudget;
  const now = new Date();
  const dim = (() => { const [yy, mm] = month.split("-").map(Number); return new Date(yy, mm, 0).getDate(); })();
  const daysLeft = isNow ? dim - now.getDate() + 1 : isFuture ? dim : 0;
  const remain = budget - t.out;
  const topGoals = [...goals].filter((g) => goalLeft(g) > 0).slice(0, 4);
  const first = (settings.profile?.firstName || settings.name || user?.displayName || "").trim().split(" ")[0];

  const weather = useMemo(() => accountWeather({ txs, month, settings, goals, catById, first }), [txs, month, settings, goals, catById, first]);
  const WIcon = TONE_ICON[weather.main.tone];
  const [wxPref, setWxPref] = useWeatherPref();
  const wxOpen = wxPref === "open";

  return (
    <>
      <Hero>
        <Inner>
          <Top>
            <Avatar whileTap={{ scale: 0.92 }} onClick={() => go("settings")} aria-label="Réglages du compte">
              {user?.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : (first[0] || "P").toUpperCase()}
            </Avatar>
            <Brand><i />PolyBudget</Brand>
            <RoundButton $tone="glass" onClick={() => go("history")} aria-label="Rechercher"><Search size={19} /></RoundButton>
          </Top>

          <BalanceZone>
            <MonthSwitch>
              <button onClick={() => setMonth(shiftYM(month, -1))} aria-label="Mois précédent"><ChevronLeft size={18} /></button>
              <span>{isFuture ? `Prévision pour ${ymMonth(month)}` : budget > 0 ? `Reste à dépenser en ${ymMonth(month)}` : `Disponible en ${ymMonth(month)}`}</span>
              <button onClick={() => setMonth(shiftYM(month, 1))} disabled={month >= maxMonth} aria-label="Mois suivant"><ChevronRight size={18} /></button>
            </MonthSwitch>
            <div style={{ marginTop: 10 }}><AnimatedAmount cents={budget > 0 ? remain : available} size={58} /></div>
            <Tiles>
              {budget > 0 ? (
                <button onClick={() => go("history")}>
                  <div className="l">Dépensé</div>
                  <div className="v">{moneyShort(t.out)}</div>
                </button>
              ) : (
                <button onClick={() => go("budgets")}>
                  <div className="l">Reste du budget</div>
                  <div className="v link">Définir</div>
                </button>
              )}
              <button onClick={() => go("budgets")}>
                <div className="l">{daysLeft ? `Par jour sur ${daysLeft} j` : "Budget"}</div>
                {budget > 0 ? <div className="v">{daysLeft ? moneyShort(Math.max(0, remain) / daysLeft) : moneyShort(budget)}</div> : <div className="v link">Définir</div>}
              </button>
              <button onClick={() => go("goals")}>
                <div className="l">Mis de côté</div>
                <div className="v">{moneyShort(aside)}</div>
              </button>
            </Tiles>
          </BalanceZone>

          <Actions>
            <Action className="primary" whileTap={{ scale: 0.92 }} onClick={() => openTx("out")}><span className="c"><Plus size={24} /></span>Dépense</Action>
            <Action whileTap={{ scale: 0.92 }} onClick={() => openTx("in")}><span className="c"><ArrowDownLeft size={22} /></span>Revenu</Action>
            <Action whileTap={{ scale: 0.92 }} onClick={() => go("goals")}><span className="c"><Gift size={22} /></span>Wishlist</Action>
            <Action whileTap={{ scale: 0.92 }} onClick={() => go("report")}><span className="c"><FileText size={22} /></span>Rapport</Action>
          </Actions>
        </Inner>
      </Hero>

      <Screen style={{ paddingTop: 16 }}>
        <SpendCard>
          <div className="cols">
            <div><div className="lbl">Revenus</div><div className="v in">+{money(t.inc)}</div></div>
            <div><div className="lbl">Dépenses</div><div className="v">−{money(t.out)}</div></div>
          </div>
          {budget > 0 && <div style={{ marginTop: 14 }}><Progress pct={(t.out / budget) * 100} tone={ratioTone(t.out, budget)} /></div>}
          <Bars aria-label="Dépenses des six derniers mois">
            {months.map((m, i) => (
              <button className="col" key={m} onClick={() => setMonth(m)} title={`${ymMonth(m)} : ${money(monthOut[i])}`}>
                <motion.div className={`b ${m === month ? "cur" : ""}`} initial={{ height: 4 }}
                  animate={{ height: Math.max(4, (monthOut[i] / max) * 70) }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1], delay: i * 0.04 }} />
                <span className={`m ${m === month ? "cur" : ""}`}>{ymShort(m)}</span>
              </button>
            ))}
          </Bars>
        </SpendCard>

        {wxPref !== "hidden" && (
          <Insight $tone={weather.main.tone} key={weather.main.key + month} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <WIcon size={22} />
            <div className="body">
              <button type="button" className="head" aria-expanded={wxOpen} onClick={() => setWxPref(wxOpen ? "folded" : "open")}
                aria-label={wxOpen ? "Replier la météo du compte" : "Déplier la météo du compte"}>
                <span className="lbl">Météo du compte : {TONE_LABEL[weather.main.tone]}</span>
                <ChevronDown size={18} />
              </button>
              <AnimatePresence initial={false}>
                {wxOpen && (
                  <motion.div key="wx" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} style={{ overflow: "hidden" }}>
                    <div className="txt"><Segs s={weather.main.text} /></div>
                    {weather.extra && <div className="x">À surveiller : <Segs s={weather.extra.text} /></div>}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Insight>
        )}

        <SectionHead><h2>Wishlist</h2><LinkButton onClick={() => go("goals")}>{goals.length ? "Tout voir" : "Ajouter"}</LinkButton></SectionHead>
        {topGoals.length ? (
          <GoalStrip>
            {topGoals.map((g) => { const sv = goalSaved(g); return (
              <MiniGoal key={g.id} whileTap={{ scale: 0.97 }} onClick={() => go("goals")}>
                <GoalPhoto goal={g} size={56} radius={14} />
                <div className="n">{g.name}</div>
                <Progress pct={(sv / (g.price || 1)) * 100} />
                <div className="s">reste {money(g.price - sv)}</div>
              </MiniGoal>
            ); })}
          </GoalStrip>
        ) : (
          <Card><Empty><b>{goals.length ? "Toute ta wishlist est financée" : "Un achat en vue ?"}</b>Ajoute-le à ta wishlist avec sa photo et mets de côté à ton rythme.</Empty></Card>
        )}

        <SectionHead><h2>Transactions</h2><LinkButton onClick={() => go("history")}>Tout voir</LinkButton></SectionHead>
        <Card>
          {recent.length ? (
            <motion.div variants={listVariants} initial="hidden" animate="show">
              {recent.map((x) => <TxRow key={x.id} t={x} onClick={() => onEdit(x)} />)}
            </motion.div>
          ) : <Empty><b>Rien pour l’instant</b>Appuie sur « Dépense » pour commencer.</Empty>}
        </Card>

        <SectionHead><h2>Où va ton argent</h2></SectionHead>
        <Card>
          {cats.length > 0 && <Donut slices={donut.slices} total={t.out} label="Dépensé" />}
          {analysis.length > 0 && (
            <Analysis>{analysis.map((l) => <li key={l.key}>{l.parts}</li>)}</Analysis>
          )}
          {cats.length ? cats.map(([id, v]) => {
            const c = catById(id); const b = settings.budgets?.[id] || 0;
            return (
              <Row as="div" key={id}>
                <CatIcon cat={c} />
                <div className="main">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span className="t"><Dot style={{ background: donut.colorOf(id) }} />{c.name}</span><span className="amt">{money(v)}</span>
                  </div>
                  <div className="s" style={{ marginBottom: 8 }}>{b ? (v <= b ? `reste ${money(b - v)} sur ${money(b)}` : `dépassé de ${money(v - b)}`) : `${Math.round((v / (t.out || 1)) * 100)} % des dépenses`}</div>
                  <Progress pct={(v / (b || t.out || 1)) * 100} tone={b ? ratioTone(v, b) : "ok"} />
                </div>
              </Row>
            );
          }) : <Empty><b>Aucune dépense ce mois-ci</b>Tes catégories apparaîtront ici.</Empty>}
        </Card>
      </Screen>
    </>
  );
}

export function TxRow({ t, onClick }: { t: Tx; onClick: () => void }) {
  const { catById } = useStore();
  const c = catById(t.cat); const inc = t.type === "in";
  return (
    <Row variants={itemVariants} whileTap={{ scale: 0.985 }} onClick={onClick}>
      <CatIcon cat={c} />
      <div className="main">
        <div className="t">{t.note || c.name}</div>
        <div className="s">{t.sim ? <b style={{ color: "var(--pb-accent)", fontWeight: 600 }}>Fictive, </b> : null}{t.note ? `${c.name}, ` : ""}{shortDate(t.date)}</div>
      </div>
      <div className={`amt ${inc ? "in" : ""}`}>{inc ? "+" : "−"}{money(t.amount)}</div>
    </Row>
  );
}
