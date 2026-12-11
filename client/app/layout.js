import "./index.css";
import "blobatar/motion.css";
import "blobatar/gaze.css";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5173"),
  title: {
    default: "Kaevrix — Competitive Learning & Quiz Arena",
    template: "%s | Kaevrix",
  },
  description:
    "Transform passive video watching into structured learning roadmaps, solo study sessions, and real-time multiplayer knowledge duels.",
  openGraph: {
    title: "Kaevrix — Competitive Learning & Quiz Arena",
    description:
      "Structured AI learning roadmaps, solo training rooms, and real-time multiplayer quiz duels.",
    type: "website",
    siteName: "Kaevrix",
    images: [{ url: "/logo.png", width: 512, height: 512, alt: "Kaevrix" }],
  },
  twitter: {
    card: "summary",
    title: "Kaevrix — Competitive Learning & Quiz Arena",
    description:
      "Structured AI learning roadmaps, solo training rooms, and real-time multiplayer quiz duels.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/logo-black.png?v=2",
    shortcut: "/logo-black.png?v=2",
    apple: "/logo-black.png?v=2",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
