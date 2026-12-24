import crypto from "crypto";

// No 0/O or 1/I/L, because people read these out and type them in
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** A random code such as "7KXM-2QPA-R9DW". */
export const shortCode = (groups) =>
  Array.from({ length: groups }, () =>
    Array.from({ length: 4 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("")
  ).join("-");

/** Accepts a code the way people type it: small letters, spaces, missing dashes. */
export const readCode = (value) =>
  (String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 40).match(/.{1,4}/g) || []).join("-");
