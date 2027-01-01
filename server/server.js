// Optional Zero-Dependency Gemini API Proxy for CampusAI
// Keeps GEMINI_API_KEY strictly server-side (never exposed in browser code).
//
// Usage:
//   1. Copy ../.env.example to ../.env and set GEMINI_API_KEY
//   2. Run: node server/server.js
//   3. Point CampusAI frontend's optional backend proxy URL to http://localhost:3001/api/chat

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnvFile(path.join(__dirname, "..", ".env"));

const PORT = Number(process.env.PORT) || 3001;
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const DEFAULT_MODEL = (process.env.GEMINI_MODEL || "gemini-2.0-flash").trim();
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || "*").trim();
const ALLOWED_MODELS = new Set([
  "gemini-2.0-flash",
  "gemini-2.5-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro"
]);

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf("=");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    return sendJson(res, 204, {});
  }

  if (req.method === "GET" && req.url === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      configured: Boolean(GEMINI_API_KEY && GEMINI_API_KEY !== "your_gemini_api_key_here"),
      model: DEFAULT_MODEL
    });
  }

  if (req.method === "POST" && req.url === "/api/chat") {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === "your_gemini_api_key_here") {
      return sendJson(res, 503, {
        error: "Server GEMINI_API_KEY is not configured. Copy .env.example to .env and set your key."
      });
    }

    try {
      const body = await readJsonBody(req);
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const context = typeof body.context === "string" ? body.context.trim() : "";
      const requestedModel = typeof body.model === "string" ? body.model.trim() : DEFAULT_MODEL;
      const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : DEFAULT_MODEL;

      if (!prompt || prompt.length > 6000) {
        return sendJson(res, 400, { error: "Prompt must be a non-empty string under 6000 characters." });
      }

      const fullText = context ? `${context}\n\nSTUDENT REQUEST: ${prompt}` : prompt;
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

      const upstream = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: fullText }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 700 }
        })
      });

      const data = await upstream.json();
      if (!upstream.ok || data.error) {
        const message = data.error?.message || `Upstream error (${upstream.status})`;
        return sendJson(res, upstream.status || 502, { error: message });
      }

      const reply = (data.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || "")
        .join("\n");

      return sendJson(res, 200, { reply, model });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "Bad request" });
    }
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, () => {
  console.log(`CampusAI Gemini proxy listening on http://localhost:${PORT}`);
});
