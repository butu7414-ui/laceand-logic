import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/pwa-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lace&Logic | Little details, lovely energy",
  description: "Everyday accessories and beauty finds. Delivery within Ikorodu, Lagos.",
  applicationName: "Lace&Logic",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Lace&Logic",
    statusBarStyle: "default"
  },
  icons: {
    icon: [
      { url: "/icon-192.svg", type: "image/svg+xml", sizes: "192x192" },
      { url: "/icon-512.svg", type: "image/svg+xml", sizes: "512x512" }
    ],
    apple: [{ url: "/icon-192.svg", type: "image/svg+xml", sizes: "192x192" }]
  }
};

export const viewport: Viewport = {
  themeColor: "#fffaf8",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
