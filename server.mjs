import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, "public");
const rooms = new Map();
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 4174);
const MAX_BODY = 16 * 1024;
const ROOM_AGE = 4 * 60 * 60 * 1000;
const CODE = /^[A-Z2-9]{6}$/;
const NAME = /^[A-Za-z0-9 _-]{2,18}$/;
const commonHeaders = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY"
};

function token(size = 24) { return randomBytes(size).toString("base64url"); }
function roomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
}
function equal(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function json(res, status, value) {
  res.writeHead(status, { ...commonHeaders, "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value));
}
async function body(req) {
  const parts = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Error("large");
    parts.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(parts).toString("utf8") || "{}"); }
  catch { throw new Error("json"); }
}
function clean() {
  const now = Date.now();
  for (const [code, room] of rooms) if (now - room.updatedAt > ROOM_AGE) rooms.delete(code);
}
function safeState(input) {
  const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Math.max(-180, Math.min(180, Number(value))) : fallback;
  return { x: number(input?.x), z: number(input?.z), heading: number(input?.heading), action: String(input?.action || "idle").slice(0, 12) };
}
function publicState(room) {
  const now = Date.now();
  const players = [...room.players.values()].filter((p) => now - p.seen < 15000).map(({ id, name, color, state }) => ({ id, name, color, ...state }));
  return { code: room.code, players, nativePlayers: room.nativePlayers, updatedAt: room.updatedAt };
}
async function staticFile(pathname, res) {
  const table = {
    "/": ["index.html", "text/html; charset=utf-8"],
    "/game.js": ["game.js", "text/javascript; charset=utf-8"],
    "/styles.css": ["styles.css", "text/css; charset=utf-8"]
  };
  const item = table[pathname];
  if (!item) return false;
  const data = await readFile(path.join(PUBLIC, item[0]));
  res.writeHead(200, { ...commonHeaders, "Content-Type": item[1], "Cache-Control": "no-cache" });
  res.end(data); return true;
}

export function createServer() {
  return http.createServer(async (req, res) => {
    clean();
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    try {
      if (req.method === "GET" && await staticFile(url.pathname, res)) return;
      if (url.pathname === "/api/health") return json(res, 200, { ok: true });

      if (url.pathname === "/api/rooms" && req.method === "POST") {
        const data = await body(req);
        const name = String(data.name || "Host").trim();
        if (!NAME.test(name)) return json(res, 400, { error: "Use 2–18 letters, numbers, spaces, _ or -." });
        let code; do code = roomCode(); while (rooms.has(code));
        const playerToken = token(), bridgeKey = token(18), id = token(8);
        const player = { id, token: playerToken, name, color: "#ffd166", state: { x: 0, z: 0, heading: 0, action: "idle" }, seen: Date.now() };
        rooms.set(code, { code, bridgeKey, players: new Map([[id, player]]), nativePlayers: [], updatedAt: Date.now() });
        return json(res, 201, { code, playerId: id, playerToken, bridgeKey });
      }

      const join = url.pathname.match(/^\/api\/rooms\/([A-Z2-9]{6})\/join$/);
      if (join && req.method === "POST") {
        const room = rooms.get(join[1]);
        if (!room) return json(res, 404, { error: "Room not found." });
        const data = await body(req), name = String(data.name || "").trim();
        if (!NAME.test(name)) return json(res, 400, { error: "Use 2–18 letters, numbers, spaces, _ or -." });
        if (room.players.size >= 8) return json(res, 409, { error: "Room is full." });
        const id = token(8), playerToken = token();
        const colors = ["#49dcb1", "#ff6b6b", "#70a1ff", "#c56cf0", "#feca57"];
        room.players.set(id, { id, token: playerToken, name, color: colors[room.players.size % colors.length], state: { x: 2 * room.players.size, z: 0, heading: 0, action: "idle" }, seen: Date.now() });
        room.updatedAt = Date.now();
        return json(res, 201, { code: room.code, playerId: id, playerToken });
      }

      const state = url.pathname.match(/^\/api\/rooms\/([A-Z2-9]{6})\/state$/);
      if (state && req.method === "POST") {
        const room = rooms.get(state[1]);
        if (!room) return json(res, 404, { error: "Room not found." });
        const supplied = (req.headers.authorization || "").replace(/^Bearer /, "");
        const player = [...room.players.values()].find((p) => equal(p.token, supplied));
        if (!player) return json(res, 403, { error: "Invalid player token." });
        player.state = safeState(await body(req)); player.seen = Date.now(); room.updatedAt = Date.now();
        return json(res, 200, publicState(room));
      }

      const bridge = url.pathname.match(/^\/api\/bridge\/([A-Z2-9]{6})\/([A-Za-z0-9_-]{24})\/sync$/);
      if (bridge && req.method === "POST") {
        const room = rooms.get(bridge[1]);
        if (!room || !equal(room.bridgeKey, bridge[2])) return json(res, 403, { error: "Bridge rejected." });
        const data = await body(req);
        room.nativePlayers = Array.isArray(data.nativePlayers) ? data.nativePlayers.slice(0, 8).map((p, index) => ({ id: `native-${index}`, name: String(p.name || "Native player").slice(0, 18), ...safeState(p) })) : [];
        room.updatedAt = Date.now();
        return json(res, 200, { webPlayers: publicState(room).players });
      }

      return json(res, 404, { error: "Not found." });
    } catch (error) {
      if (error.message === "large") return json(res, 413, { error: "Request too large." });
      if (error.message === "json") return json(res, 400, { error: "Invalid JSON." });
      console.error(error); return json(res, 500, { error: "Server error." });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer().listen(PORT, HOST, () => console.log(`Browser City: http://${HOST}:${PORT}`));
}
