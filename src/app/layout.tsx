import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Block Loop Go",
  description: "An endless circular obstacle-avoidance game.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}