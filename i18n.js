// =================================================================
// i18n.js:画面の言語を切り替える部品(2026-12-01 追加。外国語対応)
//
// 【しくみ】
//   ・日本語の文は、これまでどおり各ページの HTML / JS に書いてある(日本語が正本)。
//     日本語のときは、この部品は何も書き換えない(今までどおりの画面)。
//   ・ほかの言語の訳は i18n/<言語コード>.js にある。選んだ言語の訳だけを読み込み、
//     HTML の data-i18n="キー" が付いた所を、その訳で置き換える。
//       data-i18n="キー"            … 中身(innerHTML)
//       data-i18n-ph="キー"         … 入力欄の placeholder
//       data-i18n-alt="キー"        … 画像の alt
//     JS の中の文は I18n.t("キー", "日本語の文", {n: 3}) で出す(訳が無ければ日本語の文)。
//     GAS から返ってきたお知らせ(日本語)は I18n.msg(文) で訳す(訳が無ければそのまま)。
//   ・訳が足りないキーは日本語のまま出る(止まらない)。
//
// 【言語の決まり方】
//   1. 入口の画面の 🌐 で選んだ言語(この端末に保存: aiSatei.lang)
//   2. 選んでいなければ、スマホ(LINE)の言語設定。下の LANGS にある言語のときだけ
//   3. どれでもなければ日本語
//
// 【言語を増やすとき】
//   1. i18n/en.js を写して i18n/<コード>.js を作り、訳を入れる(キーはそのまま)
//   2. 下の LANGS に1行足す(match はスマホの言語設定の見分け方)
//   3. AIの答えもその言語にするなら、manasapo1 の shouhinkaiseki/言語.js の LANG_NAMES_ に1行足す
//
// ・index.html / shouhinkaiseki.html / searchresult.html / irailist.html の <head> で読み込んでいる
//   (ほかの部品より先に。訳のファイルを本文より先に読むため)。
// =================================================================
const I18n = (() => {
    // name はその言語での名前(一覧にそのまま出す)
    const LANGS = [
        { code: "ja",    name: "日本語",              match: /^ja/i },
        { code: "en",    name: "English",             match: /^en/i },
        { code: "zh-CN", name: "简体中文",            match: /^zh(-hans|-cn|-sg|$)/i },
        { code: "zh-TW", name: "繁體中文",            match: /^zh(-hant|-tw|-hk|-mo)/i },
        { code: "ko",    name: "한국어",              match: /^ko/i },
        { code: "vi",    name: "Tiếng Việt",          match: /^vi/i },
        { code: "pt-BR", name: "Português (Brasil)",  match: /^pt/i }
    ];
    const KEY_LANG = "aiSatei.lang";
    const dicts = {};

    function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

    function known(code) { return LANGS.some(l => l.code === code); }

    // スマホ(LINE)の言語設定から選ぶ。合うものが無ければ日本語
    function detect() {
        const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ""];
        // 一番上の言語だけを見る(2番目以降に英語が入っている日本の端末が多いため)
        const first = String(list[0] || "");
        // 「zh-Hant-TW」のような形は先に繁体字を見る
        if (/^zh/i.test(first) && /hant|tw|hk|mo/i.test(first)) return "zh-TW";
        const hit = LANGS.find(l => l.match.test(first));
        return hit ? hit.code : "ja";
    }

    const saved = load(KEY_LANG);
    const lang = known(saved) ? saved : detect();

    // 訳のファイルを、本文より先に読み込む(日本語のときは読まない)
    if (lang !== "ja") {
        document.write('<script src="i18n/' + lang + '.js"><\/script>');
    }

    // 訳のファイルから呼ばれる
    function add(code, dict) { dicts[code] = dict; }

    function dict() { return (lang !== "ja" && dicts[lang]) || null; }

    function fill(text, vars) {
        if (!vars) return text;
        return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    }

    // JS の中の文。訳が無ければ日本語の文(ja)
    function t(key, ja, vars) {
        const d = dict();
        const s = (d && d[key] != null) ? d[key] : ja;
        return fill(s, vars);
    }

    // GAS から返ってきたお知らせ(日本語)を訳す。訳が無いものはそのまま
    function msg(text) {
        const d = dict();
        if (!d || !text) return text;
        const m = d._messages || {};
        if (m[text] != null) return m[text];
        const limit = String(text).match(/^本日の利用上限回数（(\d+)回）に達しました。$/);
        if (limit && d["srv.limit"]) return fill(d["srv.limit"], { n: limit[1] });
        return text;
    }

    // ページの data-i18n を訳で置き換える
    function apply(root) {
        const d = dict();
        document.documentElement.lang = lang;
        if (!d) return;
        (root || document).querySelectorAll("[data-i18n]").forEach(el => {
            const s = d[el.getAttribute("data-i18n")];
            if (s == null) return;
            if (el.tagName === "TITLE") el.textContent = s; else el.innerHTML = s;
        });
        (root || document).querySelectorAll("[data-i18n-ph]").forEach(el => {
            const s = d[el.getAttribute("data-i18n-ph")];
            if (s != null) el.setAttribute("placeholder", s);
        });
        (root || document).querySelectorAll("[data-i18n-alt]").forEach(el => {
            const s = d[el.getAttribute("data-i18n-alt")];
            if (s != null) el.setAttribute("alt", s);
        });
    }

    // 言語を選んだとき:保存して、ページを読み込み直す
    function set(code) {
        if (!known(code)) return;
        save(KEY_LANG, code);
        location.reload();
    }

    // 🌐 の切り替え(入口の画面に置く)。el:置き場所の要素
    function mountPicker(el) {
        if (!el) return;
        const current = LANGS.find(l => l.code === lang) || LANGS[0];
        el.innerHTML =
            '<button type="button" class="lang-btn" aria-haspopup="listbox" aria-label="Language">🌐 <span>' + current.name + '</span></button>' +
            '<div class="lang-list" role="listbox" hidden>' +
            LANGS.map(l =>
                '<button type="button" role="option" data-lang="' + l.code + '"' +
                (l.code === lang ? ' aria-selected="true" class="sel"' : '') + '>' + l.name + '</button>'
            ).join("") +
            (lang !== "ja" ? '<div class="lang-note">' + t("lang.note", "") + '</div>' : '') +
            '</div>';
        const btn = el.querySelector(".lang-btn");
        const list = el.querySelector(".lang-list");
        btn.addEventListener("click", e => { e.stopPropagation(); list.hidden = !list.hidden; });
        list.addEventListener("click", e => {
            const b = e.target.closest("[data-lang]");
            if (b) set(b.getAttribute("data-lang"));
        });
        document.addEventListener("click", () => { list.hidden = true; });
    }

    document.addEventListener("DOMContentLoaded", () => apply());

    return { LANGS, lang, add, t, msg, apply, set, mountPicker };
})();
