// src/components/map/map-scene-3d.tsx
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import * as THREE from 'three';
import type { Flight, PathCheckpoint, Planet } from '@/game/types';

type Props = {
  planets: Planet[];
  currentPlanetId: string;
  flight: Flight | null;
  shipProgress?: number;
  rotationAngle?: number;
  onRotationChange?: (angle: number) => void;
  onPlanetPress?: (planetId: string) => void;
  fromPlanetPosition?: { x: number; z: number };
  focusedPlanetId?: string | null;
  previewPath?: PathCheckpoint[];
  size?: number;
};

export function MapScene3D({
  planets,
  currentPlanetId,
  flight,
  shipProgress = 0,
  rotationAngle = 0,
  onRotationChange,
  onPlanetPress,
  fromPlanetPosition,
  focusedPlanetId,
  previewPath = [],
  size = 300,
}: Props) {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const rafRef = useRef<number | null>(null);
  const clockRef = useRef<THREE.Clock | null>(null);
  const readyRef = useRef(false);
  const flightGroupRef = useRef<THREE.Group | null>(null);
  const previewGroupRef = useRef<THREE.Group | null>(null);
  const shipMeshRef = useRef<THREE.Mesh | null>(null);
  const staticGroupRef = useRef<THREE.Group | null>(null);
  const planetMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const rotationRef = useRef(0);
  const shipProgressRef = useRef(0);
  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const fromPosRef = useRef<{ x: number; z: number } | undefined>(undefined);
  const flightRef = useRef<Flight | null>(null);
  const planetsRef = useRef<Planet[]>(planets);
  const previewRef = useRef<PathCheckpoint[]>(previewPath);
  const sizeRef = useRef(size);
  const focusedRef = useRef<THREE.Vector3 | null>(null);
  const focusTargetRef = useRef<{ x: number; z: number } | null>(null);
  const dragRef = useRef({ startX: 0, startY: 0, lastX: 0, moved: false });

  const [layoutSize, setLayoutSize] = useState(size);

  useEffect(() => { rotationRef.current = rotationAngle; }, [rotationAngle]);
  useEffect(() => { shipProgressRef.current = shipProgress; }, [shipProgress]);
  useEffect(() => { fromPosRef.current = fromPlanetPosition; }, [fromPlanetPosition]);
  useEffect(() => { flightRef.current = flight; }, [flight]);
  useEffect(() => { planetsRef.current = planets; }, [planets]);
  useEffect(() => { previewRef.current = previewPath; }, [previewPath]);
  useEffect(() => { sizeRef.current = layoutSize; }, [layoutSize]);

  useEffect(() => {
    if (!focusedPlanetId) { focusTargetRef.current = null; return; }
    const p = planets.find((x) => x.id === focusedPlanetId);
    if (p) focusTargetRef.current = { x: p.position.x, z: p.position.z };
  }, [focusedPlanetId, planets]);

  function handleLayout(e: LayoutChangeEvent) {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - layoutSize) > 2) setLayoutSize(w);
  }

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    if (readyRef.current) return;
    readyRef.current = true;
    glRef.current = gl;

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04060f);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(0, 16, 20);
    camera.lookAt(0, 0, -6);
    cameraRef.current = camera;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dir = new THREE.DirectionalLight(0xffffff, 1.0);
    dir.position.set(5, 10, 8);
    scene.add(dir);
    const rim = new THREE.DirectionalLight(0x5b9dff, 0.5);
    rim.position.set(-6, 4, -8);
    scene.add(rim);

    const starCount = 400;
    const starGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80 - 10;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.15, transparent: true, opacity: 0.8 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const staticGroup = new THREE.Group();
    scene.add(staticGroup);
    staticGroupRef.current = staticGroup;

    for (const p of planets) {
      const radius = p.type === 'station' ? 0.8 : 1.4;
      const geo = p.type === 'station' ? new THREE.OctahedronGeometry(radius) : new THREE.SphereGeometry(radius, 24, 16);
      const mat = new THREE.MeshStandardMaterial({
        color: p.color, roughness: 0.6, metalness: 0.3, emissive: p.color,
        emissiveIntensity: p.unlocked ? 0.3 : 0.1, transparent: !p.unlocked, opacity: p.unlocked ? 1 : 0.6,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.position.x, 0, p.position.z);
      mesh.userData.planetId = p.id;
      staticGroup.add(mesh);
      planetMeshesRef.current.set(p.id, mesh);

      if (p.type === 'planet' && p.id !== currentPlanetId) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 1.6, 0.08, 8, 32),
          new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4, metalness: 0.6, emissive: p.color, emissiveIntensity: 0.2, transparent: true, opacity: 0.5 }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(p.position.x, 0, p.position.z);
        staticGroup.add(ring);
      }

      if (p.id === currentPlanetId) {
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(radius * 1.25, 16, 12),
          new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.15, wireframe: true }),
        );
        halo.position.set(p.position.x, 0, p.position.z);
        staticGroup.add(halo);
      }
    }

    const renderer = new THREE.WebGLRenderer({
      // @ts-ignore
      canvas: { width, height, style: {}, addEventListener: () => {}, removeEventListener: () => {} },
      context: gl,
    } as any);
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    rendererRef.current = renderer;
    clockRef.current = new THREE.Clock();

    const loop = () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
      const t = clockRef.current?.getElapsedTime() ?? 0;
      stars.rotation.y = t * 0.01;
      if (staticGroupRef.current) {
        staticGroupRef.current.children.forEach((child, idx) => {
          if (child instanceof THREE.Mesh && child.userData.planetId) child.rotation.y = t * 0.2 + idx * 0.5;
        });
      }

      const focus = focusTargetRef.current;
      const angle = rotationRef.current;
      const dist = 24;
      const tx = focus?.x ?? 0;
      const tz = focus?.z ?? -6;
      if (!focusedRef.current) focusedRef.current = new THREE.Vector3(tx, 0, tz);
      else {
        focusedRef.current.x += (tx - focusedRef.current.x) * 0.08;
        focusedRef.current.z += (tz - focusedRef.current.z) * 0.08;
      }
      camera.position.set(
        focusedRef.current.x + Math.sin(angle) * dist,
        16,
        focusedRef.current.z + Math.cos(angle) * dist,
      );
      camera.lookAt(focusedRef.current.x, 0, focusedRef.current.z);

      const f = flightRef.current;
      if (shipMeshRef.current && flightGroupRef.current && f) {
        const { from, to } = computeShipSegment(f, planetsRef.current, shipProgressRef.current, fromPosRef.current);
        if (from && to) {
          const lerp = shipProgressRef.current;
          shipMeshRef.current.position.set(from.x + (to.x - from.x) * lerp, 0.5, from.z + (to.z - from.z) * lerp);
        }
      }

      rendererRef.current.render(sceneRef.current, cameraRef.current);
      gl.endFrameEXP();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try {
        const gl = glRef.current;
        if (gl) { gl.endFrameEXP?.(); const ext = (gl as any).getExtension?.('WEBGL_lose_context'); ext?.loseContext?.(); }
      } catch {}
      try { rendererRef.current?.dispose(); } catch {}
      rendererRef.current = null; sceneRef.current = null; cameraRef.current = null; readyRef.current = false;
    };
  }, []);

  // Полёт — группа с линией, чекпоинтами, кораблём
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (flightGroupRef.current) {
      scene.remove(flightGroupRef.current);
      flightGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) { obj.geometry.dispose(); (obj.material as THREE.Material).dispose(); }
      });
      flightGroupRef.current = null;
      shipMeshRef.current = null;
    }
    if (!flight) return;
    const group = new THREE.Group();
    scene.add(group);
    flightGroupRef.current = group;

    const targetPlanet = planets.find((p) => p.id === flight.planetId);
    const points: THREE.Vector3[] = [];
    for (const cp of flight.path) points.push(new THREE.Vector3(cp.position.x, 0, cp.position.z));
    if (targetPlanet) points.push(new THREE.Vector3(targetPlanet.position.x, 0, targetPlanet.position.z));

    if (points.length >= 2) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x5b9dff, transparent: true, opacity: 0.7 });
      group.add(new THREE.Line(lineGeo, lineMat));
    }

    flight.path.forEach((cp, idx) => {
      const color = cp.kind === 'enemy' ? 0xef4444 : 0x22c55e;
      const passed = idx < flight.currentCheckpointIdx;
      const isCurrent = idx === flight.currentCheckpointIdx;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(isCurrent ? 0.35 : 0.25, 12, 8),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: isCurrent ? 1.0 : passed ? 0.3 : 0.5, transparent: !isCurrent && !passed, opacity: isCurrent ? 1 : passed ? 0.5 : 0.7 }),
      );
      sphere.position.set(cp.position.x, 0.4, cp.position.z);
      group.add(sphere);
    });

    const shipMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.3, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x5b9dff, emissive: 0x5b9dff, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.3 }),
    );
    const startPos = computeShipSegment(flight, planets, 0, fromPosRef.current);
    shipMesh.position.set(startPos.from.x, 0.5, startPos.from.z);
    group.add(shipMesh);
    shipMeshRef.current = shipMesh;

    return () => { if (flightGroupRef.current) { scene.remove(flightGroupRef.current); flightGroupRef.current = null; } };
  }, [flight, planets]);

  // Предпросмотр пути (без полёта) — линия + чекпоинты, без корабля
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (previewGroupRef.current) {
      scene.remove(previewGroupRef.current);
      previewGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) { obj.geometry.dispose(); (obj.material as THREE.Material).dispose(); }
      });
      previewGroupRef.current = null;
    }
    if (flight) return; // во время полёта — используется flightGroup
    if (!previewPath || previewPath.length === 0) return;

    const group = new THREE.Group();
    scene.add(group);
    previewGroupRef.current = group;

    // Линия от текущей планеты через чекпоинты к целевой
    const points: THREE.Vector3[] = [];
    if (fromPosRef.current) points.push(new THREE.Vector3(fromPosRef.current.x, 0, fromPosRef.current.z));
    for (const cp of previewPath) points.push(new THREE.Vector3(cp.position.x, 0, cp.position.z));
    if (points.length >= 2) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x5b9dff, transparent: true, opacity: 0.55 });
      group.add(new THREE.Line(lineGeo, lineMat));
    }

    // Чекпоинты — пульсирующие (просто сферы с opacity)
    previewPath.forEach((cp) => {
      const color = cp.kind === 'enemy' ? 0xef4444 : 0x22c55e;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 12, 8),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, transparent: true, opacity: 0.7 }),
      );
      sphere.position.set(cp.position.x, 0.4, cp.position.z);
      group.add(sphere);
    });

    return () => { if (previewGroupRef.current) { scene.remove(previewGroupRef.current); previewGroupRef.current = null; } };
  }, [previewPath, flight]);

  function onGrant(e: GestureResponderEvent) {
    dragRef.current = { startX: e.nativeEvent.pageX, startY: e.nativeEvent.pageY, lastX: e.nativeEvent.pageX, moved: false };
  }
  function onMove(e: GestureResponderEvent) {
    const dx = e.nativeEvent.pageX - dragRef.current.lastX;
    if (Math.abs(e.nativeEvent.pageX - dragRef.current.startX) > 5) dragRef.current.moved = true;
    dragRef.current.lastX = e.nativeEvent.pageX;
    if (dragRef.current.moved) {
      const newAngle = rotationRef.current + dx * 0.01;
      rotationRef.current = newAngle;
      onRotationChange?.(newAngle);
    }
  }
  function onRelease(e: GestureResponderEvent) { if (!dragRef.current.moved) handleTap(e); }
  function handleTap(e: GestureResponderEvent) {
    if (!onPlanetPress) return;
    const camera = cameraRef.current;
    if (!camera) return;
    const { locationX, locationY } = e.nativeEvent;
    const w = sizeRef.current; const h = sizeRef.current;
    const ndcX = (locationX / w) * 2 - 1; const ndcY = -((locationY / h) * 2 - 1);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const meshes = Array.from(planetMeshesRef.current.values());
    const intersects = raycaster.intersectObjects(meshes, false);
    if (intersects.length > 0) {
      const obj = intersects[0].object as THREE.Mesh;
      const planetId = obj.userData.planetId as string | undefined;
      if (planetId) onPlanetPress(planetId);
    }
  }

  return (
    <View style={styles.wrap} onLayout={handleLayout}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
      <View
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onGrant}
        onResponderMove={onMove}
        onResponderRelease={onRelease}
        onResponderTerminate={onRelease}
      />
    </View>
  );
}

function computeShipSegment(flight: Flight, planets: Planet[], progress: number, fromPlanetPosition?: { x: number; z: number }) {
  const targetPlanet = planets.find((p) => p.id === flight.planetId);
  const targetPos = targetPlanet?.position ?? { x: 0, z: 0 };
  if (flight.currentCheckpointIdx < 0) {
    const cp0 = flight.path[0]?.position ?? targetPos;
    const from = fromPlanetPosition ?? cp0;
    return { from, to: cp0 };
  }
  const idx = flight.currentCheckpointIdx;
  const cp = flight.path[idx];
  const nextCp = flight.path[idx + 1];
  if (!cp) return { from: targetPos, to: targetPos };
  if (nextCp) return { from: cp.position, to: nextCp.position };
  return { from: cp.position, to: targetPos };
}

const styles = StyleSheet.create({
  wrap: { flex: 1, overflow: 'hidden', backgroundColor: '#04060f', borderRadius: 12 },
});