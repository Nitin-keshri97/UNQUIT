import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import handler from "./api/coach";
function coachServer(): Plugin {
  function install(
    server: import("vite").ViteDevServer | import("vite").PreviewServer,
  ) {
    const env = loadEnv(server.config.mode, process.cwd(), "GROQ_");
    for (const key of ["GROQ_API_KEY", "GROQ_MODEL"])
      if (env[key]) process.env[key] = env[key];
    server.middlewares.use("/api/coach", async (req, res) => {
      try {
        if (
          req.headers.origin &&
          new URL(req.headers.origin, "http://localhost").host !==
            req.headers.host
        ) {
          res.writeHead(403).end();
          return;
        }
        let raw = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          raw += chunk;
          if (Buffer.byteLength(raw) > 2048) {
            res.writeHead(413).end();
            return;
          }
        }
        await handler(
          Object.assign(req, { body: JSON.parse(raw || "null") }),
          res,
        );
      } catch {
        res.writeHead(400).end();
      }
    });
  }
  return {
    name: "local-coach",
    configureServer: install,
    configurePreviewServer: install,
  };
}
export default defineConfig({
  plugins: [
    coachServer(),
    react(),
    tailwind(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{html,js,css,woff2,webp,png,svg}"],
        navigateFallbackDenylist: [/^\/api/],
      },
      manifest: {
        name: "UNQUIT",
        short_name: "UNQUIT",
        display: "standalone",
        theme_color: "#050706",
        background_color: "#050706",
        icons: [192, 512].map((n) => ({
          src: "/icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});
