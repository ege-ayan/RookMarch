import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Fog,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from "three";

import { blockTexture } from "./block-texture.ts";

/** The scene is drawn this high and scaled up without smoothing, which gives the pixelated look. */
const RENDER_HEIGHT = 540;

const BLOCK_METRES = 0.5;
const GROUND_METRES = 256;
const SKY = new Color("#b9b38f");

const ORBIT_METRES = 11;
const ORBIT_SECONDS = 90;

/** An emplacement in blocks, seen from above: how many blocks are stacked on each square. */
const EMPLACEMENT = [
  [0, 2, 2, 2, 2, 2, 0],
  [2, 2, 1, 1, 1, 2, 2],
  [2, 1, 0, 0, 0, 1, 2],
  [2, 1, 0, 0, 0, 1, 2],
  [2, 2, 0, 0, 0, 2, 2],
  [0, 0, 0, 0, 0, 0, 0],
  [0, 3, 3, 0, 0, 1, 0],
  [0, 3, 2, 0, 0, 0, 0],
] as const;

/** Draws the world onto a canvas from construction until `dispose`. */
export class ArenaView {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(50, 1, 0.1, 400);
  readonly #resizes: ResizeObserver;

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas;
    this.#renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.#scene.background = SKY;
    this.#scene.fog = new Fog(SKY, 20, 110);
    this.#scene.add(new AmbientLight("#cfd6e6", 1.3), sun(), ground(), emplacement());
    this.#resizes = new ResizeObserver(() => {
      this.#fit();
    });
    this.#resizes.observe(canvas);
    this.#fit();
    this.#renderer.setAnimationLoop((now) => {
      this.#draw(now);
    });
  }

  dispose(): void {
    this.#resizes.disconnect();
    this.#renderer.setAnimationLoop(null);
    this.#renderer.dispose();
  }

  #fit(): void {
    const { clientWidth, clientHeight } = this.#canvas;
    if (clientWidth === 0 || clientHeight === 0) {
      return;
    }
    this.#camera.aspect = clientWidth / clientHeight;
    this.#camera.updateProjectionMatrix();
    this.#renderer.setSize(Math.round(RENDER_HEIGHT * this.#camera.aspect), RENDER_HEIGHT, false);
  }

  #draw(now: number): void {
    const angle = (now / 1000 / ORBIT_SECONDS) * Math.PI * 2;
    this.#camera.position.set(Math.cos(angle) * ORBIT_METRES, 4, Math.sin(angle) * ORBIT_METRES);
    this.#camera.lookAt(0, 0.8, 0);
    this.#renderer.render(this.#scene, this.#camera);
  }
}

function sun(): DirectionalLight {
  const light = new DirectionalLight("#ffe2ad", 2.6);
  light.position.set(6, 9, 3);
  return light;
}

function ground(): Mesh {
  const texture = blockTexture([
    [92, 98, 58],
    [84, 90, 52],
    [101, 104, 64],
    [96, 88, 58],
  ]);
  texture.repeat.setScalar(GROUND_METRES / BLOCK_METRES);
  const mesh = new Mesh(new PlaneGeometry(GROUND_METRES, GROUND_METRES), new MeshLambertMaterial({ map: texture }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function emplacement(): InstancedMesh {
  const texture = blockTexture([
    [158, 138, 96],
    [146, 126, 86],
    [168, 149, 107],
  ]);
  const places = EMPLACEMENT.flatMap((row, z) =>
    row.flatMap((height, x) =>
      Array.from({ length: height }, (_, y) =>
        new Matrix4().makeTranslation(
          (x - row.length / 2 + 0.5) * BLOCK_METRES,
          (y + 0.5) * BLOCK_METRES,
          (z - EMPLACEMENT.length / 2 + 0.5) * BLOCK_METRES,
        ),
      ),
    ),
  );
  const geometry = new BoxGeometry(BLOCK_METRES, BLOCK_METRES, BLOCK_METRES);
  const mesh = new InstancedMesh(geometry, new MeshLambertMaterial({ map: texture }), places.length);
  for (const [index, place] of places.entries()) {
    mesh.setMatrixAt(index, place);
  }
  return mesh;
}
