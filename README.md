# Catppuccin Glass for Zed

Soothing pastel [Catppuccin](https://github.com/catppuccin/catppuccin) themes for [Zed](https://zed.dev), each with optional **frosted-glass** variants. It's a port of the glassmorphism idea from [Catppuccin-dsh-theme](https://github.com/zhijun-dai/Catppuccin-dsh-theme).

## Themes

Every flavor ships four themes, so there are 16 in total.

| Flavor | Appearance | Themes |
|---|---|---|
| Latte | light | Solid · Clear · Standard · Frosted |
| Frappé | dark | Solid · Clear · Standard · Frosted |
| Macchiato | dark | Solid · Clear · Standard · Frosted |
| Mocha | dark | Solid · Clear · Standard · Frosted |

| Variant | Window | Surface opacity (dark flavors) |
|---|---|---|
| **Solid** | opaque | 100%, a plain Catppuccin port |
| **Clear** | blurred | about 32–40% (editor 40%) |
| **Standard** | blurred | about 50–60% (editor 60%) |
| **Frosted** | blurred | about 70–80% (editor 80%) |

The three glass presets match the Clear, Standard and Frosted presets of the original plugin. Light Latte uses slightly higher opacity so dark text stays readable. Text, icons and syntax colors are always fully opaque.

## Install

Open the extensions page (`zed: extensions`), search for **Catppuccin Glass**, and install it.

To try it from source, run `zed: install dev extension` and select this directory.

Then pick a theme with `theme selector: toggle` (<kbd>ctrl-k</kbd> <kbd>ctrl-t</kbd>), or set it in `settings.json`:

```json
{
  "theme": {
    "mode": "system",
    "light": "Catppuccin Glass Latte (Standard)",
    "dark": "Catppuccin Glass Mocha (Standard)"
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

## Differences from the DSH plugin

Zed theme extensions can only ship JSON. That rules out some features of the original plugin.

| DSH plugin feature | Here |
|---|---|
| Four Catppuccin flavors | Yes |
| Full 26-color palette coverage, syntax, terminal, accents | Yes |
| Clear, Standard and Frosted presets | Yes, as separate themes |
| In-app settings panel with sliders | **No.** Zed extensions can't add UI. Use the cookbook below. |
| Blur radius (0–40 px) | **No.** Zed's OS-level blur has a fixed radius. |
| Per-panel `backdrop-filter` | **No.** Zed blurs the whole window, not individual panels. |
| Mica floating-card layout | **No.** Themes can't change Zed's layout. |
| dsh-TUI themes | Not applicable. |
| Update check | Handled by Zed's extension store. |

## Customizing

Add `theme_overrides` to `settings.json` to tune a theme. Keys are theme names.

Make the editor more or less frosted by changing the alpha channel, which is the last two hex digits:

```json
{
  "theme_overrides": {
    "Catppuccin Glass Mocha (Standard)": {
      "editor.background": "#1e1e2ecc",
      "editor.gutter.background": "#1e1e2ecc",
      "terminal.background": "#1e1e2ecc"
    }
  }
}
```

Alpha values for reference: `ff` is 100%, `cc` is 80%, `99` is 60%, `66` is 40%, `33` is 20% and `00` is 0%.

Dim or brighten the glass by changing the base tint of the window:

```json
{
  "theme_overrides": {
    "Catppuccin Glass Mocha (Clear)": {
      "background": "#00000066"
    }
  }
}
```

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
  - that text and syntax stay opaque
  - that committed themes match the generator output

Before publishing to the Zed extension store, test every glass theme in Zed on a desktop.

## License

MIT. Catppuccin colors come from [catppuccin/palette](https://github.com/catppuccin/palette), also MIT.
