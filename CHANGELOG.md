# Changelog

## 0.2.0

- Add the DSH plugin's Mica and Compat modes for every glass preset. Mica
  raises panes into denser cards over a more see-through ground, with visible
  rim borders and a stronger hover tint. Compat keeps one uniform frosted sheet
  with the stock subtle borders.
- Glass themes are now named `Catppuccin Glass <Flavor> (<Preset> <Mode>)`,
  for example `Catppuccin Glass Mocha (Standard Mica)`. This replaces the
  0.1.0 names such as `(Standard)`, so update your `settings.json`.
- Add CI, CONTRIBUTING and this changelog.
- Document the opt-in Windows 11 Mica backdrop override.
- Add a "Switching and tuning" guide: theme picker, `settings.json`, light and
  dark pairs, and `theme_overrides` recipes for frost and brightness, with an
  alpha cheat sheet. Tests keep the README examples in sync with the themes.

## 0.1.0

- Four Catppuccin flavors (Latte, Frappé, Macchiato, Mocha), each with an
  opaque Solid theme and Clear, Standard and Frosted glass presets.
