/**
 * « Météo du compte » : analyse le mois et choisit le message le plus utile.
 * Chaque règle produit un signal avec une gravité ; on affiche le plus important,
 * puis un second signal « à surveiller » s’il apporte une autre information.
 */
import { Category, Goal, Settings, Tx, goalSaved, money, shiftYM, ymOf } from "./format";

export type Tone = "sun" | "mild" | "cloud" | "storm";
export type Seg = { t: string; b?: boolean };
export interface Signal { tone: Tone; score: number; text: Seg[]; key: string }
export const TONE_LABEL: Record<Tone, string> = { sun: "Ensoleillé", mild: "Éclaircies", cloud: "Nuageux", storm: "Orageux" };

const B = (t: string): Seg => ({ t, b: true });
const T = (t: string): Seg => ({ t });

export function accountWeather(p: {
  txs: Tx[]; month: string; settings: Settings; goals: Goal[]; catById: (id: string) => Category; first: string;
}): { main: Signal; extra?: Signal } {
  const { txs, month, settings, goals, catById, first } = p;
  const now = new Date();
  const isNow = month === ymOf(now);
  const [y, m] = month.split("-").map(Number);
  const dim = new Date(y, m, 0).getDate();
  const day = isNow ? now.getDate() : dim;
  const daysLeft = isNow ? dim - day + 1 : 0;
  const frac = day / dim;
  const budget = settings.monthlyBudget || 0;

  const list = txs.filter((t) => (t.date || "").startsWith(month));
  const outs = list.filter((t) => t.type !== "in");
  const out = outs.reduce((a, t) => a + t.amount, 0);
  const inc = list.filter((t) => t.type === "in").reduce((a, t) => a + t.amount, 0);
  const prevYm = shiftYM(month, -1);
  const prevAtSameDay = txs.filter((t) => t.type !== "in" && (t.date || "").startsWith(prevYm) && Number(t.date.slice(8, 10)) <= day)
    .reduce((a, t) => a + t.amount, 0);
  const hadIncomeBefore = txs.some((t) => t.type === "in" && (t.date || "") < month);
  const hey = first ? `${first}, ` : "";
  const sig: Signal[] = [];
  const add = (key: string, tone: Tone, score: number, text: Seg[]) => sig.push({ key, tone, score, text });

  if (!txs.length) {
    return { main: { key: "start", tone: "mild", score: 0, text: [T("Ajoute ta première dépense avec le bouton "), B("+"), T(" : la météo de ton compte se mettra à jour toute seule.")] } };
  }

  /* ---------- Mois à venir : prévision ---------- */
  if (month > ymOf(now)) {
    if (!list.length) return { main: { key: "plan-empty", tone: "mild", score: 0, text: [T("Mois à venir : ajoute tes revenus et dépenses prévus (loyer, abonnements, courses…) pour voir ce qu’il te restera.")] } };
    if (budget > 0) {
      const r = budget - out;
      add("pbudget", r >= 0 ? "sun" : "storm", 60, r >= 0
        ? [T("Prévu : "), B(money(out)), T(" de dépenses. Il resterait "), B(money(r)), T(" sur ton budget, soit "), B(`${money(r / dim)} par jour`), T(".")]
        : [T("Prévu : "), B(money(out)), T(", soit "), B(money(-r)), T(" au-dessus de ton budget. Revois tes prévisions.")]);
    }
    if (inc > 0) {
      const save = inc - out;
      add("psave", save >= 0 ? "sun" : "storm", 55, save >= 0
        ? [T("Tu pourrais mettre de côté "), B(money(save)), T(", soit "), B(`${Math.round((save / inc) * 100)} %`), T(" de tes revenus prévus.")]
        : [T("Les dépenses prévues dépassent tes revenus prévus de "), B(money(-save)), T(".")]);
    } else add("pnoinc", "mild", 30, [T("Ajoute aussi tes revenus prévus pour savoir combien tu pourras mettre de côté.")]);
    return pick(sig);
  }

  /* ---------- Mois passé : bilan ---------- */
  if (!isNow) {
    if (!list.length) return { main: { key: "empty", tone: "mild", score: 0, text: [T("Aucune transaction enregistrée ce mois-là.")] } };
    if (budget > 0 && out > budget) add("past-over", "cloud", 50, [T("Ce mois-là, le budget a été dépassé de "), B(money(out - budget)), T(".")]);
    else if (budget > 0) add("past-ok", "sun", 40, [T("Budget respecté ce mois-là, avec "), B(money(budget - out)), T(" d’avance.")]);
    if (inc > 0) add("past-save", inc - out >= 0 ? "sun" : "cloud", 30, inc - out >= 0
      ? [T("Tu avais mis de côté "), B(money(inc - out)), T(", soit "), B(`${Math.round(((inc - out) / inc) * 100)} %`), T(" de tes revenus.")]
      : [T("Les dépenses ont dépassé les revenus de "), B(money(out - inc)), T(".")]);
    if (!sig.length) add("past", "mild", 10, [T("Dépenses du mois : "), B(money(out)), T(".")]);
    return pick(sig);
  }

  /* ---------- Mois en cours ---------- */
  if (budget > 0) {
    const remain = budget - out;
    const perDay = remain / daysLeft;
    const projected = day >= 5 ? Math.round(out / frac) : null;
    const pace = out / (budget * frac);                       // 1 = pile dans le rythme

    if (remain < 0) {
      add("over", "storm", 100, [T(`${hey}budget dépassé de `), B(money(-remain)), T(` avec encore ${daysLeft} jour${daysLeft > 1 ? "s" : ""}. Garde seulement l’essentiel jusqu’à la fin du mois.`)]);
    } else if (projected !== null && projected > budget * 1.05) {
      add("pace", projected > budget * 1.25 ? "storm" : "cloud", 80, [
        T("À ce rythme, tu finiras le mois vers "), B(money(projected)), T(", soit "), B(money(projected - budget)),
        T(" de trop. Pour tenir : "), B(`${money(perDay)} par jour`), T(" maximum."),
      ]);
    } else if (pace <= 0.85 && day >= 3) {
      add("ahead", "sun", 45, [T(`${hey}tu es en avance sur ton budget : il te reste `), B(money(remain)), T(", soit "), B(`${money(perDay)} par jour`), T(` pendant ${daysLeft} jours.`)]);
    } else {
      add("ontrack", "mild", 35, [T("Tu es dans le rythme : "), B(money(remain)), T(" à dépenser, soit "), B(`${money(perDay)} par jour`), T(` pendant ${daysLeft} jours.`)]);
    }
  } else {
    add("nobudget", "mild", 15, [T("Fixe un budget mensuel dans Budgets : la météo pourra alors te dire combien tu peux dépenser par jour.")]);
  }

  // Catégories dépassées ou presque épuisées trop tôt
  const byCat: Record<string, number> = {};
  outs.forEach((t) => { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; });
  const catRisk = Object.entries(settings.budgets || {})
    .filter(([, b]) => b > 0)
    .map(([id, b]) => ({ id, b, v: byCat[id] || 0, r: (byCat[id] || 0) / b }))
    .sort((a, b) => b.r - a.r)[0];
  if (catRisk && catRisk.r > 1) {
    add("cat-over", "cloud", 70, [T("Catégorie "), B(catById(catRisk.id).name), T(" dépassée de "), B(money(catRisk.v - catRisk.b)), T(".")]);
  } else if (catRisk && catRisk.r >= 0.85 && frac < 0.7) {
    add("cat-near", "cloud", 55, [B(catById(catRisk.id).name), T(` déjà à ${Math.round(catRisk.r * 100)} % alors qu’il reste ${daysLeft} jours. Il y reste `), B(money(catRisk.b - catRisk.v)), T(".")]);
  }

  // Grosse dépense récente
  const recentLimit = new Date(now); recentLimit.setDate(now.getDate() - 3);
  const recentIso = `${recentLimit.getFullYear()}-${String(recentLimit.getMonth() + 1).padStart(2, "0")}-${String(recentLimit.getDate()).padStart(2, "0")}`;
  // Les charges fixes (loyer, abonnements) ne sont pas des « grosses dépenses » surprises.
  const FIXED = ["logement", "abonnements"];
  const big = outs.filter((t) => t.date >= recentIso && !FIXED.includes(t.cat)).sort((a, b) => b.amount - a.amount)[0];
  const typical = median(txs.filter((t) => t.type !== "in").map((t) => t.amount));
  if (big && ((budget > 0 && big.amount >= budget * 0.25) || (typical > 0 && big.amount >= typical * 5 && big.amount >= 5000))) {
    add("big", "cloud", 42, [T("Grosse dépense récente : "), B(big.note || catById(big.cat).name), T(" ("), B(money(big.amount)), T("). Pense à compenser sur les prochains jours.")]);
  }

  // Comparaison avec le mois dernier à la même date
  if (prevAtSameDay > 0 && day >= 5) {
    const d = out - prevAtSameDay;
    if (d < -prevAtSameDay * 0.1) add("vs-prev", "sun", 40, [B(money(-d)), T(" de dépenses en moins que le mois dernier à la même date. Bien joué !")]);
    else if (d > prevAtSameDay * 0.25) add("vs-prev-up", "cloud", 45, [T("Tu as dépensé "), B(money(d)), T(" de plus que le mois dernier à la même date.")]);
  }

  // Revenus non saisis
  if (inc === 0 && day >= 10 && hadIncomeBefore) {
    add("no-income", "mild", 30, [T("Aucun revenu noté ce mois-ci : ajoute-le pour que ton disponible soit juste.")]);
  }

  // Oubli de saisie
  const lastDate = list.map((t) => t.date).sort().pop();
  if (lastDate) {
    const gap = Math.floor((+new Date(now.getFullYear(), now.getMonth(), now.getDate()) - +new Date(lastDate)) / 86400000);
    if (gap >= 5) add("gap", "mild", 25, [T(`Rien noté depuis ${gap} jours. Pense à ajouter tes dernières dépenses.`)]);
  }

  // Wishlist presque atteinte
  const close = goals.map((g) => ({ g, r: goalSaved(g) / (g.price || 1) })).filter((x) => x.r >= 0.9 && x.r < 1).sort((a, b) => b.r - a.r)[0];
  if (close) add("wish", "sun", 38, [B(close.g.name), T(" est presque à toi : plus que "), B(money(close.g.price - goalSaved(close.g))), T(".")]);

  return pick(sig);
}

function pick(sig: Signal[]) {
  const s = [...sig].sort((a, b) => b.score - a.score);
  const main = s[0];
  const extra = s.find((x) => x !== main && x.key.split("-")[0] !== main.key.split("-")[0] && x.score >= 25);
  return { main, extra };
}

function median(a: number[]) {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y); const i = Math.floor(s.length / 2);
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
}
