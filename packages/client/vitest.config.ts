import { defineConfig } from "vitest/config";

/**
 * What only shows, sounds or listens: it takes a page, a canvas, a graphics card or a loudspeaker, and the browser
 * tests run it. The rules that a screen follows belong in a file of their own, which counts.
 */
const NEEDS_A_BROWSER = [
  "src/{audio,scene}/**",
  "src/main.ts",
  "src/{fullscreen,remembered-name}.ts",
  "src/armoury/{callouts,showcase,stage-hands,xray-hand}.ts",
  "src/controls/{controls,pointer}.ts",
  "src/desktop/this-device.ts",
  "src/last-stand/stand-scene.ts",
  "src/loading/assets.ts",
  "src/map/{battle-map,map-pen,terrain}.ts",
  "src/menu/{backdrop-scene,brick-view,staff-map}.ts",
  "src/night/{dead-bodies,dead-choir,dead-voices,death-sounds,gore-looks,remains,stirring}.ts",
  "src/play/{blood,crosshair,flame-looks,frame-meter,game,map-worker,mark,name-tags,reload-ring,spectacle,written}.ts",
  "src/settings/settings.ts",
];

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Some play a whole match on a map. This is only for a test that hangs, not for a slow computer.
    testTimeout: 60_000,
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.ts"],
      exclude: [...NEEDS_A_BROWSER],
      reporter: ["text-summary", "html"],
      thresholds: { statements: 90, branches: 80, functions: 90, lines: 90 },
    },
  },
});
