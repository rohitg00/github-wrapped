import type { Metadata } from "next";
import "./globals.css";
import MotionPreferences from "@/components/MotionPreferences";
import Footer from "@/components/Footer";

const siteUrl = process.env.SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "GitHub Wrapped 2026 - Your Year in Code",
  description: "Discover your coding journey with GitHub Wrapped 2026. See your contributions, streaks, top languages, and developer personality in a beautiful, shareable story.",
  openGraph: {
    title: "GitHub Wrapped 2026 - Your Year in Code",
    description: "Discover your coding journey with GitHub Wrapped 2026",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub Wrapped 2026",
    description: "Your year in code, beautifully wrapped",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0a0f0d] text-white antialiased">
        <MotionPreferences>{children}</MotionPreferences>
        <Footer />
      </body>
    </html>
  );
}
