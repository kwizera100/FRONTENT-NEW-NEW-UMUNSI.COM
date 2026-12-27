import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import Script from "next/script";
import { GlobalAdScripts } from "@/components/GlobalAdScripts";
import { AdsterraSocialBar } from "@/components/ads/AdsterraSocialBar";
import { PremiumSync } from "@/components/PremiumSync";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Umunsi.com — Entertainment, Health & Social Life through Education",
    template: "%s | Umunsi.com",
  },
  description:
    "Entertainment, Health and Social Life through Education. Home of Umunsimedia.com students App",
  keywords: [
    "Umunsi",
    "amakuru",
    "Rwanda",
    "inkuru",
    "imikino",
    "ikoranabuhanga",
    "imyidagaduro",
    "cinema",
    "health",
  ],
  authors: [{ name: "Umunsi.com" }],
  openGraph: {
    type: "website",
    locale: "rw_RW",
    siteName: "Umunsi.com",
  },
  twitter: {
    card: "summary_large_image",
    site: "@umunsi",
  },
  robots: { index: true, follow: true },
  alternates: {
    types: {
      "application/rss+xml": [{ url: "/rss.xml", title: "Umunsi — Inkuru za Rwanda" }],
    },
  },
  icons: {
    icon: "/images/umunsi-logo.jpg",
    apple: "/images/umunsi-logo.jpg",
  },
  manifest: "/site.webmanifest",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#e5b60d",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="rw" className={`${inter.variable} ${poppins.variable}`}>
      <body className="font-sans">
        {children}
        <PremiumSync />
        <GlobalAdScripts />
        <AdsterraSocialBar />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-1SYPN08WNW"
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-1SYPN08WNW');
          `}
        </Script>
      </body>
    </html>
  );
}
