# Hum a Car

Hum a tune, get a car. Photograph a car, get a tune. Turn your sound on. Scroll at your own risk.

Everything runs in the browser. There is no server, no tracking and no uploaded audio or photos.

## What is under the hood

| Part | File |
| --- | --- |
| YIN pitch tracker | `src/dsp.js` |
| Engine matcher, using firing frequency = rpm / 60 × power strokes per revolution | `src/garage.js` |
| Tune-to-roofline codec, 32 notes per car | `src/codec.js` |
| Car detection (CenterNet, COCO) and roof tracing by dynamic programming | `src/vision.js` |
| Engine and song synthesis | `src/synth.js` |
| Grandpa, visually | `src/grandpa.js` |
| Grandpa, acoustically | `src/scream.js` |
| Grandpa, behaviorally | `src/chaos.js` |

## Build

```
npm install
npm test
npm run build
```

The built site is committed, so GitHub Pages can serve the `main` branch from `/ (root)`.

## Credits

The detector model comes from [@vladmandic/human](https://github.com/vladmandic/human) (MIT, see `model/LICENSE`). 3D by three.js (MIT), inference by TensorFlow.js (Apache 2.0), type set in Overpass (SIL OFL 1.1).
