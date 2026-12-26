import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/jersey-10/latin-ext-400.css";
import "./styles.css";

import { render } from "preact";

import { App } from "./app.tsx";

const root = document.getElementById("app");
if (root === null) {
  throw new Error("The page has no #app element.");
}
render(<App />, root);
