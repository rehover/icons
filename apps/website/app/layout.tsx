import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeScript } from "@/components/theme-script";
import "./globals.css";

/**
 * The site shell.
 *
 * Fonts come from the system stack rather than a webfont. That is a deliberate
 * trade: a downloaded typeface costs a render-blocking request and a layout
 * shift on the first visit, and this site's job is to make motion feel
 * instantaneous. Swapping in a self-hosted face later is one `next/font/local`
 * call and a token change.
 */

export const metadata: Metadata = {
  metadataBase: new URL("https://rehover.dev"),
  title: {
    default: "Rehover — animated icons you own",
    template: "%s — Rehover",
  },
  description:
    "Beautiful animated icons for React. Copy the source into your project and change anything you like.",
  openGraph: {
    type: "website",
    siteName: "Rehover",
    title: "Rehover — animated icons you own",
    description:
      "Beautiful animated icons for React. Copy the source into your project and change anything you like.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#101014" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // `suppressHydrationWarning` because ThemeScript writes `data-theme` before
    // React hydrates; without it React would discard the correct value.
    <html lang="en" suppressHydrationWarning className="h-full">
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col">
        {/*
          A skip link is the cheapest meaningful accessibility win on a site
          with a persistent header, and the first thing a keyboard user meets.
        */}
        <a
          href="#main"
          className="sr-only rounded-md bg-raised px-4 py-2 text-sm font-medium ring-1 ring-line focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50"
        >
          Skip to content
        </a>

        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
