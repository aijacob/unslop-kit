// looks: the checks in slop-scan that need more than one line or one declaration.
// Most of them find the newer generated look: calm, pale and tidy, and the same everywhere.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It reads text it is given and changes nothing.

// ---- color ----
const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => clamp(v * 255));
}
function oklchToRgb(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const gamma = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055);
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => clamp(gamma(v) * 255));
}
// Reads one opaque color: hex, rgb(), hsl(), oklch(), black, white, or the bare "262 83% 58%" form some themes use.
export function colorOf(value) {
  const v = String(value).trim().toLowerCase();
  if (v === "white") return [255, 255, 255];
  if (v === "black") return [0, 0, 0];
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  m = /^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)$/.exec(v);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  m = /^(?:hsl\()?\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)?$/.exec(v);
  if (m) return hslToRgb(Number(m[1]) % 360, Number(m[2]) / 100, Number(m[3]) / 100);
  m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*\)$/.exec(v);
  if (m) return oklchToRgb(m[2] ? Number(m[1]) / 100 : Number(m[1]), Number(m[3]), Number(m[4]));
  return null;
}
export function hsl([r, g, b]) {
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, d = max - min, l = (max + min) / 2;
  if (!d) return { h: 0, s: 0, l };
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l };
}
const lum = (rgb) => rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
export function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// ---- markup ----
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

// A line lookup that does not reread the text for every question.
export function lineIndex(text) {
  const starts = [0];
  for (let i = text.indexOf("\n"); i > -1; i = text.indexOf("\n", i + 1)) starts.push(i + 1);
  return (at) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= at) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };
}

// Blanks styles and comments but keeps every position, so line numbers stay true.
export const withoutStyles = (text) => text.replace(/<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/gi, (s) => s.replace(/[^\n]/g, " "));

// Every tag, also one that runs over several lines or holds an arrow function in an attribute.
export function tagsOf(text) {
  const tags = [];
  const open = /<(\/?)([A-Za-z][\w.:-]*)/g;
  let m;
  while ((m = open.exec(text))) {
    let i = open.lastIndex, quote = "", depth = 0;
    const limit = Math.min(text.length, i + 6000);
    for (; i < limit; i++) {
      const c = text[i];
      if (quote) { if (c === quote) quote = ""; continue; }
      if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth <= 0) break;
      else if (c === "<" && depth <= 0) { i = limit; break; }
    }
    if (i >= limit) continue;
    const raw = text.slice(m.index, i + 1);
    // useState<string>( is a type, not a tag.
    if (/\w/.test(text[m.index - 1] || "") && text[i + 1] === "(") continue;
    tags.push({ name: m[2], close: m[1] === "/", self: /\/>$/.test(raw) || VOID.has(m[2].toLowerCase()), raw, index: m.index, end: i + 1 });
    open.lastIndex = i + 1;
  }
  return tags;
}
// The classes on a tag, from class="", className="" and the strings inside className={...}.
export function classesOf(raw) {
  const m = /\bclass(?:Name)?\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([\s\S]*)\})/.exec(raw);
  if (!m) return [];
  const text = m[1] ?? m[2] ?? (m[3].match(/"[^"]*"|'[^']*'|`[^`]*`/g) || []).map((s) => s.slice(1, -1)).join(" ");
  return text.split(/\s+/).filter(Boolean);
}
const textOnly = (html) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

const pxOf = (value) => {
  const m = /^(-?\d*\.?\d+)(px|rem|em)?$/.exec(String(value).trim());
  return m ? Number(m[1]) * (m[2] === "rem" || m[2] === "em" ? 16 : 1) : null;
};
const has = (list, re) => list.some((c) => re.test(c));
const steps = (list, re) => { const c = list.map((x) => re.exec(x)).find(Boolean); return c ? Number(c[1]) : null; };

// Values of a rule by property, with custom properties followed to their first definition.
function read(rule, vars) {
  const out = {};
  for (const d of rule.decls) out[d.prop] = follow(d.value, vars);
  return out;
}
export function follow(value, vars, depth = 0) {
  if (depth > 5 || !/var\(/.test(value)) return value;
  return follow(value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, (whole, name, fallback) => (vars.has(name) ? vars.get(name).value : fallback ?? "unknown")), vars, depth + 1);
}
const background = (d) => d["background-color"] ?? d.background;
const square = (d) => { const w = pxOf(d.width ?? ""), h = pxOf(d.height ?? ""); return w && w === h ? w : null; };
const round = (d) => /^(50%|9{3,}px|\d{3,}px)$/.test(d["border-radius"] || "");
const isDark = (selector) => /\bdark\b|data-theme=["']?dark/i.test(selector);

const STRIPE_OK = /quote|callout|alert|notice|toast|note\b|warning|error|success|\binfo|active|current|selected|aria-|nav|tab|menu|timeline|rail|tree|\btd\b|\bth\b|code|\bpre\b|focus|spinner|loader/i;
const DOT_OK = /online|unread|presence|\blive\b|notif|radio|check|slider|thumb|scroll|progress|step|timeline|legend|swatch|key\b|marker|carousel|pager|stop\b|knob|loader|typing|map|chart|plot|spark/i;
const TAILWIND_VIOLET = /^(?:bg|text|border|ring|from|via|to|fill|stroke|accent|outline)-(?:indigo|violet|purple|fuchsia)-\d{2,3}$/;
const ACCENT_TOKEN = /^--(?:color-|clr-|c-)?(?:primary|accent|brand|theme|main)(?:-(?:color|500|600|base|default))?$/;
const STOCK_FONTS = new Set(["inter", "inter variable", "inter tight", "geist", "geist sans", "space grotesk"]);
const GENERIC = /^(system-ui|ui-[\w-]+|-apple-system|blinkmacsystemfont|segoe ui.*|roboto|helvetica.*|arial|sans-serif|serif|monospace|inherit|initial|unset|cursive|apple color emoji|noto color emoji|menlo|monaco|consolas|sfmono.*|sf mono|courier.*|liberation.*|unknown|emoji)$/;
const STOCK_ICONS = ["Zap", "Rocket", "Shield", "ShieldCheck", "TrendingUp", "Globe", "Target", "Lightbulb", "Brain", "Layers", "BarChart3", "Star"];

// Each check gets one file's context and returns { line, match } for what it finds.
// look "new" is the calm generated default; "craft" is a fault whatever the look.
export const LOOK_CHECKS = [
  { id: "edge-stripe", level: "warn", look: "new", what: "Thick colored stripe down one edge of a card or panel", fix: "Remove the stripe and say the state in words, or use a plain full border. Keep a stripe for quotes, alerts and the current item in a menu",
    find: (c) => [
      ...c.rules.filter((r) => !STRIPE_OK.test(r.selector)).flatMap((r) => {
        const d = read(r, c.vars);
        if (d.width === "0" || round(d) || !(d["border-radius"] || background(d) || d.padding || d["box-shadow"])) return [];
        return r.decls.filter((x) => /^border-(left|right|top|inline-start|inline-end)$/.test(x.prop) && !(x.prop === "border-top" && !d["border-radius"])).filter((x) => {
          const v = follow(x.value, c.vars), n = pxOf((v.match(/(?:^|\s)(\d*\.?\d+(?:px|rem))/) || [])[1] || "");
          return n >= 3 && n <= 12 && /solid/.test(v) && !/transparent/.test(v);
        }).map((x) => ({ line: x.line, match: `${r.selector} { ${x.prop}: ${x.value} }` }));
      }),
      ...c.tags.filter((t) => !t.close && !/^(blockquote|a|td|th|nav|code|pre)$/i.test(t.name) && !/role=["']?(alert|status|note)|aria-current/.test(t.raw)).filter((t) => {
        const k = t.classes;
        return has(k, /^border-[lrts]-(?:4|8|\[[3-9]px\])$/) && !has(k, /^(animate-spin|rounded-full|italic)$/) && !STRIPE_OK.test(k.filter((x) => !/^(border|bg|text)-/.test(x)).join(" "));
      }).map((t) => ({ line: t.line, match: t.raw })),
    ] },
  { id: "status-dot", level: "warn", look: "new", what: "Small colored dot placed beside a label", fix: "Remove it when the words already carry the status. Keep a dot only where it is the signal, such as unread or online, with a text equivalent",
    find: (c) => [
      ...c.rules.filter((r) => !DOT_OK.test(r.selector)).filter((r) => { const d = read(r, c.vars), n = square(d); return n >= 4 && n <= 10 && round(d) && background(d) && !/^(none|transparent)$/.test(background(d)); }).map((r) => ({ line: r.line, match: `${r.selector} { ... }` })),
      ...c.tags.filter((t) => !t.close && has(t.classes, /^rounded-full$/) && has(t.classes, /^bg-/) && !has(t.classes, /^absolute$/) && !DOT_OK.test(t.raw) && (has(t.classes, /^size-(1|1\.5|2|2\.5)$/) || (has(t.classes, /^w-(1|1\.5|2|2\.5)$/) && has(t.classes, /^h-(1|1\.5|2|2\.5)$/)))).map((t) => ({ line: t.line, match: t.raw })),
    ] },
  { id: "icon-tile", level: "warn", look: "new", what: "Icon set in its own tinted rounded tile", fix: "Drop the tile, and the icon too unless it tells items apart. Lead with the words, a real image or the figure",
    find: (c) => {
      const css = c.rules.filter((r) => /icon|\bico\b|glyph|emoji|tile/i.test(r.selector) && !/btn|button|avatar|:hover|input|close|nav/i.test(r.selector)).filter((r) => {
        const d = read(r, c.vars), n = square(d), bg = background(d);
        return n >= 24 && n <= 80 && bg && !/^(none|transparent|unknown)$/.test(bg) && d["border-radius"] && /flex|grid/.test(d.display || "");
      }).map((r) => ({ line: r.line, match: `${r.selector} { ... }` }));
      const tiles = c.tags.filter((t, i) => {
        if (t.close || !/^(div|span)$/i.test(t.name)) return false;
        const k = t.classes, w = steps(k, /^(?:w|size)-(\d+)$/), h = steps(k, /^(?:h|size)-(\d+)$/), next = c.tags[i + 1];
        return w >= 7 && w <= 20 && w === h && has(k, /^rounded(-|$)/) && has(k, /^bg-(?:[a-z]+-(?:50|100|200|500|600)|[a-z-]+\/(?:5|10|15|20)|gradient-to-\w+|muted|accent)$/) && has(k, /^(flex|grid|inline-flex)$/) && next && !next.close && /^(svg|i)$|^[A-Z]|\./.test(next.name);
      });
      const repeated = tiles.length >= 2 || (tiles.length === 1 && /\.map\(|v-for=|\{#each/.test(c.text));
      return [...css, ...(repeated ? [{ line: tiles[0].line, match: `${tiles.length === 1 ? "in a list" : `${tiles.length} tiles`}: ${tiles[0].raw}` }] : [])];
    } },
  { id: "accent-word", level: "warn", look: "new", what: "One or two words of a heading set in another color or style", fix: "Set the whole heading in one style and let the wording carry the stress",
    find: (c) => [...c.markup.matchAll(/<h([1-3])\b[^>]*>([\s\S]{1,600}?)<\/h\1>/gi)].filter((m) => [...m[2].matchAll(/<(span|em|i|mark|strong|b)\b([^>]*)>([^<>]{2,60})<\/\1>/gi)].some((s) => {
      const word = s[3].trim(), rest = textOnly(m[2].replace(s[0], " "));
      if (!word || /[{}]/.test(word) || word.split(/\s+/).length > 4 || rest.split(/\s+/).filter(Boolean).length < 2 || /sr-only|visually-hidden|aria-hidden/.test(s[2])) return false;
      return /^(em|i|mark)$/i.test(s[1]) || /accent|highlight|gradient|primary|brand|italic|color\s*:|\btext-(?!xs|sm|base|lg|\dxl|xl|left|center|right|balance|pretty|nowrap)/.test(s[2]);
    })).map((m) => ({ line: c.lineOf(m.index), match: textOnly(m[2]) })) },
  { id: "decorative-number", level: "warn", look: "new", what: "01, 02, 03 set over items that are not steps", fix: "Remove the numbers. Real steps keep theirs, in an ordered list",
    find: (c) => {
      const flat = c.markup.replace(/<(ol|table|time|select)\b[\s\S]*?<\/\1>/gi, (s) => s.replace(/[^\n]/g, " "));
      const hits = [...flat.matchAll(/>\s*0([1-9])\s*[./)]?\s*<|\b(?:num|number|no|index|step|id|label)\s*:\s*["']0([1-9])["']/gi)];
      const seen = new Set(hits.map((h) => h[1] || h[2]));
      return ["1", "2", "3"].every((n) => seen.has(n)) ? [{ line: c.lineOf(hits[0].index), match: [...seen].sort().map((n) => `0${n}`).join(", ") }] : [];
    } },
  { id: "static-badge", level: "warn", look: "new", what: "New, Beta or Popular badge written into the markup", fix: "Remove it, or tie it to something that turns it off",
    find: (c) => [...c.markup.matchAll(/<(span|div|p|sup|small|Badge|Chip|Tag)\b([^>]*)>\s*(?:[^\w<\s]{1,3}\s*)?(New|Beta|Hot|Popular|Most popular|Best value|AI[- ]powered|Coming soon)\b[^\w<]{0,4}<\/\1>/gi)]
      .filter((m) => (/^[A-Z]/.test(m[1]) || /badge|pill|chip|tag|label|ribbon|rounded-full/i.test(m[2])) && !/(&&|\?)\s*\(?\s*$/.test(c.markup.slice(Math.max(0, m.index - 40), m.index)) && !/v-if|\*ngIf|x-show/.test(m[2]))
      .map((m) => ({ line: c.lineOf(m.index), match: textOnly(m[0]) })) },
  { id: "default-accent", level: "warn", look: "old", what: "Accent color is the stock indigo or violet", fix: "Take the accent from the product, its material or its brand. If violet is the brand, declare it in .unslop/scan.json",
    find: (c) => {
      const tokens = c.rules.flatMap((r) => r.decls).filter((d) => ACCENT_TOKEN.test(d.prop)).filter((d) => {
        const rgb = colorOf(follow(d.value, c.vars));
        if (!rgb || c.isBrand(rgb)) return false;
        const { h, s, l } = hsl(rgb);
        return h >= 238 && h <= 295 && s > 0.45 && l > 0.3 && l < 0.8;
      }).slice(0, 1).map((d) => ({ line: d.line, match: `${d.prop}: ${d.value}` }));
      const uses = c.tags.filter((t) => !t.close && has(t.classes, TAILWIND_VIOLET));
      const n = uses.reduce((a, t) => a + t.classes.filter((k) => TAILWIND_VIOLET.test(k)).length, 0);
      return [...tokens, ...(n >= 4 && !c.config.violetOk ? [{ line: uses[0].line, match: `${n} indigo, violet or purple utilities` }] : [])];
    } },
  { id: "stock-palette", level: "warn", look: "new", what: "Cream page with a terracotta accent, the palette many generated pages now share", fix: "Keep it only if the subject calls for it. Otherwise take both colors from the product",
    find: (c) => {
      const page = c.page && hsl(c.page.rgb), accent = c.rules.flatMap((r) => r.decls).find((d) => ACCENT_TOKEN.test(d.prop) && colorOf(follow(d.value, c.vars)));
      if (!page || !accent) return [];
      const rgb = colorOf(follow(accent.value, c.vars)), a = hsl(rgb);
      return page.h >= 28 && page.h <= 58 && page.s >= 0.12 && page.l >= 0.9 && page.l < 0.985 && a.h >= 6 && a.h <= 26 && a.s > 0.35 && a.l > 0.3 && a.l < 0.7 && !c.isBrand(rgb) ? [{ line: accent.line, match: `${c.page.from} with ${accent.prop}: ${accent.value}` }] : [];
    } },
  { id: "default-font", level: "warn", look: "new", what: "Inter, Geist or Space Grotesk is the only typeface", fix: "Choose a face for the tone of this product, or use the system stack and save the download",
    find: (c) => {
      const named = [];
      for (const r of c.rules) for (const d of r.decls) if (d.prop === "font-family" || /^--(font|ff)(-|$)/.test(d.prop)) for (const f of follow(d.value, c.vars).split(",")) named.push([f.replace(/["']/g, "").trim().toLowerCase(), d.line, d.value]);
      for (const m of c.text.matchAll(/import\s*\{([^}]*)\}\s*from\s*["'](?:next\/font\/google|geist\/font[\w/]*)["']/g)) for (const f of m[1].split(",")) named.push([f.replace(/_/g, " ").replace(/\s+as\s.*/, "").trim().toLowerCase(), c.lineOf(m.index), m[0]]);
      const own = named.filter(([f]) => f && !GENERIC.test(f) && !/mono|\(|\)/.test(f));
      const faces = new Set(own.map(([f]) => f));
      return faces.size && [...faces].every((f) => STOCK_FONTS.has(f) && !c.config.fonts.includes(f)) ? [{ line: own[0][1], match: own[0][2] }] : [];
    } },
  { id: "sparkle-icon", level: "warn", look: "old", what: "Sparkle or wand icon standing for an AI feature", fix: "Name what the feature does, in words",
    find: (c) => [...c.markup.matchAll(/<(?:Sparkles?|WandSparkles|Wand2|SparklesIcon)\b|(?:data-lucide|name|icon)=["'][^"']*\b(?:sparkles?|magic-wand)\b[^"']*["']|\bfa-(?:wand-magic(?:-sparkles)?|sparkles)\b/g)].map((m) => ({ line: c.lineOf(m.index), match: m[0] })) },
  { id: "stock-icons", level: "warn", look: "old", what: "The usual feature icons: bolt, rocket, shield, rising arrow", fix: "Use an icon only where it tells items apart. Otherwise show the feature itself or let the words stand",
    find: (c) => {
      if (!/lucide|heroicons|feather/i.test(c.text)) return [];
      const kebab = (n) => n.replace(/(?<!^)([A-Z]|\d+)/g, "-$1").toLowerCase();
      const used = STOCK_ICONS.filter((n) => new RegExp(`<${n}\\b|\\bicon\\s*:\\s*(?:<\\s*)?${n}\\b|data-lucide=["']${kebab(n)}["']`).test(c.markup));
      if (used.length < 3) return [];
      const at = c.markup.search(new RegExp(`<${used[0]}\\b|\\bicon\\s*:\\s*(?:<\\s*)?${used[0]}\\b|data-lucide=["']${kebab(used[0])}["']`));
      return [{ line: c.lineOf(at), match: used.join(", ") }];
    } },
  { id: "card-kit", level: "warn", look: "new", what: "The same rounded, bordered card around five or more things", fix: "Group by space first. Frame only what is lifted, picked up or compared, and give the lead item its own form",
    find: (c) => {
      const recipes = new Map();
      for (const t of c.tags) {
        if (t.close) continue;
        const radius = t.classes.find((k) => /^rounded-(lg|xl|2xl|3xl)$/.test(k)), edge = t.classes.filter((k) => /^(border|shadow|shadow-(sm|md|lg|xl))$/.test(k)).sort().join(" ");
        if (!radius || !edge || !has(t.classes, /^p[xy]?-([4-9]|1\d)$/) || /^(button|a|input|textarea|select|img)$/i.test(t.name)) continue;
        const key = `${radius} ${edge}`;
        recipes.set(key, [...(recipes.get(key) || []), t]);
      }
      return [...recipes].filter(([, list]) => list.length >= 5).map(([key, list]) => ({ line: list[0].line, match: `${list.length} x ${key}` }));
    } },
  { id: "nested-cards", level: "warn", look: "new", what: "Card inside a card", fix: "Remove the inner frame and group with space, a heading or one hairline",
    find: (c) => {
      const framed = new Set(c.rules.filter((r) => /^\.[\w-]+$/.test(r.selector) && !/btn|button|chip|badge|input|field|modal|dialog|toast|alert|pill|tag|page|app|shell|wrap|window|frame|phone|device|menu|tooltip/i.test(r.selector)).filter((r) => {
        const d = read(r, c.vars), pad = pxOf((d.padding || "").split(/\s+/)[0]), radius = pxOf((d["border-radius"] || "").split(/\s+/)[0]);
        return radius >= 6 && pad >= 12 && ((d.border && !/^(0|none)/.test(d.border)) || (d["box-shadow"] && d["box-shadow"] !== "none"));
      }).map((r) => r.selector.slice(1)));
      const isCard = (t) => t.name === "Card" || (/^(div|section|article|aside|li)$/i.test(t.name) && (t.classes.some((k) => framed.has(k)) || (has(t.classes, /^rounded-(lg|xl|2xl|3xl)$/) && has(t.classes, /^(border|shadow|shadow-(sm|md|lg|xl|2xl))$/) && has(t.classes, /^p[xy]?-([3-9]|1\d)$/))));
      const stack = [], hits = [];
      for (const t of c.tags) {
        if (t.self) continue;
        if (t.close) {
          const i = stack.map((s) => s.name).lastIndexOf(t.name);
          if (i > -1) stack.length = i;
          continue;
        }
        const card = isCard(t);
        if (card && stack.some((s) => s.card)) hits.push({ line: t.line, match: t.raw });
        stack.push({ name: t.name, card });
      }
      return hits.length ? [{ line: hits[0].line, match: `${hits.length > 1 ? `${hits.length} times: ` : ""}${hits[0].match}` }] : [];
    } },
  { id: "entrance-everywhere", level: "warn", look: "old", what: "Every section fades or slides in as it scrolls into view", fix: "Show the content at once. Keep one entrance at most, on the first screen",
    find: (c) => {
      const hits = [...c.markup.matchAll(/\bwhileInView\b|\bdata-aos=|\bdata-(?:reveal|animate|scroll-reveal)\b|class(?:Name)?=["'][^"']*\b(?:reveal|fade-up|fade-in-up|animate-on-scroll|scroll-reveal|animate-fade-in(?:-up)?)\b/g)];
      return hits.length >= 4 ? [{ line: c.lineOf(hits[0].index), match: `${hits.length} scroll entrances` }] : [];
    } },
  { id: "count-up", level: "warn", look: "old", what: "Figure that counts up from zero on load", fix: "Show the number. Animate it only when it changes while someone watches",
    find: (c) => [...c.text.matchAll(/<CountUp\b|\buseCountUp\s*\(|\bcountUp\s*\(|\bnew CountUp\b|\bdata-count(?:-?up|-?to)?=["']\d/g)].slice(0, 1).map((m) => ({ line: c.lineOf(m.index), match: m[0] })) },
  { id: "animate-layout", level: "warn", look: "craft", what: "Transition on size, position or spacing, which lays the page out again on every frame", fix: "Animate transform or opacity, or let the change happen at once",
    find: (c) => [
      ...c.rules.filter((r) => !/progress|meter|\bbar\b|fill|track/i.test(r.selector)).flatMap((r) => r.decls.filter((d) => /^transition(-property)?$/.test(d.prop) && d.value.split(/,(?![^(]*\))/).some((p) => /^\s*(width|height|top|left|right|bottom|margin[\w-]*|padding[\w-]*|font-size)\b/.test(p))).map((d) => ({ line: d.line, match: `${d.prop}: ${d.value}` }))),
      ...c.tags.filter((t) => !t.close && has(t.classes, /^transition-\[(width|height|top|left|right|bottom|margin|padding)/)).map((t) => ({ line: t.line, match: t.raw })),
    ] },
  { id: "low-contrast", level: "warn", look: "craft", what: "Text under 4.5 to 1 on its own background", fix: "Darken or lighten the text until it passes. Measure it, do not judge it by eye",
    find: (c) => [
      ...c.rules.filter((r) => !/disabled|placeholder|::(before|after|selection)|icon|\bic\b|\bico\b|svg|dot|swatch/i.test(r.selector)).flatMap((r) => {
        const d = read(r, c.vars), fg = colorOf(d.color || ""), bg = colorOf(background(d) || "");
        if (!fg || !bg) return [];
        const size = pxOf(d["font-size"] || ""), ratio = contrast(fg, bg);
        return ratio < (size >= 24 ? 3 : 4.5) && ratio > 1.05 ? [{ line: r.line, match: `${r.selector} ${ratio.toFixed(2)} to 1` }] : [];
      }),
      ...c.tags.filter((t) => !t.close && has(t.classes, /^bg-(white|(gray|slate|zinc|neutral|stone)-(50|100))$/) && has(t.classes, /^text-(gray|slate|zinc|neutral|stone)-(300|400)$/)).map((t) => ({ line: t.line, match: t.raw })),
    ] },
  { id: "faint-text", level: "warn", look: "craft", what: "Muted text color too light for the page behind it", fix: "Move the muted step until it reaches 4.5 to 1 on the page color",
    find: (c) => {
      if (!c.page) return [];
      const used = new Set(c.rules.flatMap((r) => r.decls).filter((d) => d.prop === "color").flatMap((d) => [...d.value.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1])));
      return [...c.own].filter(([name]) => used.has(name) && /muted|faint|subtle|tertiary|secondary|dim|(?:ink|text|fg)-(?:\d|soft|light)/.test(name) && !/bg|on-|side|panel|inverse|nav|dark|border|line|foreground/.test(name)).flatMap(([name, d]) => {
        const rgb = colorOf(follow(d.value, c.vars));
        const ratio = rgb ? contrast(rgb, c.page.rgb) : 21;
        return ratio < 4.5 ? [{ line: d.line, match: `${name}: ${d.value} is ${ratio.toFixed(2)} to 1 on ${c.page.from}` }] : [];
      });
    } },
];

// The page color: the background of body or html, or a token named for it.
export function pageColor(rules, vars) {
  for (const r of rules) {
    if (!/^(html|body|html\s*,\s*body|:root)$/.test(r.selector) || r.dark) continue;
    const d = {};
    for (const x of r.decls) d[x.prop] = x.value;
    const rgb = colorOf(follow(background(d) || "", vars));
    if (rgb) return { rgb, from: `background ${follow(background(d), vars)}` };
  }
  for (const name of ["--bg", "--background", "--page", "--paper", "--color-bg", "--color-background", "--surface-0"]) {
    const rgb = vars.has(name) ? colorOf(follow(vars.get(name).value, vars)) : null;
    if (rgb) return { rgb, from: `${name} ${vars.get(name).value}` };
  }
  return null;
}
// First definition of each custom property outside a dark theme.
export function varsOf(rules) {
  const vars = new Map();
  for (const r of rules) if (!r.dark && !isDark(r.selector)) for (const d of r.decls) if (d.prop.startsWith("--") && !vars.has(d.prop)) vars.set(d.prop, { value: d.value, line: d.line });
  return vars;
}
// Where dark-theme media blocks start and end, so their rules are not mixed with the light ones.
export function darkRanges(css) {
  const ranges = [];
  for (const m of css.matchAll(/@media[^{]*prefers-color-scheme\s*:\s*dark[^{]*\{/g)) {
    let depth = 1, i = m.index + m[0].length;
    for (; i < css.length && depth; i++) depth += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
    ranges.push([m.index, i]);
  }
  return ranges;
}
