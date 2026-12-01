// 訳のキーの点検(node i18n/check.js)。ページで使っているキーが各言語の訳にあるか、余分なキーが無いかを見る。
// 日本語の文を直したとき・言語を足したときに流す。足りないキーは日本語のまま表示される(止まりはしない)。
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const used = new Set();
for (const f of fs.readdirSync(root).filter(f => f.endsWith(".html"))) {
    const s = fs.readFileSync(path.join(root, f), "utf8");
    for (const m of s.matchAll(/data-i18n(?:-ph|-alt)?="([^"]+)"/g)) used.add(m[1]);
    for (const m of s.matchAll(/I18n\.t\(\s*['"]([^'"]+)['"]/g)) used.add(m[1]);
}
used.add("srv.limit"); used.add("lang.note"); // i18n.js の中で使う
let bad = 0;
global.I18n = { add(code, d) {
    const keys = new Set(Object.keys(d).filter(k => k !== "_messages"));
    const missing = [...used].filter(k => !keys.has(k));
    const extra = [...keys].filter(k => !used.has(k));
    console.log(`${code}: ${keys.size} keys / ${Object.keys(d._messages || {}).length} messages` +
        (missing.length ? `\n  足りない: ${missing.join(", ")}` : "") +
        (extra.length ? `\n  使われていない: ${extra.join(", ")}` : ""));
    if (missing.length) bad = 1;
} };
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith(".js") && f !== "check.js")) require(path.join(__dirname, f));
console.log(`ページで使っているキー: ${used.size}`);
process.exit(bad);
