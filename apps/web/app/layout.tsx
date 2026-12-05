import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { Canvas } from "@/components/glass/canvas";
import { ToastProvider } from "@/components/primitives/toast";
import { TooltipProvider } from "@/components/primitives/tooltip";
import { APPEARANCE_BOOTSTRAP } from "@/lib/appearance";
import { BRAND } from "@/lib/brand";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description:
    "Audit an AWS bill from a CSV, see the waste with the line items behind it, then prove the saving on next month's bill.",
  // Private preview: nothing here should be indexed yet.
  robots: { index: false, follow: false, nocache: true },
  applicationName: BRAND.name,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#05070A" },
    { media: "(prefers-color-scheme: light)", color: "#F6F7F9" },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-transparency="full"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOTSTRAP }} />
      </head>
      <body className="font-sans antialiased">
        <Canvas />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--surface-raised)] focus:px-3 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        <TooltipProvider>
          <ToastProvider>
            <div className="relative z-10">{children}</div>
          </ToastProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
