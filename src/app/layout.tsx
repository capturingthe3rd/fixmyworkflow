import type { Metadata } from "next";
import "./globals.css";
import Script from "next/script";

export const metadata: Metadata = {
  title: "Orch · figure out where to start with AI",
  description:
    "A free 10-minute AI consultation for small business owners. Talk to Orch and walk away with three to five moves to start with.",
  metadataBase: new URL("https://fixmyworkflow.today"),
  openGraph: {
    title: "Orch · figure out where to start with AI",
    description:
      "A free 10-minute AI consultation for small business owners. Built with Claude Opus 4.7.",
    url: "https://fixmyworkflow.today",
    siteName: "Orch",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Orch · figure out where to start with AI",
    description:
      "A free 10-minute AI consultation for small business owners.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NODE_ENV === "development" && (
          <Script src="http://localhost:2337/overlay.js" strategy="lazyOnload" />
        )}
      </body>
    </html>
  );
}
