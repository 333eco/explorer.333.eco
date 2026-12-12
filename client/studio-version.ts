/**
 * One B-Skill version, checked (roadmap A801; founder 2026-12-12: "should clicking on a B-Studio record at thonly.com open the B-Studio
 * tab?"): the steps of b-poh-statements §9.7 a reader's browser can do alone. thonly.com hands over the signed text and the press's opening;
 * everything said about them comes from elsewhere: the public log (its checkpoint and tree already checked by app.ts readLog) and the
 * signer's own page at 333.eco (app.ts signerOf, the B-Mail check's).
 *
 * ⛔ "Signed by" needs all of it: the text is this name and version's, hashes to a record in the log, that record's press opens, and the passkey
 *   is one the signer's page shows. Anything short of that says which part, never a pass.
 * ⛔ Whether a person may sign for a business is NOT checked here (§9.7 step 3): said, with where B-Studio reads it.
 * ⛔ Never *safe*, *verified* or a score, and no word about what the files do.
 * ⭐ Pure: no DOM, and the network only through what it is handed.
 */
import { hex, sha256 } from "./proofs";

const HEX = "[0-9a-f]{64}";
/** The whole text in one reading: every line the format allows, in its order, and nothing else (§3.6). */
const TEXT = new RegExp(`^b-skill/v1\\nname: (\\S+)\\n(?:signer: (@[a-z0-9]{1,64})\\n)?version: ([1-9][0-9]*)\\nkind: (?:prompt|skill|agent)\\ndeal: (?:thank-after|exchange)\\nlicense: (?:use|use-and-give|change-and-give|change-and-sell|cc0)\\n(?:previous: ${HEX}\\n)?(?:forked-from: \\S+ [1-9][0-9]* ${HEX}\\n)?salt: [0-9a-f]{32}\\n(?:file: ${HEX} \\S(?:[^\\n]*\\S)?\\n)+(?:sample: ${HEX} \\S(?:[^\\n]*\\S)?\\n)*$`);
export interface Read { name: string; version: number; account: string; signer: string | null }
/** The text's name, version and who it signs as; null when it isn't a b-skill/v1 text as the format writes it. */
export function readText(t: string): Read | null {
    const m = typeof t === "string" && t === t.normalize("NFC") && !/[\u0000-\u0009\u000b-\u001f\u007f\u00ad\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/.test(t) ? TEXT.exec(t) : null;
    if (!m || (Number(m[3]) > 1) !== /\nprevious: /.test(t)) return null;
    const account = m[1].slice(0, m[1].lastIndexOf("/")), tag = /^[a-z0-9]{1,64}$/.test(account);
    if (!/^(?:@?[a-z0-9]{1,64}|B:[0-9A-HJKMNP-TV-Z]{4}(?:-[0-9A-HJKMNP-TV-Z]{4}){2})$/.test(account) || tag !== (m[2] !== undefined)) return null;
    return { name: m[1], version: Number(m[3]), account, signer: m[2] ?? null };
}
/** `/b-studio/<account>/<item>/<n>`, or null. */
export function versionAt(path: string): { name: string; version: number } | null {
    const m = /^\/b-studio\/((?:@?[a-z0-9]{1,64}|b:[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4})\/[a-z0-9]+(?:-[a-z0-9]+)*)\/([1-9][0-9]{0,5})$/.exec(path.toLowerCase());
    return m ? { name: m[1], version: Number(m[2]) } : null;
}

interface Entry { t: string; index: number; witnessedAt?: string; target?: number; claim?: { sha256: string; bytes?: number } }
export interface Signer { ok: boolean | null; text: string; fine?: string }
export interface VersionChecked {
    text: { state: "read"; read: Read; sha: string; statement: string } | { state: "absent" | "unread" | "bad" | "other" };
    record: { state: "found"; index: number; at: string; withdrawn: boolean } | { state: "waiting" | "none" | "unread" };
    /** signerOf's finding for the name it signs as; null when there is nothing to check it with. */
    signer: Signer | null;
    why: "no-opening" | null;
}
export async function checkVersionOf(name: string, version: number, o: {
    get: (url: string) => Promise<Uint8Array | null>; log: () => Promise<{ ok: boolean; size: number; entries: Entry[] }>;
    signer: (entry: unknown, opening: unknown, at: string) => Promise<Signer>; site: string;
}): Promise<VersionChecked> {
    const out: VersionChecked = { text: { state: "unread" }, record: { state: "unread" }, signer: null, why: null };
    let j: { statement?: unknown; opening?: unknown; record?: { index?: unknown } };
    try { const b = await o.get(`${o.site}/data/version/${name}/${version}.json`); if (!b) return { ...out, text: { state: "absent" } }; j = JSON.parse(new TextDecoder().decode(b)); } catch { return out; }
    const statement = String(j.statement ?? ""), read = readText(statement);
    if (!read) return { ...out, text: { state: "bad" } };
    if (read.name.toLowerCase() !== name || read.version !== version) return { ...out, text: { state: "other" } }; // the text is another B-Skill's, or another version's
    const bytes = new TextEncoder().encode(statement), sha = hex(await sha256(bytes));
    out.text = { state: "read", read, sha, statement };
    const l = await o.log().catch(() => null);
    if (!l?.ok) return out;
    // Found by the fingerprint, in the log itself: the index thonly.com states is never taken for it.
    const e = l.entries.find((x) => x.t === "record" && x.claim?.sha256 === sha && (x.claim.bytes === undefined || x.claim.bytes === bytes.length));
    if (!e) { out.record = { state: Number(j.record?.index) >= l.size ? "waiting" : "none" }; return out; }
    out.record = { state: "found", index: e.index, at: String(e.witnessedAt ?? ""), withdrawn: l.entries.some((x) => x.t === "withdraw" && x.target === e.index) };
    if (!j.opening) return { ...out, why: "no-opening" };
    out.signer = await o.signer(e, j.opening, read.signer ?? read.account);
    return out;
}
/** In one word. `signed` only when every part was checked just now and held. */
export const versionVerdict = (c: VersionChecked): "signed" | "fails" | "unknown" =>
    c.text.state === "bad" || c.text.state === "other" || c.record.state === "none" || c.signer?.ok === false ? "fails"
        : c.text.state === "read" && c.record.state === "found" && !c.record.withdrawn && c.signer?.ok === true ? "signed" : "unknown";
