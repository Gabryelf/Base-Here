// src/constants/theme.ts
import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0a1020',
    textSecondary: '#4a5670',
    background: '#f4f7fc',
    backgroundElement: '#e8eef8',
    backgroundSelected: '#d6e2f5',
    border: '#c4d2e8',
    accent: '#3b82f6',
    accentText: '#ffffff',
    danger: '#ef4444',
    success: '#22c55e',
    warning: '#f59e0b',
  },
  dark: {
    text: '#eaf1ff',
    textSecondary: '#93a3bf',
    background: '#0a1020',
    backgroundElement: '#141d33',
    backgroundSelected: '#1e2a47',
    border: '#2a3854',
    accent: '#5b9dff',
    accentText: '#0a1020',
    danger: '#f87171',
    success: '#4ade80',
    warning: '#fbbf24',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    serif: 'Georgia, serif',
    rounded: 'system-ui, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
})!;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 24,
  six: 32,
  seven: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;