/** Shared motion vocabulary: one ease, a few durations, so every reveal feels related. */
export const ease = [0.22, 1, 0.36, 1] as const; // expo-ish ease-out, no overshoot
export const easeSoft = [0.25, 1, 0.5, 1] as const; // gentler ease-out (quart) for page fades
export const easeInOut = [0.76, 0, 0.24, 1] as const; // for panels that cover then uncover (loader)

export const dur = { fast: 0.45, base: 0.9, slow: 1.3 } as const;

/** Viewport options for "reveal once when it comes into view". */
export const inView = { once: true, margin: "0px 0px -12% 0px" } as const;
