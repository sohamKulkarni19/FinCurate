import type { Metadata, Viewport } from "next";
import { Public_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FinCurate 2.0 | Indian Mutual Fund Analytics",
  description: "Signup-free Indian mutual fund screener, rolling XIRR analyzer, and comparison workbench.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0d0f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${publicSans.className} ${publicSans.variable} ${jetbrainsMono.variable} bg-[#0c0d0f] text-[#f2f1ec] antialiased selection:bg-[#2ea89c]/25 selection:text-[#f2f1ec]`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
