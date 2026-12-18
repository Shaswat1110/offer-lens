import type { Metadata } from "next";
import { Inter, Instrument_Serif, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { SignInDialogProvider } from "@/components/auth/SignInDialog";
import { ScrollTint } from "@/components/chat/ScrollTint";
import { StorageBridge } from "@/components/auth/StorageBridge";
import { AuthNotice } from "@/components/auth/AuthNotice";

const sans = Inter({ variable: "--font-sans-ui", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif-accent", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const mono = Geist_Mono({ variable: "--font-mono-num", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Offer Lens",
  description: "Read an investor term sheet, approve every term, and see what you would really take home. Free for founders.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable} h-full`}>
      <body className="min-h-full flex flex-col"><AuthProvider>
          <StorageBridge />
          <AuthNotice />
          <ScrollTint />
          <SignInDialogProvider>{children}</SignInDialogProvider>
        </AuthProvider></body>
    </html>
  );
}
