import "./globals.css";
import "@/styles/alerts.css";
import React from "react";
import Script from "next/script";

export const metadata = {
  title: "Enterprise RPA Terminal",
  description: "High-frequency telemetry control terminal",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Script src="/dataStream.js" strategy="beforeInteractive" />
        {children}
      </body>
    </html>
  );
}
