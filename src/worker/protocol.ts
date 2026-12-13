import type { SimCommand, World } from '../simulation/types';
export interface SaveData { format: 'genesis-save'; schema: 1; savedAt: string; world: World; pendingCommands: SimCommand[]; }
export type Request =
  | { type: 'init'; session: string; seed: string }
  | { type: 'load'; session: string; data: unknown; requestId: string }
  | { type: 'pause'; session: string; value: boolean }
  | { type: 'speed'; session: string; value: number }
  | { type: 'step'; session: string }
  | { type: 'command'; session: string; command: SimCommand }
  | { type: 'snapshot'; session: string; requestId: string };
export type Response =
  | { type: 'state'; session: string; sequence: number; world: World; paused: boolean; speed: number; tickMs: number; actualTps: number }
  | { type: 'save'; session: string; requestId: string; data: SaveData }
  | { type: 'loaded'; session: string; requestId: string }
  | { type: 'error'; session: string; message: string; requestId?: string }
  | { type: 'notice'; session: string; message: string };
