# Catppuccin Glass for Zed

Soothing pastel [Catppuccin](https://github.com/catppuccin/catppuccin) themes for [Zed](https://zed.dev), each with optional **frosted-glass** variants. 

> **Inspired by [zhijun-dai/Catppuccin-dsh-theme](https://github.com/zhijun-dai/Catppuccin-dsh-theme)**, the Catppuccin plugin for DeepSeek Harness. The glassmorphism presets (Clear, Standard, Frosted) and the Mica and Compat modes come from that plugin. This is an independent Zed port, not affiliated with it.

## Themes

Every flavor ships seven themes, so there are 28 in total.

| Flavor | Appearance | Themes |
|---|---|---|
| Latte | light | Solid + {Clear, Standard, Frosted} × {Mica, Compat} |
| Frappé | dark | same |
| Macchiato | dark | same |
| Mocha | dark | same |

Theme names look like `Catppuccin Glass Mocha (Standard Mica)`.

**Presets** set how frosted the glass is. They match the Clear, Standard and Frosted presets of the original plugin.

| Preset | Surface opacity (dark flavors, Compat) |
|---|---|
| **Solid** | 100%, opaque, a plain Catppuccin port |
| **Clear** | about 22–40% (editor 40%) |
| **Standard** | about 36–60% (editor 60%) |
| **Frosted** | about 52–80% (editor 80%) |

**Modes** match the original plugin's Mica and Compat modes. The plugin's Mica turns the UI into floating blurred cards. Zed themes can't move panels, so here the modes differ in material only:

| | Mica | Compat |
|---|---|---|
| Panes | Denser cards (editor, panels and bars about 8–10 points more opaque) | One uniform sheet |
| Ground behind panes | More see-through (window layer 12 points lower), so cards separate from it | Stock layering, ground stays close to the panels |
| Borders | Visible light rim (text colour at 24% on dark, 18% on light), as in the plugin's glass rim | Subtle palette borders |
| Hover | Stronger accent tint | Gentle accent tint |

Light Latte uses slightly higher opacity so dark text stays readable. Text, icons and syntax colors are always fully opaque.

## Install

Open the extensions page (`zed: extensions`), search for **Catppuccin Glass**, and install it.

To try it from source, run `zed: install dev extension` and select this directory.

Then pick a theme with `theme selector: toggle` (<kbd>ctrl-k</kbd> <kbd>ctrl-t</kbd>), or set it in `settings.json`:

```json
{
  "theme": {
    "mode": "system",
    "light": "Catppuccin Glass Latte (Standard Mica)",
    "dark": "Catppuccin Glass Mocha (Standard Mica)"
  }
}
```

## What works on each platform

Zed does the blurring, not the theme. A glass theme sets `background.appearance: "blurred"` and makes the surface colors translucent, and Zed decides what blur is possible.

| Platform | Result |
|---|---|
| macOS | Real blur. The window loses its drop shadow ([zed#15383](https://github.com/zed-industries/zed/issues/15383)). On macOS 27, Zed's `blurred` mode renders no blur ([zed#64284](https://github.com/zed-industries/zed/issues/64284)). The window is then plain transparent. |
| Windows | Real blur. Energy-saver mode disables transparency. White windows behind Zed can make text look fuzzy. |
| Linux, Wayland with KDE | Real blur. |
| Linux, GNOME or X11 | Transparency only, with no blur. Use a compositor blur such as the Blur my Shell GNOME extension. |

If a glass theme looks fully transparent or fully opaque, use the **Solid** variant. If you want the glass look without the blur, set `"background.appearance": "transparent"` in an override.

## Compared with the DSH plugin

Zed theme extensions can only ship JSON, so some features of the original plugin can't exist here. This is the complete list.

| DSH plugin feature | Here |
|---|---|
| Four Catppuccin flavors | Yes |
| Full 26-color palette coverage (UI, syntax, terminal) | Yes |
| Accent tinting, with mauve as the accent | Yes (selection, focus, active line number, hover) |
| Persisted choice, Default restores the stock look | Yes, through Zed's `settings.json` |
| Clear, Standard and Frosted presets | Yes, as separate themes |
| Mica and Compat modes | Yes, as a material difference (see above). The floating-card layout isn't possible. |
| Frost slider | Approximated by the three presets plus alpha overrides ([Tune frost](#tune-frost-opacity)) |
| Background brightness slider | Approximated by the `background` override ([Tune brightness](#tune-brightness)) |
| Edge fades at the window top and bottom | No, themes can't draw |
| Pastel glow (gradient washes and halos) | No, themes can't draw gradients. Hover tint is the closest. |
| In-app settings row and update check | No, extensions can't add UI. Zed's store handles updates. |
| Blur radius slider (0–40 px) | No, Zed's blur radius is fixed by the OS |
| Per-panel `backdrop-filter` | No, Zed blurs the whole window |
| dsh-TUI themes | Not applicable, Zed has no terminal client. The terminal pane uses the ANSI colors. |

## Switching and tuning

Zed extensions can't add a settings panel, so everything the original plugin does with its settings row happens through Zed's own theme picker and `settings.json`.

### Switch flavor, preset or mode

Flavor, preset and mode are all part of the theme name, so switching any of them means picking a different theme.

**With the theme picker (no file editing).** Run `theme selector: toggle` (<kbd>ctrl-k</kbd> <kbd>ctrl-t</kbd>). Moving up and down previews each theme live, and Enter saves your choice to `settings.json`. Type `Mica`, `Compat`, `Frosted` or `Mocha` to filter the list.

**By editing `settings.json`.** Open it with `zed: open settings file`. The change applies when you save.

```json
{
  "theme": "Catppuccin Glass Mocha (Standard Mica)"
}
```

**Light and dark that follow your system.** Set a pair, and Zed switches with the OS:

```json
{
  "theme": {
    "mode": "system",
    "light": "Catppuccin Glass Latte (Standard Mica)",
    "dark": "Catppuccin Glass Mocha (Standard Mica)"
  }
}
```

<kbd>ctrl-k</kbd> <kbd>ctrl-shift-t</kbd> toggles between the light and dark entries.

| DSH settings row | In Zed |
|---|---|
| Flavor buttons | Pick the flavor in the theme name |
| Presets: Clear, Standard, Frosted | Pick the preset in the theme name |
| Mode: Mica or Compat | Pick the mode in the theme name |
| Enable glass / Default | Pick a Solid theme, or any other theme |
| Frost slider | `theme_overrides` alpha (below) |
| Brightness slider | `theme_overrides` `background` tint (below) |
| Reset defaults | Delete the `theme_overrides` block |

### Tune frost (opacity)

Add `theme_overrides` to `settings.json`. The key is the exact theme name, and the override applies on top of that theme only. Colors are `#rrggbbaa`, and the last two digits are the opacity (alpha).

Alpha cheat sheet:

| Opacity | 10% | 20% | 30% | 40% | 50% | 60% | 70% | 80% | 90% | 100% |
|---|---|---|---|---|---|---|---|---|---|---|
| Hex | `1a` | `33` | `4d` | `66` | `7f` | `99` | `b3` | `cc` | `e5` | `ff` |

The surfaces that make up the glass, with the colors to put the alpha on (use the flavor's own base, mantle and crust):

| Flavor | base | mantle | crust |
|---|---|---|---|
| Latte | `#eff1f5` | `#e6e9ef` | `#dce0e8` |
| Frappé | `#303446` | `#292c3c` | `#232634` |
| Macchiato | `#24273a` | `#1e2030` | `#181926` |
| Mocha | `#1e1e2e` | `#181825` | `#11111b` |

| Zed key | Color | Role |
|---|---|---|
| `editor.background`, `editor.gutter.background`, `toolbar.background`, `tab.active_background`, `terminal.background`, `terminal.ansi.background` | base | The code area |
| `panel.background`, `surface.background`, `editor.subheader.background` | mantle | Side panels |
| `title_bar.background`, `status_bar.background`, `tab_bar.background` | crust | Window chrome |
| `elevated_surface.background`, `panel.overlay_background` | mantle | Menus and popovers. Keep these dense (85% or more) so text stays readable. |

For example, to make the editor and terminal of Mocha Standard Mica more opaque (80%) and the side panels more see-through (35%):

```json
{
  "theme_overrides": {
    "Catppuccin Glass Mocha (Standard Mica)": {
      "editor.background": "#1e1e2ecc",
      "editor.gutter.background": "#1e1e2ecc",
      "toolbar.background": "#1e1e2ecc",
      "tab.active_background": "#1e1e2ecc",
      "terminal.background": "#1e1e2ecc",
      "terminal.ansi.background": "#1e1e2ecc",
      "panel.background": "#18182559",
      "surface.background": "#18182559"
    }
  }
}
```

Shipped Mocha values, as a starting point (Latte runs about 8 points higher):

| Theme | editor | panel | title bar | window ground |
|---|---|---|---|---|
| Clear Compat | 40% | 32% | 28% | 22% |
| Standard Compat | 60% | 50% | 44% | 36% |
| Frosted Compat | 80% | 70% | 62% | 52% |
| Clear Mica | 48% | 40% | 38% | 10% |
| Standard Mica | 68% | 58% | 54% | 24% |
| Frosted Mica | 88% | 78% | 72% | 40% |

### Tune brightness

The `background` key is the tint under all panes, and it is the closest thing to the plugin's brightness slider. Make it darker or lighter and raise or lower its alpha:

```json
{
  "theme_overrides": {
    "Catppuccin Glass Mocha (Clear Compat)": {
      "background": "#00000066"
    }
  }
}
```

A black tint (`#000000`) darkens the glass. On a light flavor, a white tint (`#ffffff`) brightens it.

### Apply one override to every theme

`theme_overrides` is keyed by theme name. To tweak whichever theme is active, use the experimental key instead. It applies to the current theme, and Zed marks it experimental, so it may change:

```json
{
  "experimental.theme_overrides": {
    "background.appearance": "transparent"
  }
}
```

Set `"background.appearance": "transparent"` to keep the see-through look without the blur. That helps on GNOME and X11 where blur isn't available anyway.

### Reset

Delete the `theme_overrides` block, or pick the **Solid** theme.

### Windows 11 Mica backdrop (opt-in)

Zed 1.30 and later can use the real Windows 11 Mica materials. They are not part of the shipped themes, because macOS and Linux don't implement them and would fall back to opaque. On Windows 11 you can add one to any glass theme:

```json
{
  "theme_overrides": {
    "Catppuccin Glass Mocha (Standard Mica)": {
      "background.appearance": "mica_backdrop"
    }
  }
}
```

Use `"mica_alt_backdrop"` for the Mica Alt (tabbed) material.

## Development

The theme JSON is generated from the official Catppuccin palette. Don't edit `themes/*.json` by hand.

```sh
npm run gen    # regenerate themes/ from palette/palette.json
npm test       # schema, translucency and palette checks
```

- `palette/palette.json` is the official [catppuccin/palette](https://github.com/catppuccin/palette) data.
- `scripts/gen-themes.mjs` maps the palette onto Zed's style keys. The `GLASS_PRESETS` table at the top controls how translucent each preset is.
- `schema/zed-theme-v0.2.0.json` is a copy of Zed's theme schema, used by the tests.
- `tests/themes.test.mjs` checks:
  - schema shape and key coverage
  - valid hex colors
  - that glass themes are translucent and Solid is opaque
  - that Mica and Compat differ the way this README says
  - that text and syntax stay opaque
  - that committed themes match the generator output

Before publishing to the Zed extension store, test every glass theme in Zed on a desktop.

## License

MIT. Catppuccin colors come from [catppuccin/palette](https://github.com/catppuccin/palette), also MIT.

## Thanks to

- [zhijun-dai/Catppuccin-dsh-theme](https://github.com/zhijun-dai/Catppuccin-dsh-theme): the DeepSeek Harness plugin this project is inspired by.
- [Catppuccin](https://github.com/catppuccin): the palette, and the official [Zed port](https://github.com/catppuccin/zed) whose key mapping this follows.
