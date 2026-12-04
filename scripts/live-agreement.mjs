// Runs the B-Agreement check, through the same wiring module the page ships (client/agreement-deps.ts), on a link, against the LIVE log and registry. Read-only.
import { build } from "esbuild";
import { readFileSync } from "node:fs";
const root = new URL("../", import.meta.url).pathname;
const bundle = async (src) => import("data:text/javascript;base64," + Buffer.from((await build({ stdin: { contents: src, loader: "ts", resolveDir: root + "client" }, bundle: true, format: "esm", write: false, platform: "node" })).outputFiles[0].text).toString("base64"));
const M = await bundle(`export * from "./agreement-deps"; export * from "./agreement-tab"; export * from "./agreement-words"; export { checkAgreement, parseAgreement } from "@333eco/origin-verify/agreement"; export { auditLog, readEntries } from "@333eco/origin-verify"; export { default as trust } from "@333eco/origin-verify/trust";`);
const link = readFileSync(process.argv[2], "utf8").trim(), frag = link.slice(link.indexOf("#") + 1);
const LOG = "https://log.333.eco/origin/";
const get = async (p) => { const r = await fetch(LOG + p); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await r.arrayBuffer()); };
const note = new TextDecoder().decode(await get("checkpoint"));
const audit = await M.auditLog(get, note, M.trust);
console.log("log audit:", JSON.stringify({ ok: audit.ok, size: audit.size, why: audit.why }));
const handed = M.handedOf(frag, M.unpackProof);
console.log("handed:", handed.kind, "badProofs", JSON.stringify(handed.badProofs));
const report = await M.runCheck(M.checkAgreement, M.trust, { ok: audit.ok, size: audit.size, get }, handed);
console.log(JSON.stringify(report, null, 1));
const parsed = M.parseAgreement(handed.statement);
for (const lang of ["en", "km"]) { console.log("--", lang); for (const r of M.rowsOf(report, parsed, M.sayIn(lang), (n) => String(n))) console.log(r.ok, "|", r.title, r.detail ? "| " + r.detail : ""); }
