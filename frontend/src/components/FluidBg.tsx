import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

type FluidAPI = {
  setMouse: (x01: number, y01: number) => void;
  setHover: (v: number) => void;
};

const vertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2  uRes;

uniform vec2  uM1; 
uniform vec2  uM2;   
uniform vec2  uM3;  
uniform vec2  uVel;  
uniform float uHover;

float hash12(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float strokeMask(vec2 uv, vec2 m, vec2 dir, float w, float h){
  vec2 p = uv - m;

  p.x *= uRes.x / uRes.y;

  dir.x *= uRes.x / uRes.y;
  dir = normalize(dir + vec2(1e-6));

  float along = dot(p, dir);
  float perp  = length(p - dir * along);

  float d = (along*along)/(w*w) + (perp*perp)/(h*h);
  return exp(-d);
}

void main(){
  vec2 uv = vUv;

  vec2 dir = uVel;
  if(length(dir) < 1e-5) dir = vec2(0.6, 0.4);

  float vlen = clamp(length(uVel) * 35.0, 0.0, 1.0);

  float w1 = mix(0.055, 0.095, vlen);  // largo
  float h1 = mix(0.035, 0.070, vlen);  // alto

  vec2 m1 = uM1 + vec2(0.0, 0.00);
  vec2 m2 = uM2 + vec2(0.0, 0.02);
  vec2 m3 = uM3 + vec2(0.0, 0.05);

  float a1 = strokeMask(uv, m1, dir, w1, h1);
  float a2 = strokeMask(uv, m2, dir, w1*1.20, h1*1.35);
  float a3 = strokeMask(uv, m3, dir, w1*1.45, h1*1.70);

  float g = hash12(floor(uv * vec2(90.0, 70.0)) + uTime*0.6);
  float grain = mix(0.92, 1.06, g);

  float alpha = (a1*0.65 + a2*0.28 + a3*0.14) * grain;

  alpha *= uHover;
  alpha *= 0.40;                 
  alpha *= (0.55 + 0.45*vlen);   

  vec3 c1 = vec3(0.68, 0.38, 0.95);  
  vec3 c2 = vec3(0.48, 0.26, 0.80);  
  vec3 col = mix(c2, c1, clamp(a1 + a2*0.6, 0.0, 1.0));

  col += vec3(0.18, 0.10, 0.28) * pow(a1, 1.6) * 0.45;

  alpha = clamp(alpha, 0.0, 0.38);

  gl_FragColor = vec4(col, alpha);
}
`;

function FullscreenSmoke({
  mouse,
  hover,
  onInvalidateReady,
}: {
  mouse: React.MutableRefObject<{ x: number; y: number }>;
  hover: React.MutableRefObject<number>;
  onInvalidateReady: (fn: () => void) => void;
}) {
  const { invalidate } = useThree();

  // 🔥 expone invalidate hacia afuera (para “arrancar” el primer frame)
  useEffect(() => {
    onInvalidateReady(() => invalidate());
  }, [invalidate, onInvalidateReady]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uM1: { value: new THREE.Vector2(0.5, 0.5) },
      uM2: { value: new THREE.Vector2(0.5, 0.5) },
      uM3: { value: new THREE.Vector2(0.5, 0.5) },
      uVel: { value: new THREE.Vector2(0, 0) },
      uHover: { value: 0 },
    }),
    []
  );

  const prev = useRef(new THREE.Vector2(0.5, 0.5));
  const velS = useRef(new THREE.Vector2(0, 0));

  useFrame(({ clock, size }, dt) => {
    uniforms.uTime.value = clock.getElapsedTime();
    uniforms.uRes.value.set(size.width, size.height);

    dt = Math.min(dt, 0.05);

    const a1 = 1 - Math.pow(1 - 0.22, dt * 60);
    const a2 = 1 - Math.pow(1 - 0.14, dt * 60);
    const a3 = 1 - Math.pow(1 - 0.10, dt * 60);
    const ah = 1 - Math.pow(1 - 0.18, dt * 60);
    const av = 1 - Math.pow(1 - 0.22, dt * 60);

    const t = new THREE.Vector2(mouse.current.x, mouse.current.y);

    uniforms.uM1.value.lerp(t, a1);
    uniforms.uM2.value.lerp(uniforms.uM1.value, a2);
    uniforms.uM3.value.lerp(uniforms.uM2.value, a3);

    const v = uniforms.uM1.value.clone().sub(prev.current);
    prev.current.copy(uniforms.uM1.value);

    velS.current.lerp(v, av);
    uniforms.uVel.value.copy(velS.current);

    uniforms.uHover.value += (hover.current - uniforms.uHover.value) * ah;

    if (uniforms.uHover.value > 0.002 || velS.current.length() > 0.0002) {
      invalidate();
    }
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

export default function FluidBg({
  className,
  onPointer,
}: {
  className?: string;
  onPointer?: (api: FluidAPI) => void;
}) {
  const mouse = useRef({ x: 0.5, y: 0.5 });
  const hover = useRef(0);

  const invalidateRef = useRef<null | (() => void)>(null);

  useEffect(() => {
    onPointer?.({
      setMouse: (x01, y01) => {
        mouse.current.x = Math.max(0, Math.min(1, x01));
        mouse.current.y = Math.max(0, Math.min(1, y01));
        invalidateRef.current?.();
      },
      setHover: (v) => {
        hover.current = Math.max(0, Math.min(1, v));
        invalidateRef.current?.();
      },
    });
  }, [onPointer]);

  return (
    <Canvas
      className={className}
      frameloop="demand"
      orthographic
      camera={{ position: [0, 0, 1], zoom: 1 }}
      dpr={[1, 1.25]}
      gl={{
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      }}
      onCreated={({ invalidate }) => {
        invalidateRef.current = invalidate;
      }}
    >
      <FullscreenSmoke
        mouse={mouse}
        hover={hover}
        onInvalidateReady={(fn) => (invalidateRef.current = fn)}
      />
    </Canvas>
  );
}
