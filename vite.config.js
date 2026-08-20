import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [
      react(),
      {
        name: "gemini-chat-proxy",
        configureServer(server) {
          server.middlewares.use("/api/chat", async (req, res) => {
            if (req.method !== "POST") {
              res.statusCode = 405;
              return res.end("Method not allowed");
            }

            let body = "";
            req.on("data", chunk => (body += chunk));
            req.on("end", async () => {
              try {
                const { systemInstruction, contents } = JSON.parse(body);
                const apiKey = env.GEMINI_API_KEY;

                const geminiRes = await fetch(
                  `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${apiKey}`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ systemInstruction, contents }),
                  }
                );
                const data = await geminiRes.json();
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify(data));
              } catch (err) {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: "Proxy failed" }));
              }
            });
          });
        },
      },
    ],
  };
});