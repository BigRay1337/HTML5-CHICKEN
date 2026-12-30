# Recovery notes

The previous package's `pageScript.js` was only a placeholder and its content script only paused CSS animations/media. This package replaces that placeholder with a game-clock controller adapted from the user's public `BigRay1337/Chicken-refresh/pageScript.js` and connects it to the static popup using `chrome.storage` plus a MAIN/ISOLATED-world message bridge.

The package is a reconstruction, not a byte-for-byte recovery of the July/August HTML5-Chicken source. `dateNow` ON freezes Date.now/performance elapsed time and holds requestAnimationFrame/interval callbacks. It cannot guarantee a freeze for every game engine; engines using WebAssembly, workers, audio clocks, or custom native timing may require game-specific logic.
