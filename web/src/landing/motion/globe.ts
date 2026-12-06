// The instrument globe: an OGL wireframe graticule sphere (lat/long hairlines)
// with the Niño3.4 band highlighted and one anomaly dot whose color follows
// the driver's month phase. The globe turns with the record: rotation is a
// function of the month index; idle adds a slow drift. No textures on purpose
// — ARGUS measures; it doesn't paste NASA posters. Under reduced motion or
// without WebGL it never starts (a static SVG graticule sits underneath as
// the fallback and simply stays visible).
import { Renderer, Camera, Transform, Program, Mesh, Geometry, Sphere } from "ogl";
import { gsap } from "gsap";
import { scrollState } from "../engine";
import type { DriverState } from "./driver";
import { ONI } from "../record";

const DEG = Math.PI / 180;
/** Niño3.4 center: 145 °W, equator. */
const PATCH_LON = 215 * DEG;

const ONI_LENGTH = ONI.length;
const COOL = [0.345, 0.769, 0.91];
const WARM = [0.902, 0.635, 0.235];
const NEUTRAL = [0.62, 0.66, 0.72];

export type Globe = {
  setDriver: (s: DriverState) => void;
  dispose: () => void;
};

export function createGlobe(host: HTMLElement): Globe | null {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  try {
    const canvas = document.createElement("canvas");
    host.appendChild(canvas);
    const mobile = matchMedia("(max-width: 767px)").matches;
    const renderer = new Renderer({
      canvas,
      dpr: Math.min(devicePixelRatio, mobile ? 1.25 : 2),
      alpha: true,
      antialias: true,
    });
    const gl = renderer.gl;
    host.classList.add("lp-gl-on");
    const camera = new Camera(gl, { fov: 32 });
    camera.position.set(0, 0, 3.7);
    const scene = new Transform();

    const R = 1;
    const deg3d = (lat: number, lon: number): [number, number, number] => {
      const l = (lon - 215) * DEG; // Niño3.4 faces the camera at rest
      const p = lat * DEG;
      return [
        R * Math.cos(p) * Math.sin(l),
        R * Math.sin(p),
        R * Math.cos(p) * Math.cos(l),
      ];
    };

    // graticule: lat rings every 15°, meridians every 15°
    const pts: number[] = [];
    const push = (a: [number, number, number], b: [number, number, number]) =>
      pts.push(...a, ...b);
    for (let lat = -75; lat <= 75; lat += 15) {
      for (let lon = 0; lon < 360; lon += 5) {
        push(deg3d(lat, lon), deg3d(lat, lon + 5));
      }
    }
    for (let lon = 0; lon < 360; lon += 15) {
      for (let lat = -90; lat < 90; lat += 5) {
        push(deg3d(lat, lon), deg3d(lat + 5, lon));
      }
    }
    // Niño3.4 band edges, brighter
    for (const lat of [-5, 5]) {
      for (let lon = 190; lon < 240; lon += 2.5) {
        push(deg3d(lat, lon), deg3d(lat, lon + 2.5));
      }
    }
    for (const lon of [190, 240]) {
      for (let lat = -5; lat < 5; lat += 2.5) {
        push(deg3d(lat, lon), deg3d(lat + 2.5, lon));
      }
    }

    const flatProgram = new Program(gl, {
      vertex: /* glsl */ `
        attribute vec3 position;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragment: /* glsl */ `
        precision highp float;
        uniform vec3 uColor;
        uniform float uAlpha;
        void main() { gl_FragColor = vec4(uColor, uAlpha); }`,
      uniforms: {
        uColor: { value: [0.35, 0.72, 0.87] },
        uAlpha: { value: 0.3 },
      },
      transparent: true,
    });
    const graticule = new Mesh(gl, {
      mode: gl.LINES,
      geometry: new Geometry(gl, {
        position: { size: 3, data: new Float32Array(pts) },
      }),
      program: flatProgram,
    });
    graticule.setParent(scene);

    // the body: near-black occluder with a cyan fresnel rim
    const body = new Mesh(gl, {
      geometry: new Sphere(gl, {
        radius: R * 0.995,
        widthSegments: mobile ? 32 : 48,
        heightSegments: mobile ? 22 : 32,
      }),
      program: new Program(gl, {
        vertex: /* glsl */ `
          attribute vec3 position;
          attribute vec3 normal;
          uniform mat4 modelViewMatrix;
          uniform mat4 projectionMatrix;
          uniform mat3 normalMatrix;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragment: /* glsl */ `
          precision highp float;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.6);
            vec3 base = vec3(0.027, 0.039, 0.070);
            vec3 rim = vec3(0.345, 0.769, 0.910) * 0.85;
            gl_FragColor = vec4(base + rim * fres * 0.9, 0.94);
          }`,
        transparent: true,
      }),
    });
    body.setParent(scene);

    // the anomaly dot: one point at Niño3.4, phase-colored, breathing
    const dotProgram = new Program(gl, {
      vertex: /* glsl */ `
        attribute vec2 position;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform float uSize;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 0.0, 1.0);
          gl_PointSize = uSize;
        }`,
      fragment: /* glsl */ `
        precision highp float;
        uniform vec3 uColor;
        uniform float uAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.28, d);
          float halo = smoothstep(0.5, 0.0, d) * 0.25;
          gl_FragColor = vec4(uColor, (a + halo) * uAlpha);
        }`,
      uniforms: {
        uColor: { value: [...COOL] },
        uAlpha: { value: 1 },
        uSize: { value: 17 },
      },
      transparent: true,
      depthTest: false,
    });
    const dot = new Mesh(gl, {
      mode: gl.POINTS,
      geometry: new Geometry(gl, {
        position: { size: 2, data: new Float32Array([0, 0]) },
      }),
      program: dotProgram,
    });
    const patchPos = deg3d(0, PATCH_LON);
    dot.position.set(patchPos[0], patchPos[1], patchPos[2]);
    dot.setParent(scene);

    const spin = { value: 0.9, target: 0 };
    let phaseTarget = -1;
    let lastT = 0;
    let visible = true;

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h);
      camera.perspective({ aspect: w / h });
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(host);

    const render = (t: number) => {
      // behind the loader nothing is visible: skip the whole frame
      if (!visible || document.hidden || !document.documentElement.classList.contains("lp-loaded")) return;
      // while the visitor moves through the record the planet can wait a frame
      if (Math.abs(scrollState().velocity) > 4) return;
      const dt = Math.min(0.05, lastT ? t - lastT : 0.016);
      lastT = t;
      spin.value += (spin.target - spin.value) * Math.min(1, dt * 3.2);
      spin.value += dt * 0.012; // idle drift: the instrument never sleeps
      scene.rotation.y = spin.value;
      scene.rotation.x = 0.18;
      const c = dotProgram.uniforms.uColor.value as number[];
      const pb = phaseTarget;
      const src = pb < 0 ? NEUTRAL : WARM;
      const tgt = pb < 0 ? COOL : NEUTRAL;
      const k = Math.min(1, Math.abs(pb));
      for (let i = 0; i < 3; i++) c[i] = src[i] + (tgt[i] - src[i]) * k;
      const pulse = 0.7 + Math.sin(t * 1.4) * 0.3;
      dotProgram.uniforms.uSize.value = 12 + pulse * 8;
      renderer.render({ scene, camera });
    };
    gsap.ticker.add(render);

    return {
      setDriver(s: DriverState) {
        // zero rotation puts Niño3.4 dead-center facing the camera; the live
        // end of the record is home. Rewinding 528 months turns the globe ~120°.
        spin.target = (ONI_LENGTH - 1 - s.i) * 0.0023;
        phaseTarget = s.phaseBias;
      },
      dispose() {
        gsap.ticker.remove(render);
        ro.disconnect();
        io.disconnect();
        canvas.remove();
        host.classList.remove("lp-gl-on");
      },
    };
  } catch {
    return null;
  }
}
