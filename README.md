# Block City Online + experimental GTA Connected bridge

This is an original browser-rendered 3D guest client. It contains no GTA IV map, models, textures, sounds, animations, or other Rockstar assets. The website is join-only: its room exists only while the GTA Connected bridge is actively synchronizing it.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm start` in this folder.
3. Open `http://127.0.0.1:4174`.
4. Start the GTA Connected bridge, then join its configured room code (`RACE44` by default).

For internet play, deploy this folder to a Node.js host that supports HTTPS and long-running processes. Static-only GitHub Pages cannot run the room server.

## Browser controls

- WASD: move
- Shift: run
- Mouse: camera
- Click the game: capture the mouse
- Escape: release the mouse

## Experimental GTA Connected bridge

To start the browser room from GTA Connected:

1. Copy `gtac-resource/browser_city_bridge` into the GTA Connected server's `resources` folder.
2. Edit `bridge-config.js` with the deployed HTTPS URL. Change the room code and 24-character bridge key if desired.
3. Add `<resource src="browser_city_bridge" />` to GTA Connected's `server.xml` and restart it.
4. Share the website URL and room code with guests. There is no Create/Host button on the website.

The experimental bridge mirrors native-player positions into the browser and creates simple pedestrian stand-ins for browser players in GTA IV. Movement is synchronized, but vehicles, weapons, damage, missions, and exact collision matching are not implemented. The stand-ins depend on GTA Connected accepting the `M_Y_BUSINESS_01` model on the installed GTA IV version, so this direction still needs an in-game test.

Keep the bridge key secret. Anyone with it can write native-player state into that room.
