import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import "@/styles/home.css";
import { LocaleProvider } from "@/hooks/use-locale";
import { logEnvValidation } from "@/lib/env-validation";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { BrandIntro } from "@/components/brand-intro";

// Single brand font (Cairo, latin + arabic) — same approach as Van-Graph.
const cairo = Cairo({
  subsets: ["latin", "arabic"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "LOLO FASHION - Premium Women's Fashion",
  description:
    "A premium women's fashion destination featuring elegant dresses and timeless styles.",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "LOLO FASHION - Premium Women's Fashion",
    description:
      "A premium women's fashion destination featuring elegant dresses and timeless styles.",
    images: ["/favicon.ico"],
  },
};

export const viewport: Viewport = {
  themeColor: "#54263D",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Validate environment variables on server-side only
  if (typeof window === 'undefined') {
    logEnvValidation()
  }

  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} antialiased`}>
      <body className="min-h-screen flex flex-col font-sans">
        {/* Set lang/dir from saved locale before first paint to avoid RTL/LTR flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var l=localStorage.getItem('locale');if(l==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr'}}catch(e){}`,
          }}
        />
        <LocaleProvider>
          {children}
          <BrandIntro />
          <WhatsAppFloat />
        </LocaleProvider>
      </body>
    </html>
  );
}
