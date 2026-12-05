# Contributing

Thanks for considering contributing to catppuccin-glass-theme!

## Workflow

1. Fork the repository and create a feature branch off `main`.
2. Make your changes. Do not hand-edit theme files. Regenerate them:
   ```sh
   npm run gen
   ```
3. Run `npm test`, then commit the generator change and the regenerated
   `themes/*.json` and open a pull request.

## Theme colors

Theme data is generated from the official
[catppuccin/palette](https://github.com/catppuccin/palette) `palette.json`
(checked in under `palette/palette.json`). The Catppuccin colour to Zed style
key mapping lives in `scripts/gen-themes.mjs`. To change a colour assignment,
edit the mapping there and re-run the script. Never edit `themes/*.json` by
hand.

How translucent each glass theme is lives in two tables at the top of the
generator:

- `GLASS_PRESETS`: Clear, Standard and Frosted opacity per surface layer.
- `GLASS_MODES`: Mica (raised cards) and Compat (one uniform sheet) deltas,
  rim borders and hover strength.

## Style

- Zed themes are JSON only. Don't add Rust or any other code to the extension;
  the store only accepts theme-only extensions for themes.
- Text, icons and syntax colours must stay fully opaque, even on glass.
- Follow the Catppuccin [style guide](https://github.com/catppuccin/catppuccin)
  for palette-related naming.

## Verification

`npm test` needs no installed dependencies (it uses Node's built-in test
runner). It checks schema coverage, hex validity, translucency rules, the
Mica/Compat differences, and that the committed themes match the generator.
It can't check how the themes look. Please open the glass themes in Zed on a
desktop before a release.
