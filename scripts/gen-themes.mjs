// Generates themes/catppuccin-glass-<flavor>.json from palette/palette.json.
// Run from the repo root: node scripts/gen-themes.mjs
//
// Each flavor file is a Zed theme family with seven themes:
//   Solid                opaque, a faithful Catppuccin port
//   Clear/Standard/Frosted x Mica/Compat   glass (DSH presets x DSH modes)
//
// Glass themes set `background.appearance: "blurred"` and give every surface
// colour an alpha channel. Text, icons and syntax colours always stay opaque.
//
// Zed themes are colour-only, so the DSH layout difference between modes is
// expressed through material:
//   Mica    panes read as raised frosted cards: visible rim borders, a more
//           see-through ground between them, brighter hover states.
//   Compat  one uniform frosted sheet: stock-subtle borders, ground matches
//           the panels, nothing raised.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const palette = JSON.parse(readFileSync(join(root, 'palette', 'palette.json'), 'utf8'))

const FLAVORS = ['latte', 'frappe', 'macchiato', 'mocha']
const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']

/**
 * Surface opacity per glass preset. `frost` mirrors the DSH plugin's frost
 * slider (8 / 20 / 45); opacity is what frost means in Zed, because the blur
 * radius itself is fixed by the OS.
 */
export const GLASS_PRESETS = {
  clear: { label: 'Clear', frost: 8, editor: 0.4, panel: 0.32, chrome: 0.28, window: 0.22, elevated: 0.78, border: 0.45 },
  standard: { label: 'Standard', frost: 20, editor: 0.6, panel: 0.5, chrome: 0.44, window: 0.36, elevated: 0.85, border: 0.6 },
  frosted: { label: 'Frosted', frost: 45, editor: 0.8, panel: 0.7, chrome: 0.62, window: 0.52, elevated: 0.9, border: 0.75 },
}

/**
 * Mode deltas, added to the preset opacity per layer. Mica lifts the cards
 * and drops the ground so the cards separate from it; Compat changes nothing.
 * `rim` / `rimSoft` are the Mica border opacities (text colour, as in DSH's
 * --dsh-glass-rim and --dsh-glass-rim-soft).
 */
export const GLASS_MODES = {
  mica: {
    label: 'Mica',
    delta: { editor: 0.08, panel: 0.08, chrome: 0.1, window: -0.12, elevated: 0.04 },
    rim: { dark: 0.24, light: 0.18 },
    rimSoft: { dark: 0.16, light: 0.12 },
    hover: 0.18,
  },
  compat: {
    label: 'Compat',
    delta: { editor: 0, panel: 0, chrome: 0, window: 0, elevated: 0 },
    rim: null,
    rimSoft: null,
    hover: 0.1,
  },
}

/** Light flavors need more tint, otherwise dark text sits on a pale smear. */
const LIGHT_BOOST = 0.08

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const byte = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')

const parseHex = (hex) => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const toHex = ([r, g, b]) => `#${byte(r)}${byte(g)}${byte(b)}`

/** Hex colour with an alpha channel (alpha 1 gives plain #rrggbb). */
const withAlpha = (hex, alpha) => {
  const base = hex.slice(0, 7)
  return alpha >= 1 ? base : `${base}${byte(alpha * 255)}`
}

const mix = (a, b, t) => {
  const pa = parseHex(a)
  const pb = parseHex(b)
  return toHex(pa.map((v, i) => v + (pb[i] - v) * t))
}

const rgbToHsl = ([r, g, b]) => {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [h / 6, s, l]
}

const hslToRgb = ([h, s, l]) => {
  if (s === 0) return [l * 255, l * 255, l * 255]
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const hue = (t) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  return [hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255]
}

/** Shift HSL lightness by `delta` (in 0..1 units, negative darkens). */
const shiftLightness = (hex, delta) => {
  const [h, s, l] = rgbToHsl(parseHex(hex))
  return toHex(hslToRgb([h, s, clamp(l + delta)]))
}

const syntaxEntry = (color, { italic = false, weight = null } = {}) => ({
  color,
  font_style: italic ? 'italic' : null,
  font_weight: weight,
})

function buildSyntax(c) {
  const e = syntaxEntry
  return {
    variable: e(c.text),
    'variable.builtin': e(c.red),
    'variable.parameter': e(c.maroon),
    'variable.member': e(c.blue),
    'variable.special': e(c.red, { italic: true }),
    constant: e(c.peach),
    'constant.builtin': e(c.peach),
    'constant.macro': e(c.rosewater),
    module: e(c.yellow, { italic: true }),
    label: e(c.sapphire),
    string: e(c.green),
    'string.documentation': e(c.teal),
    'string.regexp': e(c.pink),
    'string.escape': e(c.pink),
    'string.special': e(c.pink),
    'string.special.path': e(c.pink),
    'string.special.symbol': e(c.flamingo),
    'string.special.url': e(c.rosewater, { italic: true }),
    character: e(c.teal),
    'character.special': e(c.pink),
    boolean: e(c.peach),
    number: e(c.peach),
    'number.float': e(c.peach),
    tag: e(c.blue),
    'tag.attribute': e(c.yellow, { italic: true }),
    'tag.delimiter': e(c.teal),
    type: e(c.yellow),
    'type.builtin': e(c.mauve, { italic: true }),
    'type.definition': e(c.yellow),
    'type.interface': e(c.yellow, { italic: true }),
    'type.super': e(c.yellow, { italic: true }),
    attribute: e(c.yellow),
    'selector.pseudo': e(c.yellow),
    property: e(c.lavender),
    function: e(c.blue),
    'function.builtin': e(c.red),
    'function.call': e(c.blue),
    'function.macro': e(c.rosewater),
    'function.method': e(c.blue),
    'function.method.call': e(c.blue),
    constructor: e(c.flamingo),
    operator: e(c.sky),
    keyword: e(c.mauve),
    'keyword.modifier': e(c.mauve),
    'keyword.type': e(c.mauve),
    'keyword.coroutine': e(c.mauve),
    'keyword.function': e(c.mauve),
    'keyword.operator': e(c.mauve),
    'keyword.import': e(c.mauve),
    'keyword.repeat': e(c.mauve),
    'keyword.return': e(c.mauve),
    'keyword.debug': e(c.mauve),
    'keyword.exception': e(c.mauve),
    'keyword.conditional': e(c.mauve),
    'keyword.conditional.ternary': e(c.mauve),
    'keyword.directive': e(c.pink),
    'keyword.directive.define': e(c.pink),
    'keyword.export': e(c.mauve),
    punctuation: e(c.overlay2),
    'punctuation.delimiter': e(c.overlay2),
    'punctuation.bracket': e(c.overlay2),
    'punctuation.special': e(c.pink),
    'punctuation.special.symbol': e(c.flamingo),
    'punctuation.list_marker': e(c.teal),
    comment: e(c.overlay2, { italic: true }),
    'comment.doc': e(c.overlay2, { italic: true }),
    'comment.documentation': e(c.overlay2, { italic: true }),
    'comment.info': e(c.teal, { italic: true }),
    'comment.error': e(c.red, { italic: true }),
    'comment.warning': e(c.yellow, { italic: true }),
    'comment.warn': e(c.yellow, { italic: true }),
    'comment.hint': e(c.blue, { italic: true }),
    'comment.todo': e(c.flamingo, { italic: true }),
    'comment.note': e(c.rosewater, { italic: true }),
    'diff.plus': e(c.green),
    'diff.minus': e(c.red),
    parameter: e(c.maroon),
    field: e(c.blue),
    namespace: e(c.yellow, { italic: true }),
    float: e(c.peach),
    symbol: e(c.flamingo),
    'string.regex': e(c.pink),
    'emphasis.strong': e(c.maroon, { weight: 700 }),
    emphasis: e(c.maroon, { italic: true }),
    embedded: e(c.maroon),
    'text.literal': e(c.green),
    concept: e(c.sapphire),
    enum: e(c.teal, { weight: 700 }),
    'function.decorator': e(c.peach),
    'type.class.definition': e(c.yellow, { weight: 700 }),
    hint: e(c.overlay1, { italic: true }),
    link_text: e(c.lavender),
    link_uri: e(c.blue, { italic: true }),
    parent: e(c.peach),
    predictive: e(c.overlay0),
    predoc: e(c.red),
    preproc: e(c.pink),
    primary: e(c.maroon),
    'tag.doctype': e(c.mauve),
    'string.doc': e(c.teal, { italic: true }),
    title: e(c.red, { weight: 800 }),
    variant: e(c.red),
  }
}

/**
 * Build one Zed theme style. `glass` is null for the solid theme, otherwise a
 * GLASS_PRESETS entry combined with a GLASS_MODES entry. Surface colours go
 * through `surface()`, which is the single place where translucency is decided.
 */
function buildStyle(flavorKey, glass, mode = null) {
  const flavor = palette[flavorKey]
  const dark = flavor.dark
  const c = Object.fromEntries(Object.entries(flavor.colors).map(([k, v]) => [k, v.hex]))
  const ansi = Object.fromEntries(
    ANSI.map((n) => [n, { normal: flavor.ansiColors[n].normal.hex, bright: flavor.ansiColors[n].bright.hex }]),
  )
  const accent = c.mauve
  const boost = dark ? 0 : LIGHT_BOOST
  const layerAlpha = (layer) => (glass ? clamp(glass[layer] + (mode?.delta[layer] ?? 0) + boost, 0.04, 0.98) : 1)
  const surface = (hex, layer) => withAlpha(hex, layerAlpha(layer))
  const tone = dark ? 'dark' : 'light'
  const rim = mode?.rim ? withAlpha(c.text, mode.rim[tone]) : null
  const rimSoft = mode?.rimSoft ? withAlpha(c.text, mode.rimSoft[tone]) : null
  const line = (hex, scale = 1) => (glass ? withAlpha(hex, clamp(glass.border * scale, 0, 1)) : hex)
  const hoverTint = glass ? mode.hover : null
  const over = (hex, opacity) => withAlpha(hex, opacity)
  const rainbow = [c.red, c.peach, c.yellow, c.green, c.sapphire, c.lavender, c.mauve]
  const crustText = c.crust

  const style = {
    accents: [...rainbow].reverse(),
    'vim.mode.text': crustText,
    'vim.normal.foreground': crustText,
    'vim.helix_normal.foreground': crustText,
    'vim.visual.foreground': crustText,
    'vim.helix_select.foreground': crustText,
    'vim.insert.foreground': crustText,
    'vim.visual_line.foreground': crustText,
    'vim.visual_block.foreground': crustText,
    'vim.replace.foreground': crustText,
    'vim.normal.background': c.rosewater,
    'vim.helix_normal.background': c.rosewater,
    'vim.visual.background': c.lavender,
    'vim.helix_select.background': c.lavender,
    'vim.insert.background': c.green,
    'vim.visual_line.background': c.lavender,
    'vim.visual_block.background': c.mauve,
    'vim.replace.background': c.maroon,

    'background.appearance': glass ? 'blurred' : 'opaque',
    border: rim ?? line(c.surface0),
    'border.variant': rimSoft ?? line(mix(c.base, accent, 0.08), 0.8),
    'border.focused': c.lavender,
    'border.selected': accent,
    'border.transparent': '#00000000',
    'border.disabled': line(c.overlay0),
    'elevated_surface.background': surface(c.mantle, 'elevated'),
    'surface.background': surface(c.mantle, 'panel'),
    background: surface(dark ? shiftLightness(c.mantle, 0.07) : shiftLightness(c.mantle, -0.05), 'window'),
    'element.background': surface(c.crust, 'panel'),
    'element.hover': glass ? over(mix(c.surface0, accent, hoverTint * 2), 0.7) : c.surface0,
    'element.active': over(c.surface2, 0.3),
    'element.selected': over(c.surface0, 0.3),
    'element.disabled': c.overlay0,
    'drop_target.background': over(c.surface0, 0.4),
    'ghost_element.background': '#00000000',
    'ghost_element.hover': glass ? over(accent, hoverTint) : over(c.surface1, 0.3),
    'ghost_element.active': over(c.surface2, 0.6),
    'ghost_element.selected': over(shiftLightness(c.surface2, dark ? 0.1 : -0.1), 0.4),
    'ghost_element.disabled': c.overlay0,
    text: c.text,
    'text.muted': c.subtext1,
    'text.placeholder': c.surface2,
    'text.disabled': c.overlay0,
    'text.accent': accent,
    icon: c.text,
    'icon.muted': c.overlay1,
    'icon.disabled': c.overlay0,
    'icon.placeholder': c.surface2,
    'icon.accent': accent,
    'status_bar.background': surface(c.crust, 'chrome'),
    'title_bar.background': surface(c.crust, 'chrome'),
    'title_bar.inactive_background': surface(shiftLightness(c.crust, 0.03), 'chrome'),
    'toolbar.background': surface(c.base, 'editor'),
    'tab_bar.background': surface(c.crust, 'chrome'),
    'tab.inactive_background': surface(shiftLightness(c.crust, -0.03), 'chrome'),
    'tab.active_background': surface(c.base, 'editor'),
    'search.match_background': over(c.teal, 0.3),
    'search.active_match_background': over(c.red, 0.3),
    'panel.background': surface(c.mantle, 'panel'),
    'panel.focused_border': c.text,
    'panel.indent_guide': over(c.surface0, 0.6),
    'panel.indent_guide_active': c.surface2,
    'panel.indent_guide_hover': accent,
    'panel.overlay_background': surface(c.mantle, 'elevated'),
    'pane.focused_border': c.text,
    'pane_group.border': rim ?? line(c.surface0),
    'scrollbar.thumb.background': over(c.surface2, 0.5),
    'scrollbar.thumb.hover_background': c.overlay0,
    'scrollbar.thumb.active_background': null,
    'scrollbar.thumb.border': null,
    'scrollbar.track.background': glass ? '#00000000' : c.crust,
    'scrollbar.track.border': over(c.text, 0.07),
    'minimap.thumb.background': over(accent, 0.2),
    'minimap.thumb.hover_background': over(accent, 0.4),
    'minimap.thumb.active_background': over(accent, 0.6),
    'minimap.thumb.border': null,
    'editor.foreground': c.text,
    'editor.background': surface(c.base, 'editor'),
    'editor.gutter.background': surface(c.base, 'editor'),
    'editor.subheader.background': surface(c.mantle, 'panel'),
    'editor.active_line.background': over(c.text, 0.07),
    'editor.highlighted_line.background': null,
    'editor.line_number': c.overlay1,
    'editor.active_line_number': accent,
    'editor.invisible': over(c.overlay2, 0.4),
    'editor.wrap_guide': c.surface2,
    'editor.active_wrap_guide': c.surface2,
    'editor.document_highlight.bracket_background': over(accent, 0.09),
    'editor.document_highlight.read_background': over(c.subtext0, 0.16),
    'editor.document_highlight.write_background': over(c.subtext0, 0.16),
    'editor.indent_guide': over(c.surface0, 0.6),
    'editor.indent_guide_active': c.surface2,

    'terminal.background': surface(c.base, 'editor'),
    'terminal.ansi.background': surface(c.base, 'editor'),
    'terminal.foreground': c.text,
    'terminal.dim_foreground': c.overlay1,
    'terminal.bright_foreground': c.text,
  }

  for (const name of ANSI) {
    style[`terminal.ansi.${name}`] = ansi[name].normal
    style[`terminal.ansi.bright_${name}`] = ansi[name].bright
    style[`terminal.ansi.dim_${name}`] = ansi[name].normal
  }

  Object.assign(style, {
    'link_text.hover': c.sky,
    conflict: c.peach,
    'conflict.border': c.peach,
    'conflict.background': over(c.peach, 0.15),
    created: c.green,
    'created.border': c.green,
    'created.background': over(c.green, 0.15),
    deleted: c.red,
    'deleted.border': c.red,
    'deleted.background': over(c.red, 0.15),
    hidden: c.overlay0,
    'hidden.border': c.overlay0,
    'hidden.background': surface(c.mantle, 'panel'),
    hint: c.surface2,
    'hint.border': c.surface2,
    'hint.background': surface(c.mantle, 'panel'),
    ignored: c.overlay0,
    'ignored.border': c.overlay0,
    'ignored.background': over(c.overlay0, 0.15),
    modified: c.yellow,
    'modified.border': c.yellow,
    'modified.background': over(c.yellow, 0.15),
    predictive: c.overlay0,
    'predictive.border': c.lavender,
    'predictive.background': surface(c.mantle, 'panel'),
    renamed: c.sapphire,
    'renamed.border': c.sapphire,
    'renamed.background': over(c.sapphire, 0.15),
    info: c.teal,
    'info.border': c.teal,
    'info.background': over(c.teal, 0.2),
    warning: c.yellow,
    'warning.border': c.yellow,
    'warning.background': over(c.yellow, 0.12),
    error: c.red,
    'error.border': c.red,
    'error.background': over(c.red, 0.12),
    success: c.green,
    'success.border': c.green,
    'success.background': over(c.green, 0.12),
    unreachable: c.red,
    'unreachable.border': c.red,
    'unreachable.background': over(c.red, 0.12),
  })

  const selection = dark ? 0.25 : 0.3
  style.players = [
    { cursor: c.rosewater, selection: over(c.overlay2, selection), background: c.rosewater },
    ...[...rainbow].reverse().map((color) => ({ cursor: color, selection: over(color, selection), background: color })),
  ]

  Object.assign(style, {
    'version_control.added': c.green,
    'version_control.deleted': c.red,
    'version_control.modified': c.yellow,
    'version_control.renamed': c.sapphire,
    'version_control.conflict': c.peach,
    'version_control.conflict_marker.ours': over(c.green, 0.2),
    'version_control.conflict_marker.theirs': over(c.blue, 0.2),
    'version_control.ignored': c.overlay0,
    'debugger.accent': c.red,
    'editor.debugger_active_line.background': over(c.peach, 0.07),
    syntax: buildSyntax(c),
  })

  return style
}

export function buildFamily(flavorKey) {
  const flavor = palette[flavorKey]
  const appearance = flavor.dark ? 'dark' : 'light'
  const themes = [{ name: `Catppuccin Glass ${flavor.name} (Solid)`, appearance, style: buildStyle(flavorKey, null) }]
  for (const preset of Object.values(GLASS_PRESETS)) {
    for (const mode of Object.values(GLASS_MODES)) {
      themes.push({
        name: `Catppuccin Glass ${flavor.name} (${preset.label} ${mode.label})`,
        appearance,
        style: buildStyle(flavorKey, preset, mode),
      })
    }
  }
  return {
    $schema: 'https://zed.dev/schema/themes/v0.2.0.json',
    name: `Catppuccin Glass ${flavor.name}`,
    author: 'Abinesh',
    themes,
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(root, 'themes'), { recursive: true })
  for (const key of FLAVORS) {
    const file = join(root, 'themes', `catppuccin-glass-${key}.json`)
    writeFileSync(file, `${JSON.stringify(buildFamily(key), null, 2)}\n`)
    console.log(`wrote ${file}`)
  }
}
