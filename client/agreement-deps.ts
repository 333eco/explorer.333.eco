// What the B-Agreement check reads, and how (roadmap A616 M4b). Three readers, each handing `checkAgreement` (@333eco/origin-verify/agreement)
// what it asks for, and each THROWING when it could not read, because the check reads a throw as "unavailable" and never as fine (guard 8):
//   · the public log (log.333.eco), to the size its checkpoint passed (app.ts readLog), never to a size taken on trust;
//   · the waiting list (sign.333.eco/log/waiting), strict: ./waiting's readWaiting answers [] when it can't read, which here would read as
//     "nothing is waiting"; its twin there stays as it is (it is origin.333.eco's twin too);
//   · the registry's answer for one name (333.eco/api/v1/names/<name>, Look up with HeartBank®).
// ⛔ Reaches only log.333.eco, sign.333.eco and 333.eco: the hosts this site's privacy text and CSP already name.

/** Sign's own compact-proof decoder, ported alone from sign.333.eco services/sign/public/bagreement.js (`expand`, `unpackProof`, and what they
 *  call), the file agreement.333.eco vendors byte for byte. scripts/check-agreement-tab.mjs runs both on the same links and demands the same
 *  string, when Sign's file is checked out beside this repo and always against recorded outputs. ⛔ Never edit this to differ: Sign's is the format. */
const HOSTS = ["sign.333.eco", "sandbox.333.eco"];
const RPHASH = ["137ebd80ce762a3b189233b5d5b0ff4de51ed16b6794abed237ad33413d5e6bf", "243ac10df587c9e0aaf4884c5374ad6f4d2c7a790184d8d6519ca2083fa54d7d"];
const COSE_HEAD = [0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21, 0x58, 0x20], COSE_MID = [0x22, 0x58, 0x20], COMPACT = 237;
const fail = (m: string): never => { throw new Error(m); };
const enc = new TextEncoder(), strict = new TextDecoder("utf-8", { fatal: true });
function b64u(bytes: Uint8Array): string {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64u(t: string): Uint8Array {
    if (typeof t !== "string" || !/^[A-Za-z0-9_-]*$/.test(t)) fail("not base64url");
    const b = atob(t.replace(/-/g, "+").replace(/_/g, "/")), out = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
    return out;
}
const unhex = (h: string) => { const o = new Uint8Array(h.length / 2); for (let n = 0; n < o.length; n++) o[n] = parseInt(h.substr(n * 2, 2), 16); return o; };
function cat(parts: ArrayLike<number>[]): Uint8Array { let len = 0; parts.forEach((p) => { len += p.length; }); const o = new Uint8Array(len); let at = 0; parts.forEach((p) => { o.set(p, at); at += p.length; }); return o; }
function derInt(b: Uint8Array): Uint8Array { let n = 0; while (n < b.length - 1 && b[n] === 0) n++; const v = b.subarray(n); return v[0] & 0x80 ? cat([[0], v]) : v; }
function der(r: Uint8Array, s: Uint8Array): Uint8Array { const R = derInt(r), S = derInt(s); return cat([[0x30, R.length + S.length + 4, 0x02, R.length], R, [0x02, S.length], S]); }
function expand(b: Uint8Array): string {
    if (b.length !== COMPACT || b[0] !== 0x01 || b[1] > 1) fail("not a compact proof");
    const host = HOSTS[b[1]];
    let index = 0;
    for (let n = 2; n < 8; n++) index = index * 256 + b[n];
    let at = 8;
    const take = (k: number) => { const v = b.subarray(at, at + k); at += k; return v; };
    const salt = take(32), nonce = take(32), fc = take(5), challenge = take(32), r = take(32), s = take(32), x = take(32), y = take(32);
    const cdj = '{"type":"webauthn.get","challenge":"' + b64u(challenge) + '","origin":"https://' + host + '","crossOrigin":false}';
    return JSON.stringify({ kind: "b-origin-proof", version: 1, index, opening: { salt: b64u(salt), nonce: b64u(nonce),
        authenticatorData: b64u(cat([unhex(RPHASH[b[1]]), fc])), clientDataJSON: b64u(enc.encode(cdj)), signature: b64u(der(r, s)),
        credentialPublicKey: b64u(cat([COSE_HEAD, x, COSE_MID, y])) } });
}
/** A proof from a link, as the JSON string Sign returned. Throws on anything that is neither the compact form nor plain JSON. */
export function unpackProof(t: string): string {
    const b = unb64u(t);
    if (b[0] === 0x01) return expand(b);
    if (b[0] !== 0x7b) fail("not a proof");
    const s = strict.decode(b), j = JSON.parse(s);
    if (!j || typeof j !== "object" || Array.isArray(j)) fail("not a proof");
    return s;
}

type Fetch = typeof fetch;
/** A saved `.bagreement` file (agreement.333.eco SPEC §24; founder 2026-12-04, §ruling-15), turned into the SAME fragment a link carries
 *  (`s=…&p1=…&p2=…`), so a file is checked exactly as a link is (a bad proof named per party, never the whole file). Ported from Sign's
 *  `readFile` (bagreement.js): its layout rules, line for line; the statement's own rules are the page's parser, as for a link.
 *  Returns null for anything that is not that layout. scripts/check-agreement-tab.mjs runs Sign's readFile beside it on the same files. */
export function fragmentOfFile(t: string): string | null {
    const HEAD = "b-agreement-file/v1";
    if (typeof t !== "string" || !t.startsWith(HEAD + "\n")) return null;
    let at = HEAD.length + 1, seen = 0;
    const proofs: Record<string, string> = {};
    for (;;) {
        const nl = t.indexOf("\n", at); if (nl < 0) return null;
        const line = t.slice(at, nl); at = nl + 1;
        if (line === "") break;
        const m = /^proof ([12]): ([A-Za-z0-9_-]+)$/.exec(line);
        if (!m || Number(m[1]) <= seen) return null;
        seen = Number(m[1]); proofs["p" + m[1]] = m[2];
    }
    const text = t.slice(at);
    if (!text) return null;
    const bytes = new TextEncoder().encode(text);
    if (bytes.length > 200_000) return null;
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const s = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `s=${s}${proofs.p1 ? `&p1=${proofs.p1}` : ""}${proofs.p2 ? `&p2=${proofs.p2}` : ""}`;
}

export const LOOKUP = "https://333.eco/api/v1/names/";
export const WAITING = "https://sign.333.eco/log/waiting";

/** The registry's answer for one name, as written in the statement (`@name` or `B:address`; a #tag's signer's `@name`).
 *  ⭐ A 404 is an ANSWER, not an outage: the registry shows nothing for that name, so it answers with no keys, and the check says the passkey
 *  isn't listed (the words never say a name doesn't exist). Any other failure, or no answer at all, THROWS, and the check says "unavailable".
 *  The `@` goes in percent-encoded, as Sign's own press page asks (333.eco answers both forms alike, measured 2026-12-04). */
export function lookupName(doFetch: Fetch = fetch) {
    return async (name: string): Promise<{ name: string; keys: unknown[] }> => {
        const r = await doFetch(LOOKUP + encodeURIComponent(name), { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" });
        if (r.status === 404) return { name, keys: [] };
        if (!r.ok) throw new Error(`lookup: ${r.status}`);
        const j = await r.json();
        if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("lookup: not an answer");
        return j as { name: string; keys: unknown[] };
    };
}

/** Records signed and waiting for the log's next checkpoint, read strictly: a list that can't be read, or holds a row that can't be, THROWS.
 *  (agreement.mjs verifies each record's witness signature itself, so nothing here is trusted.) */
export function readWaitingStrict(size: number, doFetch: Fetch = fetch) {
    return async (): Promise<unknown[]> => {
        const r = await doFetch(WAITING, { cache: "no-store" });
        if (!r.ok) throw new Error(`waiting: ${r.status}`);
        const list = ((await r.json()) as { entries?: unknown }).entries;
        if (!Array.isArray(list)) throw new Error("waiting: not a list");
        const out: unknown[] = [];
        for (const w of list as { index: number; entry: string }[]) {
            if (!(Number.isInteger(w.index) && w.index >= size)) continue; // already in the log, or never a real slot
            const e = JSON.parse(strict.decode(unb64s(w.entry)));
            if (e.index === w.index) out.push(e);
        }
        return out;
    };
}
const unb64s = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export interface Handing { statement: string; proofs: unknown[] }
export interface LogRead { ok: boolean; size: number; get: (p: string) => Promise<Uint8Array | null> }
/** Runs the check on what a link handed over, over a log whose checkpoint already passed. ⛔ Never on a log that didn't pass (size 0 would read
 *  as "no press"): the caller shows that failure instead. `check` is `checkAgreement`, `trust` the log's published keys. */
export function runCheck(check: (i: unknown, d: unknown) => Promise<unknown>, trust: unknown, log: LogRead, h: Handing, doFetch: Fetch = fetch) {
    if (!log.ok) throw new Error("the log did not pass its check");
    return check({ statement: h.statement, proofs: h.proofs }, { trust, get: log.get, size: log.size, waiting: readWaitingStrict(log.size, doFetch), lookup: lookupName(doFetch) });
}
