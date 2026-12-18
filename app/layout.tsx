import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lace&Logic | Little details, lovely energy",
  description: "Everyday accessories and beauty finds. Delivery within Ikorodu, Lagos."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}