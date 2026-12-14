// The real wire helpers (codes, storage, identity) over the in-memory room.
export * from "../net.js";
import { bus } from "./bus.mjs";
export async function openRoom(code, handlers) {
  return bus.join(code, handlers);
}
