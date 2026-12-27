import type { MetadataRoute } from "next";

/** Lets staff add the system to the home screen and open it without browser bars */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TWS Laboratory",
    short_name: "TWS Lab",
    description: "ระบบลงทะเบียนและนับยอดตรวจสุขภาพ",
    lang: "th",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f7fb",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
