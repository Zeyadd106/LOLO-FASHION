import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import "@/styles/home.css";
import { LocaleProvider } from "@/hooks/use-locale";
import { logEnvValidation } from "@/lib/env-validation";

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
    apple: "/favicon.ico",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "LOLO FASHION - Premium Women's Fashion",
    description:
      "A premium women's fashion destination featuring elegant dresses and timeless styles.",
    images: ["/favicon.ico"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Validate environment variables on server-side only
  if (typeof window === 'undefined') {
    logEnvValidation()
  }

  return (
    <html lang="en" className={`${cairo.variable} antialiased`}>
      <body className="min-h-screen flex flex-col font-sans">
        <LocaleProvider>
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
