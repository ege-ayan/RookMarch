/** Why the server ended a connection. 4000 to 4999 is the range WebSocket leaves to applications. */
export const CloseCode = {
  outdatedClient: 4000,
  roomFull: 4001,
  malformedPacket: 4002,
  /** The name is not one that everybody should have to read. */
  nameRefused: 4003,
  /** The host of the room wants to play without them. */
  sentAway: 4004,
  /** Nothing was heard of them for so long that their computer must be asleep or gone. */
  silent: 4005,
  /** The people of a room without a host want to play without them. */
  votedOut: 4006,
} as const;
export type CloseCode = (typeof CloseCode)[keyof typeof CloseCode];
