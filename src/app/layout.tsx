import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PWARegister from "@/components/PWARegister";
import ScrollProgress from "@/components/ScrollProgress";
import { brand } from "@/config/brand";
import { getLang } from "@/lib/i18n-server";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-serif",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const en = lang === "en";
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
    title: en
      ? `${brand.nameShort} · Book direct, no commissions`
      : `${brand.nameShort} · Reserva directa, sin comisiones`,
    description: en
      ? `Ultra-premium hotel. Book directly with ${brand.nameShort}: best-rate guarantee, no middleman commissions.`
      : `Hotel ultra premium. Reserve directamente con ${brand.nameShort}: mejores tarifas garantizadas, sin comisiones de intermediarios.`,
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: brand.nameShort,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0c0f14",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html
      lang={lang}
      data-scroll-behavior="smooth"
      className={`${serif.variable} ${sans.variable}`}
      // White-label: la paleta de brand.ts sobrescribe las variables CSS de Tailwind
      style={{
        "--color-charcoal": brand.colors.bg,
        "--color-charcoal-2": brand.colors.bgAlt,
        "--color-gold": brand.colors.gold,
        "--color-gold-bright": brand.colors.goldBright,
        "--color-bone": brand.colors.bone,
        "--color-bone-dim": brand.colors.boneDim,
        "--color-line": brand.colors.line,
      } as React.CSSProperties}
    >
      <body className="flex min-h-screen flex-col bg-charcoal text-bone">
        {/* Dev: elimina Service Workers y cachés heredados antes de hidratar.
            Sin esto, un SW antiguo sirve chunks viejos de Turbopack y rompe el CSS. */}
        {process.env.NODE_ENV !== "production" && (
          <script
            dangerouslySetInnerHTML={{
              __html:
                '(function(){function clean(){if("serviceWorker" in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister()})}).catch(function(){})}if("caches" in window){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k)})}).catch(function(){})}}clean();addEventListener("load",clean);setTimeout(clean,1500)})()',
            }}
          />
        )}
        <script
          // Captura temprana de beforeinstallprompt: el evento puede dispararse
          // antes de que React hidrate; se guarda en window.__installEvent.
          dangerouslySetInnerHTML={{
            __html:
              'window.__installEvent=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installEvent=e;window.dispatchEvent(new Event("installpromptavailable"))})',
          }}
        />
        <ScrollProgress />
        <Header lang={lang} />
        <main className="flex-1">{children}</main>
        <Footer />
        <PWARegister />
      </body>
    </html>
  );
}
