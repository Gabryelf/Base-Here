// src/components/ship-preview-3d.tsx
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import * as THREE from 'three';

type Props = {
  /** Уровень апгрейда — влияет на цвет/масштаб */
  level?: number;
  /** Размер (px) */
  size?: number;
  /** Уникальный id — если меняется, сцена пересоздаётся */
  shipId?: string;
};

/**
 * 3D-модель корабля из примитивов.
 * Изолирован: внутри только 3D-сцена (без Text/Pressable).
 */
export function ShipPreview3D({ level = 0, size = 240, shipId }: Props) {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const rafRef = useRef<number | null>(null);
  const clockRef = useRef<THREE.Clock | null>(null);
  const readyRef = useRef(false);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    if (readyRef.current) return;
    readyRef.current = true;

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1020);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.6, 5.5);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 1.0);
    dir.position.set(4, 6, 5);
    scene.add(dir);
    const rim = new THREE.DirectionalLight(0x5b9dff, 0.7);
    rim.position.set(-4, -2, 4);
    scene.add(rim);
    const back = new THREE.DirectionalLight(0xa855f7, 0.4);
    back.position.set(0, -3, -5);
    scene.add(back);

    // Группа корабля
    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    // Цвет по уровню: 0 — серый, 1 — синий, 2 — фиолет, 3 — золото
    const shipColor =
      level >= 3 ? 0xffb300 : level === 2 ? 0xa855f7 : level === 1 ? 0x3b82f6 : 0x94a3b8;
    const accentColor = 0x5b9dff;

    const material = new THREE.MeshStandardMaterial({
      color: shipColor,
      roughness: 0.45,
      metalness: 0.55,
      emissive: shipColor,
      emissiveIntensity: 0.15,
    });
    const accentMaterial = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.35,
      metalness: 0.7,
      emissive: accentColor,
      emissiveIntensity: 0.3,
    });
    const engineMaterial = new THREE.MeshStandardMaterial({
      color: 0xffb300,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0xffb300,
      emissiveIntensity: 0.6,
    });

    // Корпус — вытянутый бокс
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.6), material);
    body.position.set(0, 0, 0);
    group.add(body);

    // Нос — конус
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 8), material);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0, 1.8);
    group.add(nose);

    // Крылья — два бокса по бокам
    const wingGeo = new THREE.BoxGeometry(1.4, 0.12, 1.2);
    const leftWing = new THREE.Mesh(wingGeo, material);
    leftWing.position.set(-1.3, -0.05, -0.3);
    leftWing.rotation.z = -0.18;
    group.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, material);
    rightWing.position.set(1.3, -0.05, -0.3);
    rightWing.rotation.z = 0.18;
    group.add(rightWing);

    // Двигатели — два цилиндра сзади
    const engineGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.9, 12);
    const leftEngine = new THREE.Mesh(engineGeo, engineMaterial);
    leftEngine.rotation.x = Math.PI / 2;
    leftEngine.position.set(-0.55, 0, -1.7);
    group.add(leftEngine);

    const rightEngine = new THREE.Mesh(engineGeo, engineMaterial);
    rightEngine.rotation.x = Math.PI / 2;
    rightEngine.position.set(0.55, 0, -1.7);
    group.add(rightEngine);

    // Кабина — сфера сверху
    const cabin = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), accentMaterial);
    cabin.position.set(0, 0.45, 0.4);
    cabin.scale.set(1, 0.7, 1.2);
    group.add(cabin);

    // Антенна — тонкий цилиндр сверху
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), accentMaterial);
    antenna.position.set(0, 0.85, -0.3);
    group.add(antenna);

    // Светящиеся точки на крыльях (по уровню)
    for (let i = 0; i < level + 1; i++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), engineMaterial);
      dot.position.set(-1.9 - i * 0.2, 0.05, -0.3);
      group.add(dot);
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
      if (groupRef.current) {
        groupRef.current.rotation.y = t * 0.4;
        groupRef.current.position.y = Math.sin(t * 0.9) * 0.08;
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

  // Если shipId или level меняются — сцена пересоздаётся (key)
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <GLView
        key={`${shipId ?? 'ship'}-${level}`}
        style={StyleSheet.absoluteFill}
        onContextCreate={onContextCreate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0a1020',
  },
});