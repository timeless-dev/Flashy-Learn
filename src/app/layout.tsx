import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { ProgressProvider } from "@/lib/progress/provider";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const notoKr = Noto_Sans_KR({
  variable: "--font-noto-kr",
  weight: ["400", "500", "700", "900"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Flashy — Learn languages with science-backed flashcards",
    template: "%s · Flashy",
  },
  description:
    "Learn Korean (and more) with spaced-repetition flashcards, TOPIK-level decks, topic decks, quizzes, listening drills and a Hangul guide.",
  applicationName: "Flashy",
};

export const viewport: Viewport = {
  themeColor: "#f6f6fb",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${notoKr.variable} h-full`}>
      <body className="min-h-full">
        <ProgressProvider>{children}</ProgressProvider>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
