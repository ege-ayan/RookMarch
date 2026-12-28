import { BackSide, ShaderMaterial } from "three";

const NOTHING_TO_SEE = /* glsl */ `
  void main() {}
`;

/**
 * Both draw the sides that are turned away from the sun: they get none anyway, so that the coarse steps of a map
 * of shadows are never seen on a side that is lit.
 */
function casterMaterial(vertexShader: string): ShaderMaterial {
  return new ShaderMaterial({ vertexShader, fragmentShader: NOTHING_TO_SEE, side: BackSide, colorWrite: false });
}

/** Lets chunk meshes cast shadows. */
export function blockCaster(): ShaderMaterial {
  return casterMaterial(/* glsl */ `
    in vec4 corner;

    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(corner.xyz, 1.0);
    }
  `);
}

/** Lets box models cast shadows, or instances of them. */
export function solidCaster(): ShaderMaterial {
  return casterMaterial(/* glsl */ `
    void main() {
      vec4 place = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        place = instanceMatrix * place;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * place;
    }
  `);
}
