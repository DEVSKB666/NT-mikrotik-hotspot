import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "N&T WiFi Control",
  description: "Modern MikroTik HotSpot management dashboard",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
