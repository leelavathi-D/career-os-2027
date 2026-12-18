import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";
import { ToastProvider } from "@/components/ui";
import { PWARegister } from "@/components/PWARegister";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Career OS 2027", template: "%s · Career OS 2027" },
  description: "Personal career preparation dashboard: roadmap, daily study, DSA, projects, interviews and job search.",
  applicationName: "Career OS 2027",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Career OS", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icons/192", sizes: "192x192", type: "image/png" }], apple: [{ url: "/icons/180", sizes: "180x180" }] },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f7fb" }, { media: "(prefers-color-scheme: dark)", color: "#0b0d17" }],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <ToastProvider>
            {children}
            <PWARegister />
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
