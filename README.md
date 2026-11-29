# Block City Online + experimental GTA Connected bridge

This is an original browser-rendered low-poly multiplayer prototype. It contains no GTA IV map, models, textures, sounds, animations, or other Rockstar assets.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm start` in this folder.
3. Open `http://127.0.0.1:4174`.
4. Create a room and open a second browser tab to test joining.

For internet play, deploy this folder to a Node.js host that supports HTTPS and long-running processes. Static-only GitHub Pages cannot run the room server.

## Browser controls

- WASD: move
- Shift: run
- Mouse: camera
- Click the game: capture the mouse
- Escape: release the mouse

## Experimental GTA Connected bridge

The browser room works independently. To mirror native GTA Connected players into the browser:

1. Copy `gtac-resource/browser_city_bridge` into the GTA Connected server's `resources` folder.
2. Create a browser room.
3. Edit `bridge-config.js` with the deployed HTTPS URL, room code, and bridge key shown to the room creator.
4. Add `<resource src="browser_city_bridge" />` to GTA Connected's `server.xml` and restart it.

The experimental bridge mirrors native-player positions into the browser and creates simple pedestrian stand-ins for browser players in GTA IV. Movement is synchronized, but vehicles, weapons, damage, missions, and exact collision matching are not implemented. The stand-ins depend on GTA Connected accepting the `M_Y_BUSINESS_01` model on the installed GTA IV version, so this direction still needs an in-game test.

Keep the bridge key secret. Anyone with it can write native-player state into that room.
