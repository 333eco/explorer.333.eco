// The one rule of the B-Agreement tab that app.js (the first load) needs: which fragment the address bar may hand over. Apart from ./agreement-tab so
// the tab's words stay in its own chunk (scripts/build.mjs fails the build if app.js carries them). Pure; nothing here reaches the network,
// the address bar or history. Roadmap A616 M4b.

/** The fragment to hold when the address gains one on /agreement (the same rule as /b-mail's hashToHold, kept apart so that block's test stays
 *  as it is): a check link pasted into the address bar changes only the fragment, which never reloads the page. Only here; anywhere else "". */
export function hashToHoldAgreement(pathname: string, hash: string): string {
    return pathname.replace(/\/+$/, "") === "/agreement" ? hash.replace(/^#/, "") : "";
}
