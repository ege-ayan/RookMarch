import { BUILT_FILES, builtFile } from "@rookmarch/tools/hosting/built-file";

import { app } from "./app.ts";

export { LobbyObject } from "./cloudflare/lobby-object.ts";
export { RoomObject } from "./cloudflare/room-object.ts";

export default {
  fetch(request, env, context) {
    const isFile = new URL(request.url).pathname.startsWith(BUILT_FILES);
    return isFile ? builtFile(request, env.ASSETS) : app.fetch(request, env, context);
  },
} satisfies ExportedHandler<Env>;
