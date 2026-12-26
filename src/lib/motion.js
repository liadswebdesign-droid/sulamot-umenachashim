export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Everything still moving jumps to its end: a tap never has to wait for a celebration.
export const hurry = (root = document) => { for (const a of root.getAnimations({ subtree: true })) if (a.effect?.getTiming().iterations !== Infinity) { try { a.finish(); } catch { /* endless */ } } };
