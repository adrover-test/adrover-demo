import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "adrover-favicon",
      transformIndexHtml: () => [
        {
          tag: "link",
          attrs: {
            rel: "icon",
            type: "image/png",
            href: "./assets/adrover-favicon.png",
          },
          injectTo: "head",
        },
      ],
    },
  ],
  base: "./",
  server: {
    watch: {
      ignored: ["**/.vs/**", "**/.git/**"],
    },
  },
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        [
          "index",
          "faq",
          "pricing",
          "register",
          "contact",
          "login",
          "dashboard",
          "profile",
          "create-ad",
          "advertisements",
          "view-ad",
          "payments",
          "admin-login",
          "admin",
          "driver-login",
          "driver",
        ].map((page) => [page, resolve(import.meta.dirname, `${page}.html`)]),
      ),
    },
  },
});
