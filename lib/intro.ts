/**
 * Intro-loader constants. Kept out of the "use client" Loader module on purpose: the server
 * layout inlines INTRO_KEY into a script, and a constant imported from a client module
 * arrives on the server as a client reference, not as the string.
 */
export const INTRO_KEY = "belly-intro-seen";
export const INTRO_EVENT = "belly:intro-done";
