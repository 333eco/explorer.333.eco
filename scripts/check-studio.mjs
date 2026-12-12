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
t(!/entries|\.items|\.length\}/.test(page.replace(/^ +readLog: .*$/m, "").replace(/s\.(failed|before|late)\.length/g, "")), "the page never reads the list's entries or counts them");

// ── one B-Skill version (studio-version.ts) ──────────────────────────────────────────────────────────────────────────────────────────────
const out2 = await build({ stdin: { contents: `export * from "./studio-version";`, loader: "ts", resolveDir: root + "client" }, bundle: true, format: "esm", write: false, logLevel: "silent" });
const V2 = await import("data:text/javascript;base64," + Buffer.from(out2.outputFiles[0].text).toString("base64"));
const F = "a".repeat(64), text = (o = {}) => `b-skill/v1\nname: ${o.name ?? "examplecafe/menu"}\n${o.signer === null ? "" : `signer: ${o.signer ?? "@example"}\n`}version: ${o.version ?? 1}\nkind: skill\ndeal: thank-after\nlicense: cc0\n${o.lines ?? ""}salt: ${"0".repeat(32)}\nfile: ${F} SKILL.md\n`;
// The published format's own vectors, copied: each must read (a reading stricter than the format would fail a good version).
for (const v of JSON.parse(readFileSync(new URL("studio-fixtures/statements.json", import.meta.url)))) { const r = V2.readText(v.text); t(r && r.name === v.name && r.version === v.version, `the format's vector reads: ${v.name} ${v.version}`); }
for (const [why, bad2] of [["a business with no signer", text({ signer: null })], ["a person with a signer line", text({ name: "@example/menu" })], ["version 2 with no previous", text({ version: 2 })], ["a line added", text() + "note: hello\n"], ["CRLF", text().replace(/\n/g, "\r\n")], ["no final newline", text().slice(0, -1)], ["a hidden direction mark", text().replace("SKILL", "SK\u202eILL")], ["a leading zero", text({ version: "01" })]])
    t(V2.readText(bad2) === null, `refused: ${why}`);
const good = text(), entry = { t: "record", index: 34, witnessedAt: "2026-12-12T06:49Z", claim: { sha256: sha(enc(good)), bytes: enc(good).length } }, OK = { ok: true, text: "Signed with @example's passkey" };
const ver = (o = {}) => { const asked = []; return V2.checkVersionOf("examplecafe/menu", 1, { site: "https://thonly.com", get: async (u) => ("json" in o ? o.json : enc({ statement: o.text ?? good, record: { index: 34 }, opening: "opening" in o ? o.opening : { salt: "x" } })),
    log: async () => o.log ?? { ok: true, size: 35, entries: o.entries ?? [entry] }, signer: async (e, op, at) => { asked.push(at); return o.signer ?? OK; } }).then((c) => ({ ...c, asked, v: V2.versionVerdict(c) })); };
{ const c = await ver(); t(c.v === "signed" && c.record.index === 34 && c.asked.join() === "@example", "the text, its record and its signer: signed, and the name asked about is the signer's, never the business's"); }
for (const [why, o, want] of [["no opening kept", { opening: undefined }, "unknown"], ["the press doesn't open", { signer: { ok: false, text: "" } }, "fails"], ["the passkey isn't on their page", { signer: { ok: null, text: "" } }, "unknown"], ["no record for this text", { entries: [{ ...entry, claim: { sha256: F } }] }, "fails"],
    ["the same fingerprint with another length", { entries: [{ ...entry, claim: { ...entry.claim, bytes: 5 } }] }, "fails"], ["the log can't be read", { log: { ok: false, size: 0, entries: [] } }, "unknown"], ["not in the log yet", { entries: [], log: { ok: true, size: 34, entries: [] } }, "unknown"],
    ["the text of another B-Skill", { text: text({ name: "examplecafe/other" }) }, "fails"], ["the text of another version", { text: text({ version: 2, lines: `previous: ${F}\n` }) }, "fails"], ["no such version", { json: null }, "unknown"], ["withdrawn", { entries: [entry, { t: "withdraw", index: 35, target: 34 }] }, "unknown"]])
    { const c = await ver(o); t(c.v === want, `${why}: ${want === "fails" ? "fails" : "never said to be signed"}`); }
t(V2.versionAt("/b-studio/thonly/shot-list/1")?.name === "thonly/shot-list" && V2.versionAt("/b-studio/B:7K3M-9XD2-QH4N/storyboard/2")?.name === "b:7k3m-9xd2-qh4n/storyboard" && V2.versionAt("/b-studio/@Thon/thank-you-letter/1")?.name === "@thon/thank-you-letter", "an address of each kind reads");
t(!V2.versionAt("/b-studio/2026-12-13") && !V2.versionAt("/b-studio/thonly/shot-list") && !V2.versionAt("/b-studio/thonly/shot-list/0") && !V2.versionAt("/b-studio/a/../1"), "a day, a B-Skill with no version, and a climbing path do not");
void draw;
process.exit(bad ? 1 : 0);
