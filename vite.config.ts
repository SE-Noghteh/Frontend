
import path from "path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  server: {
      host : '0.0.0.0' ,
      allowedHosts : ['zedlancer.fpna.ir'] ,
    proxy: {
      "/api": {
        target: "https://senoghteh.fpna.ir",
        changeOrigin: true,
        secure: true,

        // Parent API: /api/v1/... -> /v1/...
        // Employer API: /api/... -> /v1/...
        rewrite: (requestPath) => {
          if (
            requestPath.startsWith("/api/v1/") ||
            requestPath === "/api/v1"
          ) {
            return requestPath.replace(/^\/api/, "");
          }

          return requestPath.replace(/^\/api/, "/v1");
        },
      },

      // Job Seeker API: /v1/... -> /v1/...
      "/v1": {
        target: "https://senoghteh.fpna.ir",
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
