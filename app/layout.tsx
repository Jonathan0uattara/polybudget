import type { Metadata, Viewport } from "next";
import StyledComponentsRegistry from "@/lib/registry";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "PolyBudget",
  description: "Suivi des dépenses et revenus, synchronisé entre téléphone et ordinateur.",
  manifest: `${base}/manifest.webmanifest`,
  icons: { icon: `${base}/icons/icon-192.png`, apple: `${base}/icons/apple-touch-icon.png` },
  appleWebApp: { capable: true, title: "PolyBudget", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#D7F1E3" },
    { media: "(prefers-color-scheme: dark)", color: "#11382A" },
  ],
};

// Applique le thème choisi avant l’affichage pour éviter un flash de couleur.
const defaultStyle = process.env.NEXT_PUBLIC_STYLE === "pixel" ? "pixel" : "";
const themeScript = `(function(){var d=document.documentElement,s="${defaultStyle}";try{var t=localStorage.getItem("pb-theme");if(t)d.dataset.theme=t;var p=localStorage.getItem("pb-palette");if(p)d.dataset.palette=p;var x=localStorage.getItem("pb-style");if(x)s=x==="pixel"?"pixel":""}catch(e){}if(s)d.dataset.style=s})()`;

const demo = process.env.NEXT_PUBLIC_DEMO === "1";
// Protection contre l’intégration de l’app dans une autre page (clickjacking) — sauf l’aperçu de démo.
const frameGuard = demo ? "" : `if(window.top!==window.self){document.documentElement.style.display="none";try{window.top.location=window.location.href}catch(e){}}`;

/* Politique de sécurité du contenu : le navigateur refuse tout script, connexion ou cadre
   qui ne vient pas de l’app, de Firebase ou de Google Fonts (limite l’impact d’une injection). */
const authDomain = "mes-finances-fbf7c.firebaseapp.com";
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://" + authDomain,
  "frame-src https://" + authDomain + " https://accounts.google.com",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "worker-src 'self'", "manifest-src 'self'",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join("; ");

/* Écran de chargement : affiché dès la première image, avant même le démarrage de l’app,
   puis effacé en fondu quand l’app est prête (attribut data-ready sur <html>). */
const bootCss = `
#pb-boot{position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
  background:var(--pb-bg,#F6FBF8);transition:opacity .35s ease,visibility .35s}
html[data-ready] #pb-boot{opacity:0;visibility:hidden;pointer-events:none}
#pb-boot .mk{width:64px;height:64px;border-radius:20px;background:var(--pb-ink,#141A17);display:flex;align-items:flex-end;justify-content:center;gap:5px;padding:14px}
#pb-boot .mk i{display:block;width:8px;border-radius:3px;background:var(--pb-accent,#0A7A50);transform-origin:bottom;animation:pbRise .5s cubic-bezier(.2,.8,.2,1) both}
#pb-boot .mk i:nth-child(1){height:14px;animation-delay:.05s}
#pb-boot .mk i:nth-child(2){height:22px;animation-delay:.15s}
#pb-boot .mk i:nth-child(3){height:34px;background:var(--pb-gold,#F2B705);animation:pbRise .5s .25s cubic-bezier(.2,.8,.2,1) both,pbBreath 1.6s 1s ease-in-out infinite}
#pb-boot .nm{font:600 17px/1 Manrope,Inter,system-ui,sans-serif;letter-spacing:-.01em;color:var(--pb-ink,#141A17);opacity:0;animation:pbFade .4s .35s ease both}
@keyframes pbRise{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes pbBreath{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.72)}}
@keyframes pbFade{to{opacity:1}}
@media (prefers-reduced-motion:reduce){#pb-boot .mk i,#pb-boot .nm{animation:none;opacity:1}}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        {!demo && <meta httpEquiv="Content-Security-Policy" content={csp} />}
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <script dangerouslySetInnerHTML={{ __html: frameGuard + themeScript }} />
        <style dangerouslySetInnerHTML={{ __html: bootCss }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@500;600&family=Doto:wght@800&family=Space+Mono:wght@400;700&display=swap"
        />
      </head>
      <body>
        <div id="pb-boot" aria-label="Chargement de PolyBudget" role="status">
          <div className="mk"><i /><i /><i /></div>
          <div className="nm">PolyBudget</div>
        </div>
        <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
      </body>
    </html>
  );
}
