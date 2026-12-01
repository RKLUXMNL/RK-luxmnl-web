import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "RK Luxmnl Diamond Jewelry",
    short_name: "RK Luxmnl",
    description:
      "Natural diamonds, gemstones and custom jewelry from RK Luxmnl.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fff9f2",
    theme_color: "#fff9f2",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
