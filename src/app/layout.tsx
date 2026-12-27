import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Londrina_Solid, Noto_Sans_KR, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { Analytics } from "@/components/analytics";
import { MotionProvider } from "@/components/motion-provider";
import { VisitCounter } from "@/components/visit-counter";
import { ProgressProvider } from "@/lib/progress/provider";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

/** The site's Google Analytics stream. Not a secret: it is in every page that loads it. */
const GA_ID = "G-J5K776P98C";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

// One variable font for every weight. Google splits Korean into 100+ files, and listing
// them again for each weight made a stylesheet that held up the first paint.
const notoKr = Noto_Sans_KR({
  variable: "--font-noto-kr",
  display: "swap",
  preload: false,
});

// Hand-cut poster lettering for headlines.
const londrina = Londrina_Solid({
  variable: "--font-londrina",
  weight: "900",
  subsets: ["latin"],
  display: "swap",
});

// Its Korean partner: same weight and wobble. Decorative use only.
const krDisplay = Bagel_Fat_One({
  variable: "--font-kr-display",
  weight: "400",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: learn a language with words that stick`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  appleWebApp: { title: SITE_NAME },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#fbf1d0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${jakarta.variable} ${notoKr.variable} ${londrina.variable} ${krDisplay.variable} h-full`}>
      <body className="min-h-full">
        <MotionProvider>
          <ProgressProvider>{children}</ProgressProvider>
        </MotionProvider>
        <Suspense fallback={null}>
          <VisitCounter />
          {process.env.NODE_ENV === "production" && <Analytics gaId={GA_ID} />}
        </Suspense>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
