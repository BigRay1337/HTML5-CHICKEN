# HTML5 Chicken — Kiwi Browser v12.0

This rebuild now includes the actual game clock-control approach from the public `BigRay1337/Chicken-refresh` source, rather than the earlier CSS-only placeholder.

## Default behavior
- On installation or extension update, the extension is enabled and `dateNow` starts ON.
- `dateNow` ON sets the game clock speed to `0` and holds requestAnimationFrame and interval callbacks, where supported by the page.
- `dateNow` OFF resumes the game using the `dateNowValue` setting (default `1`, normal speed).
- The `dateNow` control is disabled/greyed out while the extension is disabled.

## Install in Kiwi Browser
1. Extract the ZIP to a folder and keep the folder in place.
2. Open `chrome://extensions` in Kiwi Browser.
3. Enable Developer mode.
4. Choose Load unpacked and select the extracted `HTML5-Chicken-rebuilt` folder (the folder containing `manifest.json`).
5. Reload the game tab after installing/updating the extension.

## Compatibility notes
The controller runs in the page's MAIN world and the settings bridge runs in the isolated extension world. Some Kiwi builds may not support Manifest V3's `world` content-script property; if Kiwi rejects the manifest, this build will need a Kiwi-compatible injection alternative. Game engines that advance independently of timers, Date.now, performance.now, and requestAnimationFrame may still need a game-specific hook.
