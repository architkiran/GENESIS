/// <reference lib="webworker" />
import { createWorld, tickWorld, applyCommand, validateWorld } from '../simulation/engine';
import type { World, SimCommand } from '../simulation/types';
import type { Request, Response, SaveData } from './protocol';
const ctx = self as unknown as DedicatedWorkerGlobalScope;
let world: World | null = null;
let session = '', sequence = 0, paused = false, speed = 1;
let pending: SimCommand[] = [];
let lastTime = performance.now(), accumulator = 0, lastEmit = 0, tickMs = 0;
let countedTicks = 0, measureAt = performance.now(), actualTps = 0;
const send = (message: Response) => ctx.postMessage(message);
function emit() {
  if (world) send({ type: 'state', session, sequence: ++sequence, world, paused, speed, tickMs, actualTps });
  lastEmit = performance.now();
}
function advance() {
  if (!world) return;
  const started = performance.now();
  for (const command of pending.splice(0)) {
    const result = applyCommand(world, command);
    if (!result.ok) send({type:'error',session,message:result.error || 'Intervention could not be applied.'});
  }
  tickWorld(world);
  tickMs = performance.now() - started;
  countedTicks++;
}
function saveData(): SaveData {
  if (!world) throw new Error('The world is still loading.');
  return { format: 'genesis-save', schema: 1, savedAt: new Date().toISOString(), world, pendingCommands: pending };
}
function validateSave(input: unknown): {world:World; pending:SimCommand[]} {
  if (!input || typeof input !== 'object') throw new Error('Invalid save file.');
  const data = input as Partial<SaveData>;
  if (data.format !== 'genesis-save' || data.schema !== 1 || !Array.isArray(data.pendingCommands) || data.pendingCommands.length > 100) throw new Error('Unsupported or invalid GENESIS save.');
  const next = validateWorld(data.world);
  for (const c of data.pendingCommands) {
    if (!c || typeof c.id !== 'string' || c.id.length > 200 || !['abundance','drought','plant','spawn'].includes(c.kind) || !Number.isInteger(c.x) || !Number.isInteger(c.y) || c.x<0 || c.y<0 || c.x>=next.width || c.y>=next.height) throw new Error('Invalid pending intervention in save.');
  }
  return {world:next,pending:data.pendingCommands};
}
ctx.onmessage = ({data}: MessageEvent<Request>) => {
  try {
    if (data.type === 'init') {
      const next = createWorld(data.seed);
      world=next; session=data.session; sequence=0; pending=[]; paused=false; speed=1; accumulator=0; lastTime=performance.now(); countedTicks=0; measureAt=lastTime;
      emit(); return;
    }
    if (data.session !== session) return;
    switch (data.type) {
      case 'pause': paused=data.value; accumulator=0; lastTime=performance.now(); emit(); break;
      case 'speed': if (![1,2,5].includes(data.value)) throw new Error('Unsupported speed.'); speed=data.value; emit(); break;
      case 'step': if (paused) {advance(); emit();} break;
      case 'command':
        if (pending.length >= 100) throw new Error('Too many pending interventions. Advance time before adding more.');
        pending.push(data.command);
        if (paused) send({type:'notice',session,message:'Intervention queued. Step or resume time to apply it.'});
        break;
      case 'snapshot': send({type:'save',session,requestId:data.requestId,data:saveData()}); break;
      case 'load': {
        const next = validateSave(data.data);
        world=next.world; pending=next.pending; paused=true; accumulator=0; lastTime=performance.now(); countedTicks=0; actualTps=0;
        send({type:'loaded',session,requestId:data.requestId}); emit(); break;
      }
    }
  } catch (error) {
    send({type:'error',session:data.session,message:error instanceof Error?error.message:'Simulation request failed.',requestId:'requestId' in data?data.requestId:undefined});
  }
};
setInterval(() => {
  const now=performance.now();
  const elapsed=Math.min(250,now-lastTime); lastTime=now;
  if (!world || paused) return;
  accumulator=Math.min(1000,accumulator+elapsed*speed);
  const frameStart=performance.now();
  try {
    while (accumulator >= 100 && performance.now()-frameStart < 12) { advance(); accumulator-=100; }
    if (now-measureAt>=1000) {actualTps=countedTicks*1000/(now-measureAt);countedTicks=0;measureAt=now;}
    if (now-lastEmit>=200) emit();
  } catch(error) {
    paused=true; send({type:'error',session,message:`Simulation paused: ${error instanceof Error?error.message:'unexpected error'}`}); emit();
  }
},20);
