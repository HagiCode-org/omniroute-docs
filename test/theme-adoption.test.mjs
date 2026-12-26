import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { THEME_CLASS_SYNC_SCRIPT } from "../src/lib/theme-class-sync.mjs"

const siteCss = await readFile(new URL("../src/styles/site.css", import.meta.url), "utf8")
const fallbackCss = await readFile(new URL("../src/components/EnglishFallbackMarkdownContent.astro", import.meta.url), "utf8")
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"))
const astroConfig = await readFile(new URL("../astro.config.mjs", import.meta.url), "utf8")

const COLOUR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\boklab\(/

test("@hagicode/ui is pinned exactly and its theme is imported before the site rules", () => {
  assert.equal(packageJson.dependencies["@hagicode/ui"], "0.19.0")
  assert.equal(packageJson.dependencies.react, undefined)
  assert.equal(packageJson.dependencies["react-dom"], undefined)
  assert.ok(siteCss.trimStart().startsWith('@import "@hagicode/ui/theme.css";'))
})

test("site stylesheets and the callout component hold no hardcoded colour or shadow values", () => {
  assert.equal(COLOUR_LITERAL.test(siteCss), false)
  assert.equal(COLOUR_LITERAL.test(fallbackCss), false)
  assert.equal(/box-shadow\s*:/.test(siteCss), false)
})

test("brand overrides are set for light (:root) and dark (:root.dark), scoped to the forest preset", () => {
  for (const token of ["--primary", "--primary-foreground", "--primary-text", "--ring"]) {
    assert.match(siteCss, new RegExp(`:root\\[data-hagilight-theme="forest"\\][^{]*\\{[^}]*${token}:`), `${token} in forest light`)
    assert.match(siteCss, new RegExp(`:root\\.dark\\[data-hagilight-theme="forest"\\][^{]*\\{[^}]*${token}:`), `${token} in forest dark`)
  }
})

test("every rule that sets a brand, link, radius or neutral token is scoped to the forest preset", () => {
  const blocks = [...siteCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  for (const [, selector, body] of blocks) {
    if (/--(primary|primary-text|primary-foreground|ring|sl-color-text-accent|sl-radius-[a-z]+|sl-color-(white|gray-[1-7]|bg(-[a-z-]+)?))\s*:/.test(body)) {
      assert.match(selector, /data-hagilight-theme="forest"/, `unscoped token block: ${selector.trim()}`)
    }
  }
})

test("link and accent text follow --primary-text in both modes", () => {
  assert.match(siteCss, /--sl-color-text-accent:\s*var\(--primary-text\)/)
  assert.match(siteCss, /--primary-text:\s*var\(--sl-color-accent-high\)/)
})

test("Starlight neutrals map to theme.css roles, at a specificity above forest's own grey ramp", () => {
  assert.match(siteCss, /:root:root\[data-hagilight-theme="forest"\]\[data-theme\]\s*\{/)
  assert.match(siteCss, /--sl-color-gray-5:\s*var\(--border\)/)
  assert.match(siteCss, /--sl-color-gray-6:\s*var\(--muted\)/)
  assert.match(siteCss, /--sl-color-gray-7:\s*var\(--card\)/)
  assert.match(siteCss, /--sl-color-bg:\s*var\(--background\)/)
  assert.match(siteCss, /--sl-color-bg-inline-code:\s*var\(--card\)/)
  assert.doesNotMatch(siteCss, /--sl-color-black:/)
})

test("radii map to the theme radius, not to undefined Starlight tokens", () => {
  assert.match(siteCss, /--sl-radius-md:\s*var\(--radius\)/)
  assert.match(siteCss, /--sl-radius-sm:\s*var\(--radius\)/)
  assert.match(siteCss, /--ec-brdRad:\s*calc\(var\(--radius\)/)
})

test("the head script sets the dark class and keeps it in sync", () => {
  assert.match(THEME_CLASS_SYNC_SCRIPT, /classList\.toggle\('dark'/)
  assert.match(THEME_CLASS_SYNC_SCRIPT, /MutationObserver/)
  assert.match(THEME_CLASS_SYNC_SCRIPT, /attributeFilter: \['data-theme', 'class'\]/)
  assert.match(astroConfig, /head: \[\{ tag: "script", content: THEME_CLASS_SYNC_SCRIPT \}\]/)
})
