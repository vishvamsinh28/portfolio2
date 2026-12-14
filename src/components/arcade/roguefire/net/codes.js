/**
 * Room codes and invite links. Six characters from an alphabet without
 * look-alikes; a link is /join/<code>, which the site redirects into the
 * game with the room pre-filled.
 */

export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;

export function genCode() {
  const out = [];
  const bytes = new Uint8Array(CODE_LENGTH);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < CODE_LENGTH; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  for (let i = 0; i < CODE_LENGTH; i += 1) out.push(CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]);
  return out.join("");
}

export function normalizeCode(raw) {
  const code = String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (code.length !== CODE_LENGTH) return "";
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return "";
  return code;
}

export const shareLink = (code) => `${typeof window !== "undefined" ? window.location.origin : ""}/join/${code}`;

/** A stable per-tab identity (survives reloads, not shared between tabs). */
export function clientId() {
  try {
    let id = sessionStorage.getItem("roguefire-client");
    if (!id) {
      id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `c-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem("roguefire-client", id);
    }
    return id;
  } catch {
    return `c-${Math.random().toString(36).slice(2)}`;
  }
}
