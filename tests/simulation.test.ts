import { describe, expect, it } from 'vitest';
import { applyCommand, createWorld, getMetrics, hashWorld, tickWorld, validateWorld } from '../src/simulation/engine';
const run=(w:ReturnType<typeof createWorld>,ticks:number)=>{for(let i=0;i<ticks;i++)tickWorld(w);return w;};
describe('GENESIS simulation',()=>{
  it('generates seeded, valid, inhabited worlds',()=>{const a=createWorld('island');expect(hashWorld(a)).toBe(hashWorld(createWorld('island')));expect(hashWorld(a)).not.toBe(hashWorld(createWorld('other')));expect(a.agents).toHaveLength(50);expect(validateWorld(a).tiles).toHaveLength(96*96);});
  it('repeats a command schedule deterministically',()=>{const a=createWorld('repeat'),b=createWorld('repeat');for(let tick=0;tick<700;tick++){if(tick===200){for(const w of [a,b])applyCommand(w,{id:'rain',kind:'abundance',x:43,y:49});}tickWorld(a);tickWorld(b);}expect(hashWorld(a)).toBe(hashWorld(b));});
  it('resumes active actions and RNG exactly after save/load',()=>{const a=run(createWorld('resume'),337),b=validateWorld(JSON.parse(JSON.stringify(a)));run(a,663);run(b,663);expect(hashWorld(a)).toBe(hashWorld(b));});
  it('conserves resources and money through 10,000 ticks',()=>{const w=createWorld('first-light');run(w,10000);expect(()=>validateWorld(w)).not.toThrow();expect(getMetrics(w).population).toBeGreaterThan(40);expect(w.ledger.foodConsumed).toBeGreaterThan(0);expect(w.ledger.woodConsumed).toBeGreaterThan(0);expect(w.trades).toBeGreaterThan(0);expect(w.history.length).toBeLessThanOrEqual(240);expect(w.events.length).toBeLessThanOrEqual(180);},30000);
  it('rejects malformed and duplicate commands without mutation',()=>{const w=createWorld('commands');const before=hashWorld(w);expect(applyCommand(w,{id:'bad',kind:'spawn',x:-1,y:0}).ok).toBe(false);expect(hashWorld(w)).toBe(before);expect(applyCommand(w,{id:'gift',kind:'abundance',x:43,y:49}).ok).toBe(true);const after=hashWorld(w);expect(applyCommand(w,{id:'gift',kind:'abundance',x:43,y:49}).ok).toBe(false);expect(hashWorld(w)).toBe(after);});
  it('reconciles interventions and adds inhabitants without creating coins',()=>{const w=createWorld('interventions');for(const kind of ['abundance','drought','plant','spawn'] as const)expect(applyCommand(w,{id:kind,kind,x:43,y:49}).ok).toBe(true);expect(w.agents).toHaveLength(51);expect(getMetrics(w).wealth).toBe(600);expect(()=>validateWorld(w)).not.toThrow();});
  it('urgent hunger interrupts an optional activity',()=>{const w=createWorld('hunger'),a=w.agents[0];a.hunger=90;a.inventory.food=2;a.action={kind:'wander',target:null,remaining:99,path:[],reason:'Exploring'};tickWorld(w);expect(a.action.kind).toBe('eat');});
  it('shows a real state difference after a drought with identical starting seed',()=>{const a=createWorld('weather'),b=createWorld('weather');applyCommand(b,{id:'dry',kind:'drought',x:43,y:49});run(a,900);run(b,900);expect(a.ledger.foodProduced).toBeGreaterThan(b.ledger.foodProduced);expect(hashWorld(a)).not.toBe(hashWorld(b));expect(()=>validateWorld(b)).not.toThrow();});
  it('rejects corrupted saves, unknown versions, invalid references and impossible paths',()=>{const w=createWorld('safe');for(const corrupt of [(v:any)=>v.version=99,(v:any)=>v.tiles.pop(),(v:any)=>v.agents[0].inventory.food=-1,(v:any)=>v.agents[0].relationships=[{agentId:99999,trust:30,interactions:1}],(v:any)=>v.agents[0].action.path=[0]]){const copy=structuredClone(w);corrupt(copy);expect(()=>validateWorld(copy)).toThrow();}expect(()=>validateWorld(null)).toThrow();});
});

describe('behavior and multi-seed stability',()=>{
  it('keeps three independent seeds viable and bounded',()=>{
    for(const seed of ['cedar','estuary','stone']){
      const w=run(createWorld(seed),10000);
      expect(()=>validateWorld(w)).not.toThrow();
      expect(getMetrics(w).population).toBeGreaterThan(40);
      for(const a of w.agents){expect(a.memories.length).toBeLessThanOrEqual(16);expect(a.relationships.length).toBeLessThanOrEqual(12);}
    }
  },30000);
  it('recovers from a blocked next path tile',()=>{
    const w=createWorld('blocked'),a=w.agents[0];
    const start=a.y*w.width+a.x,next=start+1;
    w.tiles[next].terrain='water';
    a.action={kind:'wander',target:next,remaining:10,path:[next],reason:'Exploring'};
    while((w.tick+1+a.id)%3!==0)w.tick++;
    tickWorld(w);expect(a.action.kind).toBe('idle');expect(a.x).toBe(start%w.width);
  });
  it('uses personality in otherwise identical decisions',()=>{
    const low=createWorld('traits'),high=structuredClone(low);
    for(const w of [low,high]){
      const a=w.agents[0];a.hunger=10;a.energy=100;a.social=20;a.inventory.food=5;a.inventory.wood=0;
      a.traits.diligence=.8;a.traits.ambition=.1;a.action={kind:'idle',target:null,remaining:0,path:[],reason:''};
      // Keep another inhabitant close, making socializing a feasible action.
      w.agents[1].x=a.x;w.agents[1].y=a.y;
      w.tick=1;
    }
    low.agents[0].traits.sociability=0;high.agents[0].traits.sociability=1;
    tickWorld(low);tickWorld(high);
    expect(low.agents[0].action.kind).toBe('gather-wood');expect(high.agents[0].action.kind).toBe('socialize');
  });
});
