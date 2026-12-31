// src/components/map/map-scene-3d.tsx
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import type { Flight, Planet } from '@/game/types';

type Props = {
  planets: Planet[];
  currentPlanetId: string;
  flight: Flight | null;
  size?: number;
};

/**
 * 3D-сцена карты:
 * - звёздное поле (частицы)
 * - планеты (шары с кольцами)
 * - станции (октаэдры)
 * - транзитный путь (линия + чекпоинты)
 * - корабль (куб)
 */
export function MapScene3D({ planets, currentPlanetId, flight, size = 340 }: Props) {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const rafRef = useRef<number | null>(null);
  const clockRef = useRef<THREE.Clock | null>(null);
  const readyRef = useRef(false);

  // Хранилище для обновления динамических объектов
  const flightGroupRef = useRef<THREE.Group | null>(null);
  const shipMeshRef = useRef<THREE.Mesh | null>(null);
  const staticGroupRef = useRef<THREE.Group | null>(null);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    if (readyRef.current) return;
    readyRef.current = true;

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

    // Звёздное поле
    const starCount = 400;
    const starGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80 - 10;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.15,
      transparent: true,
      opacity: 0.8,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Планеты и станции
    const staticGroup = new THREE.Group();
    scene.add(staticGroup);
    staticGroupRef.current = staticGroup;

    for (const p of planets) {
      const radius = p.type === 'station' ? 0.8 : 1.4;
      let geo: THREE.BufferGeometry;
      if (p.type === 'station') {
        geo = new THREE.OctahedronGeometry(radius);
      } else {
        geo = new THREE.SphereGeometry(radius, 24, 16);
      }
      const mat = new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: 0.6,
        metalness: 0.3,
        emissive: p.color,
        emissiveIntensity: p.unlocked ? 0.3 : 0.1,
        transparent: !p.unlocked,
        opacity: p.unlocked ? 1 : 0.6,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.position.x, 0, p.position.z);
      staticGroup.add(mesh);

      // Кольцо у планет
      if (p.type === 'planet' && p.id !== currentPlanetId) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 1.6, 0.08, 8, 32),
          new THREE.MeshStandardMaterial({
            color: p.color,
            roughness: 0.4,
            metalness: 0.6,
            emissive: p.color,
            emissiveIntensity: 0.2,
            transparent: true,
            opacity: 0.5,
          }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(p.position.x, 0, p.position.z);
        staticGroup.add(ring);
      }

      // Текущая планета — обводка/свечение
      if (p.id === currentPlanetId) {
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(radius * 1.25, 16, 12),
          new THREE.MeshBasicMaterial({
            color: 0x22c55e,
            transparent: true,
            opacity: 0.15,
            wireframe: true,
          }),
        );
        halo.position.set(p.position.x, 0, p.position.z);
        staticGroup.add(halo);
      }
    }

    // Рендерер
    const renderer = new THREE.WebGLRenderer({
      // @ts-ignore
      canvas: {
        width,
        height,
        style: {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      context: gl,
    } as any);
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    rendererRef.current = renderer;

    clockRef.current = new THREE.Clock();

    const loop = () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
      const t = clockRef.current?.getElapsedTime() ?? 0;
      // Вращение звёзд (лёгкое)
      stars.rotation.y = t * 0.01;
      // Планеты — лёгкое покачивание
      if (staticGroupRef.current) {
        staticGroupRef.current.children.forEach((child, idx) => {
          if (child instanceof THREE.Mesh) {
            child.rotation.y = t * 0.2 + idx * 0.5;
          }
        });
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
        rendererRef.current?.dispose();
      } catch {}
    };
  }, []);

  // Обновление пути и корабля при изменении flight
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Удалить старую группу полёта
    if (flightGroupRef.current) {
      scene.remove(flightGroupRef.current);
      flightGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      flightGroupRef.current = null;
      shipMeshRef.current = null;
    }

    if (!flight) return;

    const group = new THREE.Group();
    scene.add(group);
    flightGroupRef.current = group;

    // Путь — линия через все чекпоинты + финальную планету
    const targetPlanet = planets.find((p) => p.id === flight.planetId);
    const points: THREE.Vector3[] = [];
    for (const cp of flight.path) {
      points.push(new THREE.Vector3(cp.position.x, 0, cp.position.z));
    }
    if (targetPlanet) {
      points.push(new THREE.Vector3(targetPlanet.position.x, 0, targetPlanet.position.z));
    }

    if (points.length >= 2) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x5b9dff, transparent: true, opacity: 0.7 });
      const line = new THREE.Line(lineGeo, lineMat);
      group.add(line);
    }

    // Чекпоинты — сферы
    flight.path.forEach((cp, idx) => {
      const color = cp.kind === 'enemy' ? 0xef4444 : 0x22c55e;
      const passed = idx < flight.currentCheckpointIdx;
      const isCurrent = idx === flight.currentCheckpointIdx;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(isCurrent ? 0.35 : 0.25, 12, 8),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: isCurrent ? 1.0 : passed ? 0.3 : 0.5,
          transparent: !isCurrent && !passed,
          opacity: isCurrent ? 1 : passed ? 0.5 : 0.7,
        }),
      );
      sphere.position.set(cp.position.x, 0.4, cp.position.z);
      group.add(sphere);
    });

    // Корабль — куб (или простая модель)
    const shipMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.3, 0.9),
      new THREE.MeshStandardMaterial({
        color: 0x5b9dff,
        emissive: 0x5b9dff,
        emissiveIntensity: 0.4,
        metalness: 0.7,
        roughness: 0.3,
      }),
    );
    // Позиция — интерполяция между чекпоинтами (по прогрессу)
    const currentPos = computeShipPosition(flight, planets);
    shipMesh.position.set(currentPos.x, 0.5, currentPos.z);
    group.add(shipMesh);
    shipMeshRef.current = shipMesh;

    return () => {
      if (flightGroupRef.current) {
        scene.remove(flightGroupRef.current);
        flightGroupRef.current = null;
      }
    };
  }, [flight, planets]);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
    </View>
  );
}

/** Вычислить позицию корабля на пути (по текущему чекпоинту) */
function computeShipPosition(flight: Flight, planets: Planet[]): { x: number; z: number } {
  // Если все чекпоинты пройдены — на целевой планете
  if (flight.currentCheckpointIdx >= flight.path.length) {
    const target = planets.find((p) => p.id === flight.planetId);
    return target ? target.position : { x: 0, z: 0 };
  }
  // Иначе — на текущем чекпоинте
  const cp = flight.path[flight.currentCheckpointIdx];
  return cp.position;
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#04060f',
  },
});