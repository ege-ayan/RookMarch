/** Why the server ended a connection. 4000 to 4999 is the range WebSocket leaves to applications. */
export const CloseCode = {
  outdatedClient: 4000,
  roomFull: 4001,
  malformedPacket: 4002,
} as const;
export type CloseCode = (typeof CloseCode)[keyof typeof CloseCode];
