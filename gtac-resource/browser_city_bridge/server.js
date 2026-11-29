// Experimental adapter. It mirrors native players to the browser and browser players
// back into GTA IV as lightweight pedestrian stand-ins.
var nativeOrigin = null;
function stringFromBuffer(buffer) { return String.fromCharCode.apply(null, new Uint8Array(buffer)); }
function collectNativePlayers() {
    var result = [];
    var clients = getClients();
    for (var i = 0; i < clients.length; i++) {
        var client = clients[i];
        if (!client.player) continue;
        var p = client.player.position;
        if (nativeOrigin === null) nativeOrigin = new Vec3(p.x, p.y, p.z);
        result.push({ name: client.name, x: (p.x - nativeOrigin.x) * BROWSER_SCALE, z: (p.y - nativeOrigin.y) * BROWSER_SCALE, heading: client.player.heading, action: "native" });
    }
    return result;
}
function syncBrowserBridge() {
    if (BROWSER_BRIDGE_URL.indexOf("YOUR-WEBSITE") >= 0) return;
    var url = BROWSER_BRIDGE_URL.replace(/\/$/, "") + "/api/bridge/" + BROWSER_ROOM_CODE + "/" + BROWSER_BRIDGE_KEY + "/sync";
    var response = "";
    httpGet(url, JSON.stringify({ nativePlayers: collectNativePlayers() }), function(chunk) {
        response += typeof chunk === "string" ? chunk : stringFromBuffer(chunk);
        return chunk.byteLength || chunk.length;
    }, function(curlError, status) {
        if (curlError !== 0 || status !== 200) return;
        try {
            var parsed = JSON.parse(response);
            if (nativeOrigin !== null && parsed.webPlayers) {
                triggerNetworkEvent("browserCity:update", null, JSON.stringify(parsed.webPlayers), nativeOrigin.x, nativeOrigin.y, nativeOrigin.z, BROWSER_SCALE);
            }
        } catch (error) {
            // Ignore a partial or malformed gateway response and retry on the next poll.
        }
    });
}
setInterval(syncBrowserBridge, 250);
