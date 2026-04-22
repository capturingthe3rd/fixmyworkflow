import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "fixmyworkflow.today — An honest AI consultant for every small business",
  description:
    "Talk to Orch. Get a personalized AI Fit Report showing the three highest-leverage AI moves for your business. Free. Always will be.",
  metadataBase: new URL("https://fixmyworkflow.today"),
  openGraph: {
    title: "fixmyworkflow.today",
    description:
      "An honest AI consultant for every small business on earth. Built with Claude Opus 4.7.",
    url: "https://fixmyworkflow.today",
    siteName: "fixmyworkflow.today",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "fixmyworkflow.today",
    description:
      "An honest AI consultant for every small business on earth.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0a0a0a] text-white antialiased font-mono">
        {children}
      </body>
    </html>
  );
}
