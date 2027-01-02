import { zValidator } from "@hono/zod-validator";
import { type PlayersAnswer, quickPlayRequest, type RoomTicket, roomRequest } from "@rookmarch/shared/lobby";
import { parseRoomCode } from "@rookmarch/shared/room-code";
import { Hono } from "hono";
import { z } from "zod";

import { lobbyStub, roomStub } from "./cloudflare/stubs.ts";

const WEBSOCKET_UPGRADE = "websocket";

const roomPath = z.object({
  code: z.string().transform((typed, context) => {
    const code = parseRoomCode(typed);
    if (code === null) {
      context.addIssue({ code: "custom", message: "Not a room code." });
      return z.NEVER;
    }
    return code;
  }),
});

export const app = new Hono<{ Bindings: Env }>()
  .basePath("/api")
  .post("/quick-play", zValidator("json", quickPlayRequest), async (context) => {
    const code = await lobbyStub(context.env).quickPlay(context.req.valid("json").mode);
    return context.json({ code } satisfies RoomTicket);
  })
  .post("/rooms", zValidator("json", roomRequest), async (context) => {
    const code = await lobbyStub(context.env).openRoom(context.req.valid("json").mode);
    return context.json({ code } satisfies RoomTicket);
  })
  .get("/players", async (context) => {
    return context.json({ players: await lobbyStub(context.env).players() } satisfies PlayersAnswer);
  })
  .get("/rooms/:code", zValidator("param", roomPath), async (context) => {
    const availability = await roomStub(context.env, context.req.valid("param").code).availability();
    return context.json({ availability });
  })
  .get("/rooms/:code/statistics", zValidator("param", roomPath), async (context) => {
    return context.json(await roomStub(context.env, context.req.valid("param").code).statistics());
  })
  .get("/rooms/:code/socket", zValidator("param", roomPath), (context) => {
    if (context.req.header("Upgrade")?.toLowerCase() !== WEBSOCKET_UPGRADE) {
      return context.body(null, 426);
    }
    return roomStub(context.env, context.req.valid("param").code).fetch(context.req.raw);
  });
