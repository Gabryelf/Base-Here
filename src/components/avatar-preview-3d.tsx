// src/components/ship-preview-3d.tsx
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import { buildShipModel } from '@/game/ship-builder';

type Props = {
  /** id корабля (для конфигурации) */
  shipId: string;
  /** Уровень апгрейда (влияет на цвет и точки) */
  level?: number;
  /** Размер (px) */
  size?: number;
};

/**
 * 3D-модель корабля. Изолирован (без Text/Pressable внутри).
 * Модель собирается через ship-builder (buildShipModel).
 */
export function ShipPreview3D({ shipId, level = 0, size = 280 }: Props) {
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

    // Камера чуть выше и дальше — корабль влезает целиком
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.8, 6.5);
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

    // Модель из фабрики
    const group = buildShipModel(shipId, level);
    scene.add(group);
    groupRef.current = group;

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

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <GLView
        key={`${shipId}-${level}`}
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