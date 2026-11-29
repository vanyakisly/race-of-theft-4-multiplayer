var browserCityPeds = {};
var browserCityModel = natives.getHashKey("M_Y_BUSINESS_01");
var browserCityModelRequested = false;

function ensureBrowserCityModel() {
    if (!browserCityModelRequested) {
        natives.requestModel(browserCityModel);
        browserCityModelRequested = true;
    }
    return natives.hasModelLoaded(browserCityModel);
}

addNetworkHandler("browserCity:update", function(json, originX, originY, originZ, scale) {
    if (!ensureBrowserCityModel()) return;
    var list;
    try { list = JSON.parse(String(json)); } catch (error) { return; }
    if (!Array.isArray(list)) return;
    var safeScale = Math.abs(Number(scale)) < 0.001 ? 1.0 : Number(scale);

    for (var i = 0; i < list.length; i++) {
        var item = list[i];
        var id = String(item.id || "");
        if (!id) continue;
        var position = new Vec3(Number(originX) + Number(item.x) / safeScale, Number(originY) + Number(item.z) / safeScale, Number(originZ));
        var ped = browserCityPeds[id];
        if (!ped) {
            ped = gta.createPed(browserCityModel, position);
            if (!ped) continue;
            ped.name = "WEB " + String(item.name || "Player");
            ped.invincible = true;
            browserCityPeds[id] = ped;
        }
        ped.position = position;
        ped.heading = Number(item.heading) || 0.0;
    }
});
