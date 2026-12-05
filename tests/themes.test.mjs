import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const schema = JSON.parse(readFileSync(join(root, 'schema', 'zed-theme-v0.2.0.json'), 'utf8'))
const palette = JSON.parse(readFileSync(join(root, 'palette', 'palette.json'), 'utf8'))
const manifest = readFileSync(join(root, 'extension.toml'), 'utf8')

const FLAVORS = ['latte', 'frappe', 'macchiato', 'mocha']
const GLASS = ['Clear', 'Standard', 'Frosted']
const MODES = ['Mica', 'Compat']
const VARIANTS = ['Solid', ...GLASS.flatMap((p) => MODES.map((m) => `${p} ${m}`))]
const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i

// Keys Zed reads that the published v0.2.0 schema predates (the official
// Catppuccin port ships the same ones).
const EXTRA_KEYS = new Set([
  'debugger.accent',
  'editor.debugger_active_line.background',
  'minimap.thumb.active_background',
  'minimap.thumb.background',
  'minimap.thumb.border',
  'minimap.thumb.hover_background',
  'panel.overlay_background',
  'scrollbar.thumb.active_background',
  'search.active_match_background',
])
const EXTRA_PREFIXES = ['version_control.', 'vim.']

const knownStyleKeys = new Set(Object.keys(schema.definitions.ThemeStyleContent.properties))
const isKnownKey = (k) => knownStyleKeys.has(k) || EXTRA_KEYS.has(k) || EXTRA_PREFIXES.some((p) => k.startsWith(p))

const load = (flavor) => JSON.parse(readFileSync(join(root, 'themes', `catppuccin-glass-${flavor}.json`), 'utf8'))
const byName = (family, variant) => family.themes.find((t) => t.name.endsWith(`(${variant})`)).style
const alphaOf = (hex) => (hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1)

const SURFACES = [
  'background',
  'editor.background',
  'editor.gutter.background',
  'panel.background',
  'surface.background',
  'tab_bar.background',
  'tab.active_background',
  'tab.inactive_background',
  'toolbar.background',
  'status_bar.background',
  'title_bar.background',
  'terminal.background',
  'elevated_surface.background',
]

test('the themes directory holds exactly the four flavor files', () => {
  const files = readdirSync(join(root, 'themes')).sort()
  assert.deepEqual(files, FLAVORS.map((f) => `catppuccin-glass-${f}.json`).sort())
})

for (const flavor of FLAVORS) {
  const family = load(flavor)
  const dark = palette[flavor].dark

  test(`${flavor}: family shape matches the Zed schema`, () => {
    for (const key of schema.required) assert.ok(key in family, `family missing ${key}`)
    assert.equal(family.$schema, 'https://zed.dev/schema/themes/v0.2.0.json')
    assert.equal(family.themes.length, VARIANTS.length)
    assert.deepEqual(
      family.themes.map((t) => t.name),
      VARIANTS.map((p) => `Catppuccin Glass ${palette[flavor].name} (${p})`),
    )
  })

  test(`${flavor}: every schema style key is defined and no unknown keys`, () => {
    for (const theme of family.themes) {
      for (const key of knownStyleKeys) assert.ok(key in theme.style, `${theme.name} missing ${key}`)
      for (const key of Object.keys(theme.style)) assert.ok(isKnownKey(key), `${theme.name} has unknown key ${key}`)
    }
  })

  test(`${flavor}: appearance matches the flavor`, () => {
    for (const theme of family.themes) assert.equal(theme.appearance, dark ? 'dark' : 'light')
  })

  test(`${flavor}: all colors are valid hex`, () => {
    for (const theme of family.themes) {
      const check = (value, where) => {
        if (typeof value === 'string') assert.match(value, HEX, `${theme.name} ${where}: ${value}`)
      }
      for (const [key, value] of Object.entries(theme.style)) {
        if (['syntax', 'players', 'accents', 'background.appearance'].includes(key)) continue
        check(value, key)
      }
      theme.style.accents.forEach((c, i) => check(c, `accents[${i}]`))
      theme.style.players.forEach((p, i) => {
        for (const k of ['cursor', 'selection', 'background']) check(p[k], `players[${i}].${k}`)
      })
      for (const [name, entry] of Object.entries(theme.style.syntax)) check(entry.color, `syntax.${name}`)
    }
  })

  test(`${flavor}: syntax entries follow HighlightStyleContent`, () => {
    const allowed = new Set(Object.keys(schema.definitions.HighlightStyleContent.properties))
    const weights = schema.definitions.HighlightStyleContent.properties.font_weight.anyOf[0].enum
    for (const theme of family.themes) {
      for (const [name, entry] of Object.entries(theme.style.syntax)) {
        for (const k of Object.keys(entry)) assert.ok(allowed.has(k), `${theme.name} syntax.${name}.${k}`)
        assert.ok(entry.font_style === null || ['normal', 'italic', 'oblique'].includes(entry.font_style))
        assert.ok(entry.font_weight === null || weights.includes(entry.font_weight))
      }
    }
  })

  test(`${flavor}: solid theme is fully opaque`, () => {
    const solid = family.themes[0].style
    assert.equal(solid['background.appearance'], 'opaque')
    for (const key of SURFACES) assert.equal(alphaOf(solid[key]), 1, `solid ${key} must be opaque`)
  })

  test(`${flavor}: glass themes are blurred and translucent`, () => {
    for (const theme of family.themes.slice(1)) {
      assert.equal(theme.style['background.appearance'], 'blurred', theme.name)
      for (const key of SURFACES) assert.ok(alphaOf(theme.style[key]) < 1, `${theme.name} ${key} must be translucent`)
    }
  })

  for (const mode of MODES) {
    test(`${flavor}: ${mode} opacity grows Clear < Standard < Frosted`, () => {
      const [clear, standard, frosted] = GLASS.map((p) => byName(family, `${p} ${mode}`))
      for (const key of SURFACES) {
        assert.ok(alphaOf(clear[key]) < alphaOf(standard[key]), `${key} clear < standard`)
        assert.ok(alphaOf(standard[key]) < alphaOf(frosted[key]), `${key} standard < frosted`)
      }
    })
  }

  for (const preset of GLASS) {
    test(`${flavor}: ${preset} Mica differs from Compat by material`, () => {
      const mica = byName(family, `${preset} Mica`)
      const compat = byName(family, `${preset} Compat`)
      // raised cards: more opaque panes, more see-through ground
      assert.ok(alphaOf(mica['editor.background']) > alphaOf(compat['editor.background']), 'mica editor is a denser card')
      assert.ok(alphaOf(mica['panel.background']) > alphaOf(compat['panel.background']), 'mica panel is a denser card')
      assert.ok(alphaOf(mica.background) < alphaOf(compat.background), 'mica ground is more see-through')
      // rim borders are text-coloured in Mica, palette-coloured in Compat
      assert.equal(mica.border.slice(0, 7), palette[flavor].colors.text.hex)
      assert.equal(compat.border.slice(0, 7), palette[flavor].colors.surface0.hex)
      assert.equal(mica['pane_group.border'], mica.border)
      // raised hover
      assert.ok(alphaOf(mica['ghost_element.hover']) > alphaOf(compat['ghost_element.hover']), 'mica hover is stronger')
    })
  }

  test(`${flavor}: text, icons and syntax stay opaque on glass`, () => {
    for (const theme of family.themes) {
      for (const key of ['text', 'text.muted', 'text.accent', 'editor.foreground', 'icon', 'terminal.foreground']) {
        assert.equal(alphaOf(theme.style[key]), 1, `${theme.name} ${key}`)
      }
      for (const [name, entry] of Object.entries(theme.style.syntax)) {
        assert.equal(alphaOf(entry.color), 1, `${theme.name} syntax.${name}`)
      }
    }
  })

  test(`${flavor}: palette colors are used verbatim`, () => {
    const c = palette[flavor].colors
    const style = family.themes[0].style
    assert.equal(style.text, c.text.hex)
    assert.equal(style['editor.background'], c.base.hex)
    assert.equal(style['border.focused'], c.lavender.hex)
    assert.equal(style['text.accent'], c.mauve.hex)
    assert.equal(style.syntax.keyword.color, c.mauve.hex)
    assert.equal(style.syntax.string.color, c.green.hex)
    assert.equal(style['terminal.ansi.red'], palette[flavor].ansiColors.red.normal.hex)
    assert.equal(style['terminal.ansi.bright_red'], palette[flavor].ansiColors.red.bright.hex)
  })

  test(`${flavor}: players and accents are populated`, () => {
    for (const theme of family.themes) {
      assert.equal(theme.style.players.length, 8)
      assert.equal(theme.style.accents.length, 7)
    }
  })
}

test('extension.toml follows the publishing rules', () => {
  const id = manifest.match(/^id = "([^"]+)"/m)[1]
  assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, 'id must be kebab-case')
  assert.ok(!/zed|extension/.test(id), 'id must not contain "zed" or "extension"')
  assert.ok(id.endsWith('-theme'), 'theme extension id should end in -theme')
  assert.match(manifest, /^schema_version = 1$/m)
  assert.match(manifest, /^version = "\d+\.\d+\.\d+"$/m)
})

test('generator output is reproducible and committed themes are up to date', async () => {
  const { buildFamily } = await import('../scripts/gen-themes.mjs')
  for (const flavor of FLAVORS) {
    assert.deepEqual(load(flavor), JSON.parse(JSON.stringify(buildFamily(flavor))), `${flavor} is stale; run npm run gen`)
  }
})

test('README examples stay valid against the generated themes', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  const names = new Set(FLAVORS.flatMap((f) => load(f).themes.map((t) => t.name)))
  const blocks = [...readme.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]))
  assert.ok(blocks.length > 0, 'README should contain JSON examples')
  for (const block of blocks) {
    for (const [name, overrides] of Object.entries(block.theme_overrides ?? {})) {
      assert.ok(names.has(name), `unknown theme in theme_overrides: ${name}`)
      for (const key of Object.keys(overrides)) assert.ok(isKnownKey(key) || key === 'background.appearance', `unknown key ${key}`)
    }
    const theme = block.theme
    for (const name of typeof theme === 'string' ? [theme] : [theme?.light, theme?.dark].filter(Boolean)) {
      assert.ok(names.has(name), `unknown theme in theme setting: ${name}`)
    }
  }
})

test('README alpha cheat sheet matches the hex values', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  const hex = readme.match(/\| Hex \|(.*)\|/)[1].split('|').map((x) => x.trim().replace(/`/g, ''))
  assert.equal(hex.length, 10)
  hex.forEach((h, i) => {
    const exact = (i + 1) * 25.5
    assert.ok(Math.abs(parseInt(h, 16) - exact) <= 1, `${(i + 1) * 10}% should be about ${Math.round(exact)}, got ${h}`)
  })
})

test('README flavor table matches the palette', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  for (const flavor of FLAVORS) {
    for (const role of ['base', 'mantle', 'crust']) {
      assert.ok(readme.includes(`\`${palette[flavor].colors[role].hex}\``), `${flavor} ${role} missing from README`)
    }
  }
})
