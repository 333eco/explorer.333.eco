// client/studio.ts (roadmap A801): when the B-Studio tab may say a day's order holds. No network: studio-fixtures/ holds one list made by the
// rule on 2026-12-12 (its day's public number did not exist yet), the tokens two authorities gave on its exact bytes that morning, and its
// pending proof. The number here is made up, so the fixture's "drand" answers are too. The control is a careless check (a token that
// verifies is enough, whenever it was made and whoever chose the round), which must pass what this one refuses.
//   node scripts/check-studio.mjs
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { commit, draw, QUICKNET } from "@333eco/primitives/b-called/v2";

const root = new URL("..", import.meta.url).pathname;
const out = await build({ stdin: { contents: `export * from "./studio"; export { manifestTokens } from "./proofs";`, loader: "ts", resolveDir: root + "client" }, bundle: true, format: "esm", write: false, logLevel: "silent" });
const S = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
let bad = 0; const t = (ok, what) => { console.log(ok ? "✓" : "✗", what); if (!ok) bad++; };
const fx = (f) => new Uint8Array(readFileSync(new URL(`studio-fixtures/${f}`, import.meta.url))), enc = (v) => new TextEncoder().encode(typeof v === "string" ? v : JSON.stringify(v));
const sha = (b) => createHash("sha256").update(b).digest("hex");

const DAY = "2026-12-13", LIST = S.RAW + S.pathOf(DAY), AT = S.numberAt(DAY) * 1000, AFTER = AT + 3600e3, BEFORE = AT - 3600e3;
const sig = "ab".repeat(48), N = sha(Buffer.from(sig, "hex")), beacon = (o = {}) => enc({ round: S.roundOf(DAY), randomness: N, signature: sig, ...o });
const bytes = fx(`${DAY}.json`), list = JSON.parse(new TextDecoder().decode(bytes)), drawn = await S.drawAgain(list, N);
const web = (over = {}) => ({ [LIST]: bytes, [`${LIST}.ots`]: fx(`${DAY}.json.ots`), [`${LIST}.aped-gr.tsr`]: fx(`${DAY}.json.aped-gr.tsr`), [`${LIST}.accv-es.tsr`]: fx(`${DAY}.json.accv-es.tsr`),
    [S.DRAND + S.roundOf(DAY)]: beacon(), [`${S.SITE}/data/day/${DAY}.json`]: enc({ ...list, randomness: N, order: drawn }), [`${S.SITE}/data/today.json`]: enc({ day: DAY, order: drawn, items: {} }), ...over });
const run = (files, now = AFTER) => S.checkDay(DAY, { now, header: async () => null, get: async (u) => { if (files[u] === "down") throw new Error("down"); return files[u] ?? null; } });

{ const c = await run(web());
  t(S.verdict(c) === "holds" && c.rule && c.order === "drawn" && c.served === "same", "the real list and tokens, its number and the stated order: it holds");
  t(c.signed.before.map((x) => x.name).sort().join() === "accv-es,aped-gr" && c.signed.before.every((x) => /^2026-12-12T08:/.test(x.time)), "both tokens check over these exact bytes, with the times they carry");
  t(c.bitcoin.state === "pending", "its proof still waits for a block, and says so"); }
{ const files = web({ [S.DRAND + S.roundOf(DAY)]: "down", [`${S.SITE}/data/day/${DAY}.json`]: bytes }), c = await run(files, BEFORE);
  t(S.verdict(c) === "waiting" && c.number.state === "waiting", "before the number exists: waiting, and drand is never asked");
  t(S.verdict(await run(web(), BEFORE)) === "fails", "an order stated BEFORE the number exists fails"); }
{ const c = await run({ [LIST]: undefined }); t(c.list.state === "absent" && S.verdict(c) === "unknown", "no list kept: said so, never a pass or a failure"); }
{ const c = await run(web({ [LIST]: "down" })); t(c.list.state === "unread" && S.verdict(c) === "unknown", "the repository can't be read: nothing is said to hold"); }
{ const b = Uint8Array.from(bytes); const i = new TextDecoder().decode(b).indexOf("shot-list"); b[i] ^= 1;
  const c = await run(web({ [LIST]: b })); t(c.signed.failed.length === 2 && !c.signed.before.length && S.verdict(c) === "fails", "one letter changed in the list: the tokens no longer check"); }
for (const [why, over] of [["no token at all", { [`${LIST}.aped-gr.tsr`]: undefined, [`${LIST}.accv-es.tsr`]: undefined }], ["drand can't be read", { [S.DRAND + S.roundOf(DAY)]: "down" }], ["drand answers another round", { [S.DRAND + S.roundOf(DAY)]: beacon({ round: 5 }) }],
    ["a number that isn't its signature's hash", { [S.DRAND + S.roundOf(DAY)]: beacon({ randomness: "12".repeat(32) }) }], ["thonly.com can't be read", { [`${S.SITE}/data/day/${DAY}.json`]: "down" }], ["search's file can't be read", { [`${S.SITE}/data/today.json`]: "down" }]])
    t(S.verdict(await run(web(over))) === "unknown", `${why}: not said to hold, not said to fail`);
for (const [why, over, served] of [["thonly.com states another list", { [`${S.SITE}/data/day/${DAY}.json`]: enc({ ...list, roster: { ...list.roster, entries: [] }, order: drawn }) }, "list"],
    ["thonly.com states another order", { [`${S.SITE}/data/day/${DAY}.json`]: enc({ ...list, randomness: N, order: ["@example/x"] }) }, "order"], ["search is given what wasn't drawn", { [`${S.SITE}/data/today.json`]: enc({ day: DAY, order: ["@example/x"], items: {} }) }, "search"]]) {
    const c = await run(web(over)); t(c.served === served && S.verdict(c) === "fails", `${why}: fails`); }

// A list someone CHOSE the round or the salt of, with commitments that are perfectly good; and a token made after the number.
const made = async (roster) => { const i = (drawId, ids) => ({ network: QUICKNET.hash, round: roster.round, salt: roster.salt, form: "turn", regime: "public", previousLast: null, drawId, roster: [...ids].sort() });
    const items = {}; for (const e of roster.entries) items[e.id] = await commit(i(`b-studio/${roster.day}/items/${e.id}`, e.items)); return { format: "b-studio/day/v1", roster, commitments: { entries: await commit(i(`b-studio/${roster.day}/entries`, roster.entries.map((e) => e.id))), items } }; };
t(JSON.stringify(await made(list.roster)) === JSON.stringify(list), "CONTROL: made the same way, the real list comes out byte for byte");
for (const [why, change] of [["salt", { salt: "cd".repeat(32) }], ["round", { round: list.roster.round + 20 }]]) {
    const l = await made({ ...list.roster, ...change }), c = await run(web({ [LIST]: enc(l), [`${S.SITE}/data/day/${DAY}.json`]: enc({ ...l, randomness: N, order: await S.drawAgain(l, N) }) }));
    t(c.rule === false && c.order === "drawn" && S.verdict(c) === "fails", `a chosen ${why}, with good commitments: fails on the rule alone`); }
{   // The same real tokens, over a list whose number came out BEFORE they were made: an older day's file holding them.
    const old = "2026-12-12", l = { ...list, roster: { ...list.roster } }, url = S.RAW + S.pathOf(old), tokens = await S.manifestTokens(LIST, bytes, async (u) => (web()[u] ? new Response(web()[u]) : new Response(null, { status: 404 })));
    const careless = tokens.some((x) => x.ok), c = await S.checkDay(DAY, { now: AFTER, header: async () => null, get: async (u) => web()[u] ?? null });
    t(careless && c.signed.before.every((x) => Date.parse(x.time) < AT) && tokens.filter((x) => x.ok).every((x) => Date.parse(x.time) / 1000 > S.numberAt(old)), "CONTROL: a careless check takes any good token; these were made after the 12 December number, so for that day they'd show nothing");
    void l; void url; }
t(S.verdict({ ...(await run(web())), signed: { before: [], late: [{ name: "x", time: new Date(AFTER).toISOString() }], failed: [] } }) === "fails", "only a token made after the number: fails");

// The draw itself, against the known answer thonly.com's own core is held to (studio/core/vectors/b-skill-v1.json, copied 2026-12-12): two readings of one rule.
const V = JSON.parse(readFileSync(new URL("studio-fixtures/draw-vector.json", import.meta.url)));
t(JSON.stringify(await S.drawAgain({ roster: V.roster, commitments: V.commitments }, V.randomness)) === JSON.stringify(V.order), "the known answer: several entries, several items each, one from each in turn");
t(await S.drawAgain({ roster: { ...V.roster, entries: V.roster.entries.slice(1) }, commitments: V.commitments }, V.randomness).then(() => false, () => true), "a list with an entry taken out doesn't fit its commitments");
t(S.keepsOrder(["a", "c"], ["a", "b", "c"]) && !S.keepsOrder(["c", "a"], ["a", "b", "c"]) && !S.keepsOrder(["a", "a"], ["a", "b"]), "search may leave one out, never reorder or repeat");
t(S.isDay("2026-12-13") && !S.isDay("2026-02-30") && !S.isDay("x"), "a day is a day");
// ⛔ The page's words carry no name from a list and no count of it.
const page = readFileSync(root + "client/studio-page.ts", "utf8");
t(!/entries|\.items|\.length\}/.test(page.replace(/s\.(failed|before|late)\.length/g, "")), "the page never reads the list's entries or counts them");
void draw;
process.exit(bad ? 1 : 0);
