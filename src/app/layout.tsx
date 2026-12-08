import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { OfflineManager } from "@/components/OfflineManager";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orígenes Kicks · Commerce OS",
  description: "Panel operativo y tienda de Orígenes Kicks",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="dark bg-[#0A0F1D]">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/svg+xml" href="/logo.svg" />
        <link rel="apple-touch-icon" href="/logo.svg" />
        <meta name="theme-color" content="#0A0F1D" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <Script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js" strategy="afterInteractive" />
      </head>
      <body className={`${inter.variable} ${space.variable} min-h-screen bg-[#0A0F1D] font-sans text-slate-100 antialiased`}>
        <AuthProvider>
          {children}
          <OfflineManager />
        </AuthProvider>
      </body>
    </html>
  );
}
