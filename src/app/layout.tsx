import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GuildEx — Player-Driven Economy",
  description: "A dungeon master-controlled marketplace where players buy, sell, and compete in a living economy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
