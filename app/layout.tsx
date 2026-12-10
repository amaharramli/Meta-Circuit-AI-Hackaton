import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin-wght-normal.woff2",
  variable: "--font-space-grotesk",
  weight: "300 700",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains-mono",
  weight: "100 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Scheme AI — find the bug in your circuit from one photo",
    template: "%s · Scheme AI",
  },
  description:
    "Snap a photo of your breadboard. Scheme AI finds the wiring mistake, explains why it breaks the circuit, and tells you how to fix it. Free for students.",
  openGraph: {
    title: "Scheme AI — find the bug in your circuit from one photo",
    description:
      "Photo of a breadboard in, clear fault and fix out. An AI lab assistant for electronics students.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-navy font-sans text-line">{children}</body>
    </html>
  );
}
