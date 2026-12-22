import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Simvivor — Outwit. Outplay. Simulate.",
  description:
    "A dark, cinematic Survivor-inspired simulation web app. Create custom castaways, map alliances, and run rule-based season simulations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#0d160d] text-[#f2efe9] selection:bg-[#C84B22]/40 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
