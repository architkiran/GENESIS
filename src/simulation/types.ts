export type Terrain = 'water' | 'sand' | 'grass' | 'forest' | 'hill';
export type Resource = 'food' | 'wood';
export interface Tile { terrain: Terrain; food: number; wood: number; fertility: number; }
export interface Inventory { food: number; wood: number; coins: number; }
export interface Traits { sociability: number; diligence: number; generosity: number; ambition: number; risk: number; }
export type ActionKind = 'idle' | 'gather-food' | 'gather-wood' | 'eat' | 'rest' | 'trade' | 'socialize' | 'build' | 'wander';
export interface AgentAction { kind: ActionKind; target: number | null; remaining: number; path: number[]; reason: string; }
export interface Memory { tick: number; text: string; eventId: number; }
export interface Relationship { agentId: number; trust: number; interactions: number; }
export interface Agent { id: number; name: string; age: number; x: number; y: number; health: number; hunger: number; energy: number; social: number; traits: Traits; inventory: Inventory; skill: number; action: AgentAction; memories: Memory[]; relationships: Relationship[]; homeId: number | null; communityId: number; alive: boolean; color: string; profession: string; }
export interface Building { id: number; kind: 'home' | 'market' | 'granary' | 'workshop'; x: number; y: number; progress: number; woodRequired: number; name: string; ownerId: number | null; }
export type EventCategory = 'world' | 'economy' | 'social' | 'survival' | 'building' | 'intervention';
export interface WorldEvent { id: number; tick: number; category: EventCategory; title: string; detail: string; agentIds: number[]; x?: number; y?: number; }
export interface HistoryPoint { tick: number; population: number; food: number; wood: number; happiness: number; trades: number; wealth: number; }
export interface Community { id: number; name: string; color: string; x: number; y: number; leaderId: number | null; legitimacy: number; treasury: number; }
export interface Ledger { foodProduced: number; foodConsumed: number; foodIntervention: number; woodProduced: number; woodConsumed: number; woodIntervention: number; initialFood: number; initialWood: number; initialCoins: number; }
export type InterventionKind = 'abundance' | 'drought' | 'plant' | 'spawn';
export interface SimCommand { id: string; kind: InterventionKind; x: number; y: number; }
export interface AppliedCommand extends SimCommand { tick: number; }
export interface World { version: 1; engineVersion: string; seed: string; name: string; width: number; height: number; tick: number; rng: number; tiles: Tile[]; agents: Agent[]; buildings: Building[]; communities: Community[]; events: WorldEvent[]; history: HistoryPoint[]; commands: AppliedCommand[]; nextAgentId: number; nextEventId: number; nextBuildingId: number; trades: number; lastPrice: number; droughtUntil: number; ledger: Ledger; }
export interface WorldMetrics { population: number; food: number; wood: number; happiness: number; wealth: number; homes: number; trades: number; }
export type Overlay = 'none' | 'food' | 'communities';
