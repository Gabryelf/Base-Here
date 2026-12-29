// src/components/avatar-preview-3d.tsx
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import * as THREE from 'three';

type Props = {
  /** Цвет модели (hex) */
  color: number;
  /** Форма: 0..3 */
  shape?: number;
  /** Размер (px) */
  size?: number;
};

/**
 * Маленький 3D-превью одного аватара.
 * Изолирован: внутри нет ни Text, ни Pressable — только 3D-сцена.
 * Безопасен для dynamic-tree (не вызывает removeChild).
 */
export function AvatarPreview3D({ color, shape = 0, size = 140 }: Props) {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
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
    camera.position.set(0, 0, 4);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dir = new THREE.DirectionalLight(0xffffff, 1.0);
    dir.position.set(3, 4, 5);
    scene.add(dir);
    const rim = new THREE.DirectionalLight(color, 0.8);
    rim.position.set(-3, -2, 4);
    scene.add(rim);

    // Геометрия по shape
    let geo: THREE.BufferGeometry;
    switch (shape % 4) {
      case 0:
        geo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
        break;
      case 1:
        geo = new THREE.CylinderGeometry(0.75, 0.75, 1.5, 16);
        break;
      case 2:
        geo = new THREE.ConeGeometry(0.9, 1.7, 16);
        break;
      default:
        geo = new THREE.OctahedronGeometry(1.0);
    }
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.35,
      emissive: color,
      emissiveIntensity: 0.2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    meshRef.current = mesh;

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
      if (meshRef.current) {
        meshRef.current.rotation.y = t * 0.8;
        meshRef.current.rotation.x = Math.sin(t * 0.6) * 0.15;
        meshRef.current.position.y = Math.sin(t * 1.3) * 0.12;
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
        meshRef.current?.geometry.dispose();
        if (meshRef.current) (meshRef.current.material as THREE.Material).dispose();
      } catch {}
      try {
        rendererRef.current?.dispose();
      } catch {}
    };
  }, []);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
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