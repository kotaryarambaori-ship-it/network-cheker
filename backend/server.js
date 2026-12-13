import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 10000;
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json({ limit: "100kb" }));
app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.get("/api/health", (_req, res) => res.json({ ok: true, service: "Network Checker API", database: "not_required" }));
app.get("/api/ping", (_req, res) => res.json({ ok: true, time: Date.now() }));
app.get("/api/speed/download", (req, res) => {
  const bytes = Math.min(Math.max(Number(req.query.bytes) || 1048576, 1024), 5 * 1024 * 1024);
  res.set({ "Content-Type": "application/octet-stream", "Content-Length": String(bytes), "Cache-Control": "no-store" });
  const chunk = Buffer.alloc(64 * 1024, 0); let left = bytes;
  function send() { while (left > 0) { const part = chunk.subarray(0, Math.min(left, chunk.length)); left -= part.length; if (!res.write(part)) { res.once("drain", send); return; } } res.end(); }
  send();
});
app.post("/api/speed/upload", express.raw({ type: "application/octet-stream", limit: "5mb" }), (req, res) => res.json({ ok: true, receivedBytes: req.body?.length || 0 }));
app.post("/api/tests", (req, res) => {
  const { ping, download, upload } = req.body || {};
  if (![ping, download, upload].every(v => Number.isFinite(Number(v)))) return res.status(400).json({ ok: false, error: "Invalid test metrics" });
  res.status(202).json({ ok: true, saved: false, message: "Database is not used; history stays on this device only." });
});
app.get("/api/tests", (_req, res) => res.json({ ok: true, tests: [], database: "not_required" }));
app.listen(PORT, () => console.log("Network Checker API listening on " + PORT));
