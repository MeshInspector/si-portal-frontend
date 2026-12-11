import { tanstackRouter } from "@tanstack/router-plugin/vite"
import viteBasicSslPlugin from "@vitejs/plugin-basic-ssl"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      routesDirectory: "./src/routes",
      generatedRouteTree: "./src/routeTree.gen.ts",
    }),
    react(),
    viteBasicSslPlugin(),
  ],
  build: {
    assetsDir: "static", // Change assets directory from the default 'assets' to 'static' to avoid conflict with Login SPA
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (!id.includes("node_modules")) return undefined
          if (
            id.includes("antd") ||
            id.includes("@ant-design") ||
            id.includes("node_modules/rc-") ||
            id.includes("@rc-component")
          )
            return "vendor-antd"
          if (id.includes("aws-amplify") || id.includes("@aws-amplify") || id.includes("@aws-crypto"))
            return "vendor-aws"
          if (id.includes("@tanstack")) return "vendor-tanstack"
          if (id.includes("/react-dom/") || id.includes("/react/") || id.includes("scheduler")) return "vendor-react"
          return "vendor-other"
        },
      },
    },
  },
  server: {
    host: "local.portal.io",
    allowedHosts: ["local.portal.io"],
    port: 3000,
    // The embedded viewers are multithreaded WASM and start only on a cross-origin isolated page
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "credentialless",
    },
    proxy: {
      "/v1": {
        target: "http://localhost:8080",
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
