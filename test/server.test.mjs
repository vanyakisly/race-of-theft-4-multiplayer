import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../server.mjs";

test("creates, joins, and synchronizes a room", async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const created = await fetch(`${base}/api/rooms`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Host" }) }).then((r) => r.json());
    assert.match(created.code, /^[A-Z2-9]{6}$/);
    const joined = await fetch(`${base}/api/rooms/${created.code}/join`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Friend" }) }).then((r) => r.json());
    const state = await fetch(`${base}/api/rooms/${created.code}/state`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${joined.playerToken}` }, body: JSON.stringify({ x: 4, z: 7, heading: 1 }) }).then((r) => r.json());
    assert.equal(state.players.length, 2);
    assert.equal(state.players.find((p) => p.id === joined.playerId).x, 4);
    const bridge = await fetch(`${base}/api/bridge/${created.code}/${created.bridgeKey}/sync`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nativePlayers: [{ name: "Native host", x: 3, z: 2 }] }) }).then((r) => r.json());
    assert.equal(bridge.webPlayers.length, 2);
    const afterBridge = await fetch(`${base}/api/rooms/${created.code}/state`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${joined.playerToken}` }, body: JSON.stringify({ x: 4, z: 7, heading: 1 }) }).then((r) => r.json());
    assert.equal(afterBridge.nativePlayers[0].name, "Native host");
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
