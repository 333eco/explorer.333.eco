/**
 * The B-Agreement chunk's "./index.mjs" (2026-12-04, roadmap A616 M4b): the verifier's own functions, handed over by app.js when it loads the
 * chunk, so the verifier isn't downloaded twice (the same seam as ./proofs-bound for the Legal tab). scripts/build.mjs maps the "./index.mjs"
 * that @333eco/origin-verify/agreement imports to this file; node (scripts/check-agreement-tab.mjs) reads the real package. The names here are
 * the ones agreement.mjs imports from index.mjs (anything it uses and this doesn't bind is undefined, and the drive fails).
 */
export let canonical: (v: unknown) => string, checkReveal: (...a: any[]) => Promise<any>, checkWitnessSignature: (...a: any[]) => Promise<boolean>, readEntries: (...a: any[]) => Promise<Uint8Array[]>;
export interface Verifier { canonical: typeof canonical; checkReveal: typeof checkReveal; checkWitnessSignature: typeof checkWitnessSignature; readEntries: typeof readEntries }
export function bindVerifier(v: Verifier) { ({ canonical, checkReveal, checkWitnessSignature, readEntries } = v); }
