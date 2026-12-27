import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/jersey-10/latin-ext-400.css";
import "./styles.css";
import "./menu/menu.css";
import "./play/class-stage.css";
import "./room/room.css";
import "./armoury/armoury.css";

import { render } from "preact";

import { App } from "./app.tsx";

const root = document.getElementById("app");
if (root === null) {
  throw new Error("The page has no #app element.");
}
render(<App />, root);
