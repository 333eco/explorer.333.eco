/**
 * The B-Agreement tab (roadmap A616 M4b; founder 2026-12-04: "build Explorer's B-Agreement tab"; memory project_b_agreement §ruling-12).
 * A page where anyone holding an agreement's link checks it in their own browser: the text, each party's proof, and whether each pressing
 * passkey is listed for that party's @name or B:address (the per-name check the composer deliberately does not do, §ruling-12 "Split it").
 * ⛔ The page checks ONE agreement the reader holds: never a count, a list or an index of agreements, and never "none found".
 * ⛔ A line says what the check's code says and no more; a check that could not run says so and is never read as fine (guard 8).
 * ⛔ The link is read and cleared from the address by app.ts's first lines, so no beacon, server or history entry keeps it; nothing here
 *    writes it anywhere. The words and the rules are ./agreement-words and ./agreement-tab (tested in node by scripts/check-agreement-tab.mjs).
 * Its own chunk (agreement-tab.js, imported by app.js only when /agreement opens): the first load stood at its budget. ⛔ Never import app.ts
 * here: the page's helpers and the verifier are handed in (./agreement-bound), so the verifier isn't downloaded twice.
 */
import { h, isKm, leg, short, type Kid } from "./ui";
import { fragmentOf } from "./bmail-tab";
import { handedOf, rowsOf, sayIn } from "./agreement-tab";
import { fragmentOfFile, runCheck, unpackProof } from "./agreement-deps";
import { bindVerifier, type Verifier } from "./agreement-bound";
// @ts-expect-error the published verifier ships no types
import { checkAgreement, matchCode, matchShown, parseAgreement, partyDigest } from "@333eco/origin-verify/agreement";

export interface AgreementDeps {
    view: { replaceChildren(...kids: Kid[]): void };
    card: (...kids: Kid[]) => HTMLElement;
    head: (title: string, lede?: string) => HTMLElement;
    readLog: () => Promise<{ ok: boolean; why?: string; size: number; get?: (p: string) => Promise<Uint8Array | null> }>;
    trust: unknown;
    verifier: Verifier;
    n: (x: number) => string;
    when: (iso: string) => string;
    /** Holds a pasted link's fragment (never in the address bar) and repaints. */
    hold: (fragment: string) => void;
}

export function agreementPage(d: AgreementDeps) {
    bindVerifier(d.verifier);
    const lang = () => (isKm() ? "km" : "en"), w = (...a: Parameters<ReturnType<typeof sayIn>>) => sayIn(lang())(...a);
    const never = () => d.card(h("h2", {}, w("x_never_h")), h("p", {}, w("x_never_p")));
    const field = () => {
        const input = h("input", { type: "text", inputmode: "url", "aria-label": w("x_field"), placeholder: "https://explorer.333.eco/agreement#…", spellcheck: "false", autocomplete: "off", autocapitalize: "off", autocorrect: "off" }) as HTMLInputElement;
        // ⭐ The saved file (SPEC §24), read on this device: turned into the fragment a link carries, then held like a pasted link. ⛔ No `accept`
        //    filter: a phone that does not know the extension would grey the file out.
        const pick = h("input", { type: "file", class: "ex-agreement-file", "aria-label": w("x_file") }) as HTMLInputElement, note = h("p", { class: "fine", role: "status" });
        pick.addEventListener("change", async () => {
            const f = pick.files?.[0]; if (!f) return;
            const frag = f.size <= 400_000 ? fragmentOfFile(await f.text()) : null;
            pick.value = "";
            if (frag) d.hold(frag); else note.textContent = w("n_nofile");
        });
        return d.card(h("form", { class: "ex-search", onsubmit: (e: Event) => { e.preventDefault(); const f = fragmentOf(input.value); if (!f) return input.focus(); d.hold(f); } }, input, h("button", { class: "btn", type: "submit" }, w("x_check"))),
            h("label", { class: "ex-file" }, h("span", {}, w("x_file")), pick), note);
    };
    const rowsCard = (rows: ReturnType<typeof rowsOf>) => d.card(...rows.map((r) => leg(r.ok, r.title, r.detail)));
    /** `stillHere` is false once the reader has moved on or a newer check began: a late answer then paints nothing. */
    async function page(fragment: string, stillHere: () => boolean) {
        const handed = handedOf(fragment, unpackProof);
        // ⭐ The tab opened with nothing loaded. ⛔ Never "none found", a count or a list: the page checks ONE agreement the reader holds.
        if (handed.kind === "none") return d.view.replaceChildren(d.head(w("x_empty_h"), w("x_empty_lede")), field(), never());
        if (handed.kind === "bad") return d.view.replaceChildren(d.head(w("x_h")), d.card(leg(false, w("n_nolink_h"), w("n_nolink_p"))), field(), never());
        d.view.replaceChildren(d.head(w("x_h")), d.card(h("p", { role: "status" }, lang() === "km" ? "កំពុងពិនិត្យ…" : "Checking…")));
        const l = await d.readLog();
        if (!stillHere()) return;
        // ⛔ A log that didn't pass its check is shown as that, never run through the check (size 0 would read as "no press").
        if (!l.ok || !l.get) return d.view.replaceChildren(d.head(w("x_h")), d.card(leg(false, lang() === "km" ? "កំណត់ហេតុមិនបានឆ្លងការពិនិត្យទេ" : "The log didn't pass its check", l.why ?? "")), never());
        let report: any;
        try { report = await runCheck(checkAgreement, d.trust, { ok: l.ok, size: l.size, get: l.get }, handed); } catch { report = { finding: "unavailable", findings: ["unavailable"], parties: [], also: [], notChecked: [] }; }
        if (!stillHere()) return;
        let parsed: any = null;
        try { parsed = parseAgreement(handed.statement); } catch { /* the report says it is unreadable */ }
        const rows = rowsOf(report, parsed, w, d.n);
        for (const i of handed.badProofs) rows.push({ ok: null, title: w("n_badproof", i) });
        const down = report.finding === "unavailable";
        if (down || !parsed) return d.view.replaceChildren(d.head(w("x_h")), rowsCard(rows), never());
        const pressed = report.parties.some((p: { record: number | null }) => p.record !== null);
        const kv = h("dl", { class: "ex-kv" },
            h("dt", {}, w("title_l")), h("dd", {}, parsed.title),
            h("dt", {}, w("open_l")), h("dd", {}, d.when(parsed.openUntil)),
            h("dt", {}, w("lang_l")), h("dd", {}, parsed.languages.join(" · ")),
            h("dt", {}, w("x_fp")), h("dd", { class: "mono" }, short(String(report.sha256))),
            h("dt", {}, w("x_p1")), h("dd", { class: "mono" }, short(partyDigest(handed.statement, 1))),
            h("dt", {}, w("x_p2")), h("dd", { class: "mono" }, short(partyDigest(handed.statement, 2))),
            h("dt", {}, w("n_code_l")), h("dd", { class: "mono" }, matchShown(matchCode(handed.statement), lang())));
        d.view.replaceChildren(d.head(w("x_h"), pressed ? w("x_lede") : w("n_lede_text")), rowsCard(rows), d.card(kv, h("p", { class: "fine" }, w("n_code_p"))),
            d.card(h("pre", { class: "ex-mail" }, handed.statement)), never(),
            h("p", { class: "fine" }, w("x_fine12") + " " + w("x_fine3")));
    }
    return { page };
}
