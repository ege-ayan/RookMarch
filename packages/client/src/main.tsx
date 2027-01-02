import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/jersey-10/latin-ext-400.css";
import "./styles.css";
import "./picker/picker.css";
import "./icons/icons.css";
import "./map/map.css";
import "./honours/tags.css";
import "./hud/instruments.css";
import "./hud/kill-feed.css";
import "./hud/strike-report.css";
import "./hud/deployment-screen.css";
import "./hud/spawn-points.css";
import "./loadouts/tiles.css";
import "./loadouts/armament.css";
import "./hud/capture-badge.css";
import "./hud/football.css";
import "./hud/zones.css";
import "./play/marks.css";
import "./loading/loading-screen.css";
import "./desktop/desktop-only.css";
import "./menu/menu.css";
import "./loadouts/loadout-stage.css";
import "./room/room.css";
import "./pause/pause.css";
import "./armoury/armoury.css";

import { render } from "preact";

import { App } from "./app.tsx";
import { DesktopOnly } from "./desktop/desktop-only.tsx";

const root = document.getElementById("app");
if (root === null) {
  throw new Error("The page has no #app element.");
}
render(
  <DesktopOnly>
    <App />
  </DesktopOnly>,
  root,
);
