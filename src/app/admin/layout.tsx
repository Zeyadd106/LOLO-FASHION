import type { Metadata } from "next";

// Admin-scoped metadata: enables the iOS "Add to Home Screen" standalone
// experience. `appleWebApp.capable` is required for Web Push on iOS 16.4+.
export const metadata: Metadata = {
  title: "LOLO FASHION Admin",
  appleWebApp: {
    capable: true,
    title: "LOLO FASHION Admin",
    statusBarStyle: "default",
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
