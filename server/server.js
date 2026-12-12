/* ==========================================================================
   AÇAÍ VIBES — servidor de referência (zero dependências, Node 18+)

   Faz duas coisas:
   1. Serve o site estático com cabeçalhos de segurança (só index.html, css/, js/, assets/).
   2. POST /api/order: recebe IDs + quantidades + dados do cliente, IGNORA qualquer
      preço/nome enviado pelo navegador, recalcula tudo a partir do catálogo oficial
      (js/data.js carregado num sandbox `vm`), valida/sanitiza e devolve a mensagem
      canônica do WhatsApp e o total oficial.

   Variáveis de ambiente (veja .env.example):
     PORT, NODE_ENV=production, ALLOWED_ORIGINS, TRUST_PROXY=1, RATE_MAX, WHATSAPP_NUMBER
   ========================================================================== */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 5173;
const PROD = process.env.NODE_ENV === "production";
const TRUST_PROXY = process.env.TRUST_PROXY === "1";
const ALLOWED = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
const RATE_MAX = Number(process.env.RATE_MAX) || 10;      // pedidos por janela, por IP
const RATE_WINDOW = 60 * 1000;
const MAX_BODY = 16 * 1024;                                  // 16 KB

/* ------------------- catálogo oficial (fonte de verdade) ------------------ */
const sandbox = {};
sandbox.window = sandbox; // no navegador `window` é o objeto global; aqui também
const ctx = vm.createContext(sandbox);
for (const f of ["config.js", "data.js", "pricing.js"]) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js", f), "utf8"), ctx, { filename: f, timeout: 1000 });
}
const pricing = sandbox.AV.pricing;
const WA = String(process.env.WHATSAPP_NUMBER || vm.runInContext("typeof WHATSAPP_NUMBER === 'string' ? WHATSAPP_NUMBER : ''", ctx)).replace(/\D/g, "");

/* ------------------------------ cabeçalhos ------------------------------- */
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "style-src-attr 'unsafe-inline'",
  "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "object-src 'none'",
  "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

function secure(res) {
  res.setHeader("Content-Security-Policy", CSP);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (PROD) res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload"); // só atrás de HTTPS
}

/* ------------------------------ rate limit ------------------------------- */
const hits = new Map();
setInterval(() => { const n = Date.now(); for (const [k, v] of hits) if (v.reset < n) hits.delete(k); }, RATE_WINDOW).unref();
function limited(ip) {
  const now = Date.now();
  let h = hits.get(ip);
  if (!h || h.reset < now) { h = { n: 0, reset: now + RATE_WINDOW }; hits.set(ip, h); }
  h.n++;
  return h.n > RATE_MAX ? Math.ceil((h.reset - now) / 1000) : 0;
}
const clientIp = (req) => (TRUST_PROXY && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress || "?";

/* --------------------------------- util ---------------------------------- */
function json(res, status, obj, extra) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Length": Buffer.byteLength(body) }, extra));
  res.end(body);
}

/** CORS restritivo: só origens listadas em ALLOWED_ORIGINS (ou a própria origem). Nunca "*". */
function cors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const same = origin === `http://${req.headers.host}` || origin === `https://${req.headers.host}`;
  if (same) return true;
  if (!ALLOWED.includes(origin)) return false;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "600");
  return true;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error("big"), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/* -------------------------------- API ----------------------------------- */
async function order(req, res) {
  if (!cors(req, res)) return json(res, 403, { ok: false, message: "Origem não permitida." });
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.method !== "POST") return json(res, 405, { ok: false, message: "Método não permitido." }, { Allow: "POST, OPTIONS" });

  const wait = limited(clientIp(req));
  if (wait) return json(res, 429, { ok: false, message: "Muitas tentativas. Aguarde um instante." }, { "Retry-After": String(wait) });

  if (!/^application\/json\b/i.test(req.headers["content-type"] || "")) return json(res, 415, { ok: false, message: "Envie JSON." });

  let data;
  try { data = JSON.parse(await readBody(req)); }
  catch (e) { return json(res, e.status === 413 ? 413 : 400, { ok: false, message: e.status === 413 ? "Corpo grande demais." : "JSON inválido." }); }

  // Só IDs, quantidades e dados do cliente são aproveitados; preços enviados são ignorados.
  const v = pricing.validateOrder(data);
  if (!v.ok) return json(res, 400, { ok: false, message: "Pedido inválido.", errors: Object.assign({}, v.errors) });

  const message = pricing.buildMessage(v.order, v.lines, v.totals);
  json(res, 200, {
    ok: true, subtotal: v.totals.subtotal, fee: v.totals.fee, total: v.totals.total, message,
    whatsappUrl: /^\d{10,15}$/.test(WA) ? "https://wa.me/" + WA + "?text=" + encodeURIComponent(message) : null,
  });
}

/* ------------------------------- estáticos ------------------------------- */
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".json": "application/json" };
const ALLOW_TOP = new Set(["css", "js", "assets"]);

function serve(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { Allow: "GET, HEAD" }); return res.end(); }
  let p;
  try { p = decodeURIComponent(req.url.split("?")[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (p === "/") p = "/index.html";
  const rel = p.replace(/^\/+/, "");
  const top = rel.split("/")[0];
  if (rel.includes("\0") || rel.split("/").some((s) => s.startsWith(".")) || (rel !== "index.html" && !ALLOW_TOP.has(top))) { res.writeHead(404); return res.end("Não encontrado"); }
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("Não encontrado"); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": !PROD || ext === ".html" ? "no-cache" : "public, max-age=604800",
    });
    res.end(req.method === "HEAD" ? undefined : buf);
  });
}

http.createServer((req, res) => {
  secure(res);
  const url = req.url.split("?")[0];
  if (url === "/api/order") return order(req, res).catch(() => json(res, 500, { ok: false, message: "Erro interno." }));
  if (url.startsWith("/api/")) return json(res, 404, { ok: false, message: "Não encontrado." });
  serve(req, res);
}).listen(PORT, () => console.log(`Açaí Vibes em http://localhost:${PORT} (${PROD ? "produção" : "desenvolvimento"})`));
