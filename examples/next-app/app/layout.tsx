import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rehover example",
  description: "A Next.js app using icons installed by the Rehover CLI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
