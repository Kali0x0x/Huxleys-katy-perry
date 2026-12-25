import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["favicon.svg", "apple-touch-icon.png", "fonts/*.ttf", "fonts/fonts.css"],
      manifest: {
        name: "Huxley's Katy Perry World",
        short_name: "Huxley's World",
        description: "A kid-friendly Katy Perry world made for Huxley, with songs, games, and offline play.",
        display: "standalone",
        start_url: "./",
        scope: "./",
        theme_color: "#ff4fa3",
        background_color: "#fff4fb",
        lang: "en",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,webmanifest,ttf,mp3,json}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: []
      },
      devOptions: {
        enabled: false
      }
    })
  ]
});
