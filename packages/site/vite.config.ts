import { defineConfig } from "vite";

import { settings } from "./settings.ts";

export default defineConfig(settings({}));
