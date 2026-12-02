import type { ThreeStage } from './scenes/ThreeStage';
import type { PixiStage } from './scenes/PixiStage';

export type Engine = 'three' | 'pixi';
export type Settings = Record<string, number | boolean>;
export type Control = {
  key: string;
  label: string;
  type: 'range' | 'toggle' | 'color';
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
};
export type DemoInstance = {
  resize?(): void;
  update(deltaMs: number): void;
  configure(settings: Settings): void;
  destroy(): void;
};
export type DemoDefinition = {
  id: string;
  name: string;
  engine: Engine;
  subtitle: string;
  description: string;
  path: string;
  gif: string;
  defaults: Settings;
  controls: Control[];
  create(stages: { three: ThreeStage; pixi: PixiStage }, settings: Settings): DemoInstance;
};
