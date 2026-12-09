import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "FinCurate 2.0 | Mutual Fund Analytics",
  description: "Modern, dynamic mutual fund analytics dashboard.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} ${inter.variable} bg-zinc-950 text-zinc-100 antialiased selection:bg-teal-500/30 selection:text-teal-100`}>
        <AppShell>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
