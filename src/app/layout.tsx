import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import { Theme } from "@radix-ui/themes";
import "@radix-ui/themes/styles.css";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  variable: "--font-noto-sans-thai",
});

export const metadata: Metadata = {
  title: { default: "TWS Laboratory", template: "%s | TWS Laboratory" },
  description: "ระบบลงทะเบียนและนับยอดตรวจสุขภาพ",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "TWS Lab", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  // lets the header and tab bar reach the screen edges on notched phones
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={notoSansThai.variable}>
      <body>
        <Theme accentColor="blue" grayColor="slate" radius="medium" appearance="light" hasBackground={false}>
          {children}
        </Theme>
      </body>
    </html>
  );
}
