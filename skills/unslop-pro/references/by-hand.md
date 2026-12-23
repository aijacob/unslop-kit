# When the scanner cannot run

Use this only when there is no shell, no Node 20 or newer, or the command was refused. It covers the most damaging checks with a search tool. It is slower and finds less, so the report starts with `Scanner: not run` and the reason, and says that these searches were done instead.

If you do have a shell and only Node is missing, tell the user once: installing Node 20 or newer gives them all 52 checks.

## Search for these

Run each pattern as a case-insensitive regular expression over the CSS, markup and component files, leaving out `node_modules` and build output. Every hit is a line to open and judge. Each row is the check, its level, then the pattern.

```
gradient-text      block  background-clip:\s*text|bg-clip-text
glow               block  (box|text)-shadow:[^;]*0 0 [2-9][0-9]|shadow-(purple|violet|indigo|blue|pink)-[0-9]
transition-all     block  transition(-property)?:\s*all|transition-all
hover-jump         block  hover:(scale-1|-translate-y-)|scale\(1\.(0[3-9]|[1-9])
focus-removed      block  outline:\s*(none|0)|outline-none
div-button         block  <(div|span)[^>]*onclick
placeholder-image  block  placehold|picsum\.photos|dummyimage|source\.unsplash
hue-gradient       warn   linear-gradient|bg-gradient-to-
default-accent     warn   (bg|text|from|to)-(indigo|violet|purple)-[0-9]|#(6366f1|4f46e5|7c3aed|8b5cf6)
edge-stripe        warn   border-(left|right):\s*[3-9]px solid|border-[lr]-(4|8)
tracked-caps       warn   text-transform:\s*uppercase|uppercase[^"]*tracking-wide
heavy-weight       warn   font-weight:\s*[89]00|font-(extrabold|black)
tiny-text          warn   font-size:\s*(9|10|11)(\.[0-9]+)?px|text-\[(9|10|11)px\]
sparkle-icon       warn   <Sparkles|<Wand|fa-(sparkles|wand)
endless-motion     warn   animation:[^;]*infinite|animate-(pulse|ping|bounce)
```

For `focus-removed`, a hit is only a fault when no `:focus-visible` style takes its place.

## Then check for what is missing

Each of these is a search that should find something. Nothing found is the finding.

- `prefers-reduced-motion`, when anything on the page moves
- `:focus-visible`, on any page with controls
- `:active`, when there are hover styles
- `color-scheme`, when there is a dark theme

## Then measure by reading

- Take the page color and each muted text color from the tokens. Work out the contrast with a tool, or list it under Not checked. Do not guess a ratio.
- Count the font sizes, corner radii and one-off spacing values. More than 8 sizes or 5 radii is a finding.

Go on with the catalog in [tells.md](tells.md) as usual.
