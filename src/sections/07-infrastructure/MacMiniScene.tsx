// Procedural 3D view of the local infrastructure (React Three Fiber). No external assets:
// geometry and the studio environment are generated locally, so it also works offline.
// Lazy-loaded from LocalTab, so three.js only downloads when this tab is opened.
import * as React from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, RoundedBox } from '@react-three/drei';

export type DeviceKind = 'mini' | 'studio' | 'minipc' | 'tower';

export interface SceneProps {
  kind: DeviceKind;
  units: number;
  reducedMotion: boolean;
  theme: 'dark' | 'light';
}

/** Footprint (w, h, d) in scene units for each device kind (Mac mini ≈ 12.7 × 5 × 12.7 cm). */
const DIMS: Record<DeviceKind, [number, number, number]> = {
  mini: [1, 0.39, 1],
  studio: [1.55, 0.75, 1.55],
  minipc: [0.95, 0.42, 0.95],
  tower: [0.85, 1.9, 1.9],
};
const GAP = 0.05;
const PER_COLUMN: Record<DeviceKind, number> = { mini: 4, studio: 3, minipc: 4, tower: 1 };

function layout(kind: DeviceKind, n: number) {
  const [w, h] = DIMS[kind];
  const per = PER_COLUMN[kind];
  const cols = Math.max(1, Math.ceil(n / per));
  const spacing = w + 0.35;
  return Array.from({ length: n }, (_, i) => {
    const col = Math.floor(i / per);
    const row = i % per;
    const x = (col - (cols - 1) / 2) * spacing;
    const y = h / 2 + row * (h + GAP) + 0.02;
    return new THREE.Vector3(x, y, 0);
  });
}

const aluminum = { color: '#e0e2e6', metalness: 0.62, roughness: 0.36, envMapIntensity: 1.35 } as const;
const darkShell = { color: '#2a2c31', metalness: 0.4, roughness: 0.55 } as const;

function MacMini() {
  const [w, h, d] = DIMS.mini;
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.1} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial {...aluminum} clearcoat={0.3} clearcoatRoughness={0.4} />
      </RoundedBox>
      {/* Very subtle polished disc on top (no logo) */}
      <mesh position={[0, h / 2 + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.105, 0.11, 64]} />
        <meshStandardMaterial color="#c3c6cc" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Black foot ring underneath */}
      <mesh position={[0, -h / 2 - 0.01, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.02, 48]} />
        <meshStandardMaterial color="#111214" roughness={0.8} />
      </mesh>
      {/* Front: two USB-C ports, headphone jack and status LED */}
      {[-0.32, -0.24].map((x) => (
        <mesh key={x} position={[x, -0.04, d / 2 + 0.001]}>
          <planeGeometry args={[0.055, 0.022]} />
          <meshStandardMaterial color="#0d0e10" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[-0.14, -0.04, d / 2 + 0.001]}>
        <circleGeometry args={[0.014, 20]} />
        <meshStandardMaterial color="#0d0e10" roughness={0.9} />
      </mesh>
      <mesh position={[0.38, -0.04, d / 2 + 0.002]}>
        <circleGeometry args={[0.009, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#d9f7ff" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Studio() {
  const [w, h, d] = DIMS.studio;
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.12} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial {...aluminum} clearcoat={0.25} />
      </RoundedBox>
      {/* Front perforated band */}
      <mesh position={[0, -h / 2 + 0.06, d / 2 + 0.001]}>
        <planeGeometry args={[w * 0.82, 0.05]} />
        <meshStandardMaterial color="#3b3e44" roughness={0.6} />
      </mesh>
      <mesh position={[w / 2 - 0.12, 0.05, d / 2 + 0.002]}>
        <circleGeometry args={[0.012, 16]} />
        <meshStandardMaterial color="#fff" emissive="#d9f7ff" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function MiniPC() {
  const [w, h, d] = DIMS.minipc;
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.06} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial {...darkShell} />
      </RoundedBox>
      <mesh position={[0.32, 0.08, d / 2 + 0.002]}>
        <circleGeometry args={[0.012, 16]} />
        <meshStandardMaterial color="#fff" emissive="#4f8cff" emissiveIntensity={3} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Tower() {
  const [w, h, d] = DIMS.tower;
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.05} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial {...darkShell} />
      </RoundedBox>
      {/* Front grill lines */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[0, -h / 2 + 0.25 + i * 0.1, d / 2 + 0.001]}>
          <planeGeometry args={[w * 0.7, 0.018]} />
          <meshStandardMaterial color="#121316" roughness={0.9} />
        </mesh>
      ))}
      {/* Side glass with soft GPU glow */}
      <mesh position={[w / 2 + 0.001, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[d * 0.85, h * 0.85]} />
        <meshPhysicalMaterial color="#0a0d14" emissive="#1e3a8a" emissiveIntensity={0.12} roughness={0.08} metalness={0.3} transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

const DEVICE: Record<DeviceKind, () => React.JSX.Element> = { mini: MacMini, studio: Studio, minipc: MiniPC, tower: Tower };

/** One unit that springs (damped) toward its slot; new units drop in from above. */
function Unit({ kind, target, index, reducedMotion }: { kind: DeviceKind; target: THREE.Vector3; index: number; reducedMotion: boolean }) {
  const ref = React.useRef<THREE.Group>(null);
  const born = React.useRef(false);
  const D = DEVICE[kind];
  React.useLayoutEffect(() => {
    if (!ref.current || born.current) return;
    born.current = true;
    if (reducedMotion) {
      ref.current.position.copy(target);
      ref.current.scale.setScalar(1);
    } else {
      ref.current.position.set(target.x, target.y + 1.6 + index * 0.08, target.z);
      ref.current.scale.setScalar(0.85);
    }
  }, [target, index, reducedMotion]);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const k = reducedMotion ? 1000 : 7;
    g.position.x = THREE.MathUtils.damp(g.position.x, target.x, k, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, target.y, k, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, target.z, k, dt);
    const s = THREE.MathUtils.damp(g.scale.x, 1, k, dt);
    g.scale.setScalar(s);
  });
  return (
    <group ref={ref}>
      <D />
    </group>
  );
}

/** Damps the camera distance so the whole group stays in frame as units are added. */
function CameraRig({ radius, height }: { radius: number; height: number }) {
  const { camera } = useThree();
  const active = React.useRef(true);
  const desired = Math.max(3.4, radius * 2.3 + height * 1.1);
  React.useEffect(() => {
    active.current = true;
  }, [desired]);
  useFrame((_, dt) => {
    if (!active.current) return; // after framing, the user's zoom is left alone
    const cur = camera.position.length();
    const next = THREE.MathUtils.damp(cur, desired, 3, dt);
    camera.position.setLength(next);
    if (Math.abs(next - desired) < 0.01) active.current = false;
  });
  return null;
}

export default function MacMiniScene({ kind, units, reducedMotion, theme }: SceneProps) {
  const slots = React.useMemo(() => layout(kind, Math.max(1, Math.min(16, units))), [kind, units]);
  const [w, h] = DIMS[kind];
  const per = PER_COLUMN[kind];
  const cols = Math.ceil(slots.length / per);
  const radius = (cols * (w + 0.35)) / 2 + w / 2;
  const stackHeight = Math.min(slots.length, per) * (h + GAP);
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [2.6, 2.1, 3.4], fov: 35 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      style={{ touchAction: 'none' }}
    >
      <ambientLight intensity={theme === 'dark' ? 0.35 : 0.6} />
      <directionalLight position={[3, 6, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 3, -2]} intensity={0.5} color="#9db8ff" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 5, 2]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[-5, 2, -1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#cfe0ff" />
        <Lightformer form="rect" intensity={1.2} position={[5, 1, 1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={2} position={[0, 2, 6]} scale={2} />
      </Environment>
      <group>
        {slots.map((p, i) => (
          <Unit key={`${kind}-${i}`} kind={kind} target={p} index={i} reducedMotion={reducedMotion} />
        ))}
      </group>
      <ContactShadows position={[0, 0, 0]} opacity={theme === 'dark' ? 0.65 : 0.35} scale={Math.max(6, radius * 3)} blur={2.4} far={3} resolution={512} />
      <CameraRig radius={radius} height={stackHeight} />
      <OrbitControls
        enablePan={false}
        enableZoom
        minDistance={2.5}
        maxDistance={14}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.15}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.6}
        enableDamping
        target={[0, stackHeight / 2, 0]}
      />
    </Canvas>
  );
}
