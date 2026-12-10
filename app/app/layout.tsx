import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lab workspace",
  description: "Upload a breadboard photo and get a clear diagnosis from Scheme AI.",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return children;
}
