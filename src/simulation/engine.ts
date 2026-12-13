import type { Agent, AgentAction, AppliedCommand, Building, EventCategory, SimCommand, World, WorldEvent, WorldMetrics } from './types';

export const ENGINE_VERSION = '0.1.0';
export const TICKS_PER_DAY = 2400;
const EVENT_LIMIT = 180;
const HISTORY_LIMIT = 240;
const MEMORY_LIMIT = 16;
const RELATION_LIMIT = 12;
const NAMES = ['Ada', 'Rowan', 'Mira', 'Orin', 'Lena', 'Felix', 'Iris', 'Theo', 'Nora', 'Jules', 'Sage', 'Elio', 'Aria', 'Finn', 'Cleo', 'Atlas', 'Wren', 'Luca', 'Esme', 'Ravi', 'Noor', 'Ash', 'Cora', 'Emil', 'Lyra', 'Remy', 'Tess', 'Ivo', 'Opal', 'Kit', 'Alma', 'Beau', 'Dara', 'Ezra', 'Faye', 'Hugo', 'Ines', 'Jasper', 'Kira', 'Leon', 'Mae', 'Nico', 'Oona', 'Pax', 'Quinn', 'Rhea', 'Sol', 'Tala', 'Uma', 'Vera'];
const SURNAMES = ['Moss', 'Vale', 'Reed', 'Ashford', 'Brook', 'Alder', 'Finch', 'Wilder', 'Stone', 'Hart'];
const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));
const tileIndex = (w: World, x: number, y: number) => y * w.width + x;
const distance = (a: {x:number;y:number}, b: {x:number;y:number}) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const hashString = (s: string) => { let h = 2166136261; for (let i=0;i<s.length;i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const random = (w: World) => { let n = w.rng; n ^= n << 13; n ^= n >>> 17; n ^= n << 5; w.rng = n >>> 0 || 1; return w.rng / 4294967296; };
const walkable = (w: World, i: number) => i >= 0 && i < w.tiles.length && w.tiles[i].terrain !== 'water';
const idle = (): AgentAction => ({kind:'idle', target:null, remaining:0, path:[], reason:'Looking for the next useful thing to do.'});

function event(w: World, category: EventCategory, title: string, detail: string, agentIds: number[] = [], at?: {x:number;y:number}): WorldEvent {
  const e: WorldEvent = {id:w.nextEventId++, tick:w.tick, category, title, detail, agentIds, ...(at ? {x:at.x,y:at.y} : {})};
  w.events.push(e);
  if (w.events.length > EVENT_LIMIT) w.events.splice(0, w.events.length - EVENT_LIMIT);
  for (const id of agentIds) {
    const a = w.agents.find(a => a.id === id);
    if (a) { a.memories.push({tick:w.tick,text:detail,eventId:e.id}); if(a.memories.length>MEMORY_LIMIT) a.memories.shift(); }
  }
  return e;
}

function newAgent(w: World, x: number, y: number, initial = false): Agent {
  const id = w.nextAgentId++;
  const community = w.communities.reduce((a,b)=>distance(a,{x,y})<=distance(b,{x,y})?a:b);
  return {
    id, name:`${NAMES[(id-1)%NAMES.length]} ${SURNAMES[Math.floor(random(w)*SURNAMES.length)]}`, age:18+Math.floor(random(w)*40),
    x,y,health:100,hunger:12+random(w)*35,energy:65+random(w)*35,social:35+random(w)*50,
    traits:{sociability:random(w),diligence:random(w),generosity:random(w),ambition:random(w),risk:random(w)},
    inventory:{food:initial?2:0,wood:0,coins:initial?12:0},skill:0,action:idle(),memories:[],relationships:[],homeId:null,
    communityId:community.id,alive:true,color:community.color,profession:'Settler',
  };
}

export function createWorld(seed = 'first-light'): World {
  const w: World = {
    version:1,engineVersion:ENGINE_VERSION,seed:seed.trim().slice(0,80)||'first-light',name:'The First Light',width:96,height:96,tick:0,
    rng:hashString(seed)||1,tiles:[],agents:[],buildings:[],communities:[
      {id:1,name:'Hearthhaven',color:'#e7ba78',x:43,y:49,leaderId:null,legitimacy:65,treasury:0},
      {id:2,name:'Alderbrook',color:'#96c8b1',x:60,y:36,leaderId:null,legitimacy:65,treasury:0}],
    events:[],history:[],commands:[],nextAgentId:1,nextEventId:1,nextBuildingId:1,trades:0,lastPrice:1,droughtUntil:0,
    ledger:{foodProduced:0,foodConsumed:0,foodIntervention:0,woodProduced:0,woodConsumed:0,woodIntervention:0,initialFood:0,initialWood:0,initialCoins:0},
  };
  const phase=random(w)*Math.PI*2;
  for(let y=0;y<w.height;y++) for(let x=0;x<w.width;x++) {
    const rx=(x-48)/44, ry=(y-48)/41, angle=Math.atan2(ry,rx);
    const coast=Math.sqrt(rx*rx+ry*ry)+Math.sin(angle*5+phase)*.055+Math.sin(x*.19+y*.12)*.025;
    const river=Math.abs(x-(72+Math.sin(y*.1)*3))<1.5 && y>12 && y<83 && Math.abs(y-36)>2 && Math.abs(y-61)>2;
    const r=random(w), fertile=.35+.6*random(w);
    const terrain = coast>1 || river ? 'water' : coast>.94?'sand':r<.23?'forest':r>.97?'hill':'grass';
    w.tiles.push({terrain,food:terrain==='grass'&&r<.48?4+Math.floor(random(w)*9):terrain==='forest'?2:0,wood:terrain==='forest'?12+Math.floor(random(w)*15):0,fertility:terrain==='water'||terrain==='sand'?0:fertile});
  }
  // Clear settlement plots and their connecting road, preserving nearby natural stocks.
  for(const c of w.communities) for(let dy=-6;dy<=6;dy++) for(let dx=-6;dx<=6;dx++) {
    if(Math.abs(dx)<=1||Math.abs(dy)<=1) {const t=w.tiles[tileIndex(w,c.x+dx,c.y+dy)];t.terrain='grass';t.food=0;t.wood=0;}
  }
  for(let x=43;x<=60;x++){ const t=w.tiles[tileIndex(w,x,49)];t.terrain='grass';t.food=0;t.wood=0; }
  for(let y=36;y<=49;y++){ const t=w.tiles[tileIndex(w,60,y)];t.terrain='grass';t.food=0;t.wood=0; }
  for(const c of w.communities) {
    const plans: Array<[Building['kind'],number,number,string,number]> = [
      ['market',0,0,`${c.name} Exchange`,1],['granary',3,0,'Common Granary',1],
      ['home',-3,-3,'Willow House',1],['home',3,-3,'Alder House',1],['home',-3,3,'Meadow House',1],
      ['workshop',3,3,'Community Workshop',.15],['home',-6,0,'New Homestead',0],
    ];
    for(const [kind,dx,dy,name,progress] of plans){ const x=c.x+dx,y=c.y+dy; const t=w.tiles[tileIndex(w,x,y)];t.terrain='grass';t.food=0;t.wood=0;w.buildings.push({id:w.nextBuildingId++,kind,x,y,progress,woodRequired:kind==='workshop'?40:24,name,ownerId:null}); }
  }
  for(let i=0;i<50;i++) {
    const c=w.communities[i<30?0:1]; let x=c.x,y=c.y;
    for(let tries=0;tries<20;tries++){x=c.x+Math.floor(random(w)*11)-5;y=c.y+Math.floor(random(w)*11)-5;if(walkable(w,tileIndex(w,x,y)))break;}
    w.agents.push(newAgent(w,x,y,true));
  }
  assignHomes(w);
  for(const c of w.communities) c.leaderId=w.agents.find(a=>a.communityId===c.id)?.id??null;
  w.ledger.initialFood=w.tiles.reduce((s,t)=>s+t.food,0)+w.agents.reduce((s,a)=>s+a.inventory.food,0);
  w.ledger.initialWood=w.tiles.reduce((s,t)=>s+t.wood,0);
  w.ledger.initialCoins=w.agents.reduce((s,a)=>s+a.inventory.coins,0);
  event(w,'world','A world awakens','Fifty settlers arrive on an island with finite resources and a future of their own.',[],{x:48,y:45});
  recordHistory(w);
  return w;
}

function assignHomes(w: World) {
  const occupancy=new Map<number,number>();
  for(const a of w.agents) if(a.alive&&a.homeId!==null)occupancy.set(a.homeId,(occupancy.get(a.homeId)||0)+1);
  for(const a of w.agents) if(a.alive&&a.homeId===null){
    const homes=w.buildings.filter(b=>b.kind==='home'&&b.progress>=1&&(occupancy.get(b.id)||0)<4).sort((a1,b)=>distance(a,a1)-distance(a,b)||a1.id-b.id);
    if(homes[0]){a.homeId=homes[0].id;occupancy.set(homes[0].id,(occupancy.get(homes[0].id)||0)+1);}
  }
}

/** Deterministic bounded BFS; returns a reachable path, including a zero-step path at start. */
function findPath(w: World, a: Agent, predicate:(index:number)=>boolean, maxDistance=30): {target:number;path:number[]}|null {
  const start=tileIndex(w,a.x,a.y);
  if(predicate(start))return{target:start,path:[]};
  const seen=new Set<number>([start]), parents=new Map<number,number>(), queue=[start];
  for(let cursor=0;cursor<queue.length;cursor++) {
    const i=queue[cursor],x=i%w.width,y=Math.floor(i/w.width);
    if(Math.abs(x-a.x)+Math.abs(y-a.y)>=maxDistance)continue;
    for(const j of [y>0?i-w.width:-1,x<w.width-1?i+1:-1,y<w.height-1?i+w.width:-1,x>0?i-1:-1]) {
      if(!walkable(w,j)||seen.has(j))continue;
      seen.add(j);parents.set(j,i);
      if(predicate(j)){const path=[j];let p=j;while(parents.get(p)!==start){p=parents.get(p)!;path.push(p);}path.reverse();return{target:j,path};}
      queue.push(j);
    }
  }
  return null;
}

function reservation(w: World, a: Agent, index:number, kind:'gather-food'|'gather-wood') {
  return w.agents.some(b=>b.alive&&b.id!==a.id&&b.action.kind===kind&&b.action.target===index);
}
function setAction(a:Agent,kind:AgentAction['kind'],target:number|null,path:number[],remaining:number,reason:string){a.action={kind,target,path,remaining,reason};}

function chooseAction(w:World,a:Agent) {
  const {food,wood}=a.inventory;
  const candidates: Array<{score:number;run:()=>boolean}> = [];
  if(food>0&&a.hunger>26)candidates.push({score:a.hunger*2,run:()=>{setAction(a,'eat',null,[],8,'Eating from personal supplies because hunger is rising.');return true;}});
  if(a.energy<65)candidates.push({score:(100-a.energy)*(a.energy<20?2.3:1),run:()=>{
    const home=w.buildings.find(b=>b.id===a.homeId);const path=home?findPath(w,a,i=>i===tileIndex(w,home.x,home.y)):null;
    setAction(a,'rest',home?.id??null,path?.path??[],45,'Resting to recover energy'+(home?' in a shared home.':'; no shelter is available yet.'));return true;
  }});
  if(food<5&&food+wood<14)candidates.push({score:food===0?75+a.hunger:35+a.hunger*.55+a.traits.diligence*16-food*7,run:()=>{
    const path=findPath(w,a,i=>w.tiles[i].food>0&&!reservation(w,a,i,'gather-food'));
    if(!path)return false;setAction(a,'gather-food',path.target,path.path,18-Math.min(8,Math.floor(a.skill/15)),'Gathering reachable food to keep a reserve for future meals.');return true;
  }});
  const seller=w.agents.filter(b=>b.alive&&b.id!==a.id&&b.inventory.food>=4&&distance(a,b)<=8).sort((b,c)=>distance(a,b)-distance(a,c)||b.id-c.id)[0];
  if(seller&&food<2&&a.inventory.coins>=1)candidates.push({score:food===0?90+a.hunger:30+a.hunger*.8,run:()=>{
    const path=findPath(w,a,i=>i===tileIndex(w,seller.x,seller.y));if(!path)return false;setAction(a,'trade',seller.id,path.path,8,'Buying surplus food from a nearby settler instead of gathering.');return true;
  }});
  const projects=w.buildings.filter(b=>b.progress<1).sort((b,c)=>distance(a,b)-distance(a,c)||b.id-c.id);
  if(projects.length&&wood>0)candidates.push({score:42+a.traits.diligence*35+wood*3,run:()=>{
    const project=projects[0], path=findPath(w,a,i=>i===tileIndex(w,project.x,project.y));if(!path)return false;setAction(a,'build',project.id,path.path,20,'Contributing carried timber to a community construction project.');return true;
  }});
  if(wood<6&&food+wood<14&&projects.length)candidates.push({score:28+a.traits.diligence*28+a.traits.ambition*12-wood*3,run:()=>{
    const path=findPath(w,a,i=>w.tiles[i].wood>0&&!reservation(w,a,i,'gather-wood'));if(!path)return false;setAction(a,'gather-wood',path.target,path.path,22,'Harvesting timber because the settlement has unfinished buildings.');return true;
  }});
  if(a.social<75)candidates.push({score:(100-a.social)*(.4+a.traits.sociability*.7),run:()=>{
    const others=w.agents.filter(b=>b.alive&&b.id!==a.id&&distance(a,b)<10).sort((b,c)=>distance(a,b)-distance(a,c)||b.id-c.id);
    if(!others.length)return false;
    const friend=others[Math.floor(random(w)*Math.min(3,others.length))],path=findPath(w,a,i=>i===tileIndex(w,friend.x,friend.y));
    if(!path)return false;setAction(a,'socialize',friend.id,path.path,16,'Seeking company because social connection is running low.');return true;
  }});
  candidates.sort((a,b)=>b.score-a.score);
  for(const candidate of candidates)if(candidate.run())return;
  const dx=Math.floor(random(w)*13)-6,dy=Math.floor(random(w)*13)-6;
  const x=clamp(a.x+dx,0,w.width-1),y=clamp(a.y+dy,0,w.height-1);
  const path=findPath(w,a,i=>i===tileIndex(w,x,y),14);
  setAction(a,'wander',path?.target??null,path?.path??[],20,'Exploring nearby land while immediate needs are met.');
}

function relate(a:Agent,b:Agent,amount:number) {
  let r=a.relationships.find(r=>r.agentId===b.id);
  if(!r){if(a.relationships.length>=RELATION_LIMIT)a.relationships.sort((a,b)=>b.interactions-a.interactions||a.agentId-b.agentId).pop();r={agentId:b.id,trust:50,interactions:0};a.relationships.push(r);}
  r.trust=clamp(r.trust+amount);r.interactions++;
  return r;
}

function finishAction(w:World,a:Agent) {
  const action=a.action;
  switch(action.kind){
    case 'gather-food': case 'gather-wood': {
      if(action.target===null)break;
      const tile=w.tiles[action.target],key=action.kind==='gather-food'?'food':'wood';
      if(!tile||tileIndex(w,a.x,a.y)!==action.target)break;
      const amount=Math.min(tile[key],3,14-a.inventory.food-a.inventory.wood);
      if(amount>0){tile[key]-=amount;a.inventory[key]+=amount;a.skill=Math.min(100,a.skill+.25);a.profession=key==='food'?'Forager':'Woodcutter';}
      break;
    }
    case 'eat': if(a.inventory.food>0){a.inventory.food--;w.ledger.foodConsumed++;a.hunger=clamp(a.hunger-34);} break;
    case 'rest': a.energy=clamp(a.energy+(a.homeId?38:26));a.health=clamp(a.health+2);break;
    case 'build': {
      const b=w.buildings.find(b=>b.id===action.target);
      if(!b||b.progress>=1||distance(a,b)>1)break;
      const amount=Math.min(a.inventory.wood,4,Math.ceil((1-b.progress)*b.woodRequired-1e-8));
      if(amount>0){a.inventory.wood-=amount;w.ledger.woodConsumed+=amount;b.progress=Math.min(1,b.progress+amount/b.woodRequired);a.profession='Builder';}
      if(b.progress>1-1e-8){b.progress=1;assignHomes(w);event(w,'building',`${b.name} is complete`,`${a.name} placed the final timber. ${b.kind==='home'?'Four settlers can now share this shelter.':'A new landmark joins the settlement.'}`,[a.id],b);}
      break;
    }
    case 'trade': {
      const b=w.agents.find(b=>b.id===action.target&&b.alive);
      if(!b||distance(a,b)>2||b.inventory.food<3)break;
      const price=clamp(Math.round(1+(a.hunger>65?1:0)+(b.inventory.food<4?1:0)-b.traits.generosity),1,3);
      if(a.inventory.coins<price||a.inventory.food+a.inventory.wood>=14)break;
      a.inventory.coins-=price;b.inventory.coins+=price;b.inventory.food--;a.inventory.food++;w.trades++;w.lastPrice=price;
      relate(a,b,3);relate(b,a,2);b.profession='Trader';
      event(w,'economy','A trade closes',`${a.name} bought one food from ${b.name} for ${price} coin${price===1?'':'s'}.`,[a.id,b.id],a);break;
    }
    case 'socialize': {
      const b=w.agents.find(b=>b.id===action.target&&b.alive);if(!b||distance(a,b)>2)break;
      const r=relate(a,b,4);relate(b,a,3);a.social=clamp(a.social+32);b.social=clamp(b.social+18);
      if(r.interactions===3)event(w,'social','A friendship takes root',`${a.name} and ${b.name} have spent time together repeatedly. Their trust is growing.`,[a.id,b.id],a);
      break;
    }
  }
  a.action=idle();
}

function updateAgent(w:World,a:Agent) {
  if(!a.alive)return;
  a.hunger=clamp(a.hunger+.055);a.energy=clamp(a.energy-(a.action.kind==='rest'?.002:.025));a.social=clamp(a.social-.03);
  if(a.hunger>95)a.health=clamp(a.health-.13);else if(a.hunger<65)a.health=clamp(a.health+.025);
  if(a.energy<2)a.health=clamp(a.health-.015);
  if(a.health<=0){a.alive=false;a.action=idle();event(w,'survival',`${a.name} has died`,'Prolonged unmet needs exhausted their health. Their remaining possessions stay with their estate.',[a.id],a);return;}
  if(a.hunger>85&&a.inventory.food>0&&a.action.kind!=='eat')setAction(a,'eat',null,[],6,'Urgent hunger interrupts the previous activity.');
  if(a.action.kind==='idle'){if((w.tick+a.id)%3===0)chooseAction(w,a);return;}
  if(a.action.path.length){
    if((w.tick+a.id)%3!==0)return;
    const next=a.action.path.shift()!;
    if(!walkable(w,next)||distance(a,{x:next%w.width,y:Math.floor(next/w.width)})!==1){a.action=idle();return;}
    a.x=next%w.width;a.y=Math.floor(next/w.width);return;
  }
  a.action.remaining--;
  if(a.action.remaining<=0)finishAction(w,a);
}

function constructionDemand(w:World) {
  const population=w.agents.filter(a=>a.alive).length;
  const homes=w.buildings.filter(b=>b.kind==='home');
  if(homes.length*4>=population||homes.some(b=>b.progress<1))return;
  const community=w.communities[Math.floor(random(w)*w.communities.length)];
  for(let attempt=0;attempt<30;attempt++){
    const x=community.x+Math.floor(random(w)*17)-8,y=community.y+Math.floor(random(w)*17)-8;
    if(!walkable(w,tileIndex(w,x,y))||w.buildings.some(b=>distance(b,{x,y})<3))continue;
    w.buildings.push({id:w.nextBuildingId++,kind:'home',x,y,progress:0,woodRequired:24,name:`${community.name} Homestead ${homes.length+1}`,ownerId:null});
    event(w,'building','A new home is planned',`${population} inhabitants share ${homes.filter(b=>b.progress===1).length} completed homes. The settlement begins a new building project.`,[],{x,y});break;
  }
}

function electLeaders(w:World) {
  for(const c of w.communities){
    const members=w.agents.filter(a=>a.alive&&a.communityId===c.id);
    if(!members.length){c.leaderId=null;c.legitimacy=0;continue;}
    const scores=members.map(a=>({a,score:members.reduce((sum,b)=>sum+(b.relationships.find(r=>r.agentId===a.id)?.trust??40),0)+a.traits.diligence*10}));
    scores.sort((a,b)=>b.score-a.score||a.a.id-b.a.id);
    const selected=scores[0].a;
    const old=c.leaderId;c.leaderId=selected.id;
    c.legitimacy=members.reduce((s,a)=>s+(100-a.hunger+a.social)/2,0)/members.length;
    if(old!==selected.id)event(w,'social',`${c.name} chooses a representative`,`${selected.name} received the strongest trust-weighted support among ${members.length} residents.`,[selected.id],c);
  }
}

function recordHistory(w:World){const m=getMetrics(w);w.history.push({tick:w.tick,population:m.population,food:m.food,wood:m.wood,happiness:m.happiness,trades:m.trades,wealth:m.wealth});if(w.history.length>HISTORY_LIMIT)w.history.shift();}

export function tickWorld(w:World):void {
  w.tick++;
  for(const a of w.agents)updateAgent(w,a);
  if(w.tick%100===0&&w.tick>=w.droughtUntil){
    // Regrowth is an explicit, bounded source. Each tick samples a subset of land.
    for(let n=0;n<180;n++){
      const tile=w.tiles[Math.floor(random(w)*w.tiles.length)];
      if(tile.fertility>.45&&tile.food<10&&tile.terrain!=='water'&&tile.terrain!=='sand'){tile.food++;w.ledger.foodProduced++;}
      if(tile.terrain==='forest'&&tile.wood<24){tile.wood++;w.ledger.woodProduced++;}
    }
  }
  if(w.tick===w.droughtUntil&&w.droughtUntil>0)event(w,'world','The dry spell ends','Natural food and forest regeneration resume across the island.');
  if(w.tick%300===0){constructionDemand(w);recordHistory(w);}
  if(w.tick%TICKS_PER_DAY===0)electLeaders(w);
}

export function applyCommand(w:World,command:SimCommand):{ok:boolean;error?:string} {
  if(!command||typeof command.id!=='string'||command.id.length<1||command.id.length>100||!['abundance','drought','plant','spawn'].includes(command.kind))return{ok:false,error:'Invalid intervention.'};
  if(!Number.isInteger(command.x)||!Number.isInteger(command.y)||command.x<0||command.y<0||command.x>=w.width||command.y>=w.height)return{ok:false,error:'Choose a location inside the world.'};
  if(w.commands.some(c=>c.id===command.id))return{ok:false,error:'This intervention has already been applied.'};
  if(w.commands.length>=5000)return{ok:false,error:'This world has reached its 5,000-intervention limit.'};
  if(!walkable(w,tileIndex(w,command.x,command.y)))return{ok:false,error:'Choose a location on land.'};
  if(command.kind==='spawn'&&w.agents.length>=200)return{ok:false,error:'The current world supports at most 200 inhabitants, including estates.'};
  const applied:AppliedCommand={id:command.id,kind:command.kind,x:command.x,y:command.y,tick:w.tick};
  w.commands.push(applied);
  if(command.kind==='spawn'){
    const a=newAgent(w,command.x,command.y);w.agents.push(a);assignHomes(w);
    event(w,'intervention','A new arrival',`${a.name} joins the world without created money or supplies.`,[a.id],a);
  }else if(command.kind==='drought'){
    let removed=0;
    for(let y=Math.max(0,command.y-8);y<=Math.min(w.height-1,command.y+8);y++)for(let x=Math.max(0,command.x-8);x<=Math.min(w.width-1,command.x+8);x++){
      const t=w.tiles[tileIndex(w,x,y)],amount=Math.ceil(t.food*.85);t.food-=amount;removed+=amount;
    }
    w.ledger.foodIntervention-=removed;w.droughtUntil=Math.max(w.droughtUntil,w.tick+1800);
    event(w,'intervention','A dry spell begins',`${removed} wild food was lost near the selected location. Regeneration pauses island-wide for at least 18 in-world hours.`,[],command);
  }else {
    let added=0;
    for(let y=Math.max(0,command.y-4);y<=Math.min(w.height-1,command.y+4);y++)for(let x=Math.max(0,command.x-4);x<=Math.min(w.width-1,command.x+4);x++){
      const t=w.tiles[tileIndex(w,x,y)];if(t.terrain==='water'||t.terrain==='sand')continue;
      if(command.kind==='abundance'){const amount=Math.max(0,18-t.food);t.food+=amount;added+=amount;}
      else{const amount=Math.max(0,24-t.wood);t.terrain='forest';t.wood+=amount;added+=amount;}
    }
    if(command.kind==='abundance')w.ledger.foodIntervention+=added;else w.ledger.woodIntervention+=added;
    event(w,'intervention',command.kind==='abundance'?'A gift of abundance':'A forest takes root',`${added} ${command.kind==='abundance'?'food':'wood'} added to the selected area.`,[],command);
  }
  return{ok:true};
}

export function getMetrics(w:World):WorldMetrics {
  const alive=w.agents.filter(a=>a.alive);
  return{population:alive.length,food:alive.reduce((s,a)=>s+a.inventory.food,0),wood:alive.reduce((s,a)=>s+a.inventory.wood,0),
    happiness:alive.length?alive.reduce((s,a)=>s+(100-a.hunger+a.energy+a.social)/3,0)/alive.length:0,
    wealth:w.agents.reduce((s,a)=>s+a.inventory.coins,0)+w.communities.reduce((s,c)=>s+c.treasury,0),
    homes:w.buildings.filter(b=>b.kind==='home'&&b.progress>=1).length,trades:w.trades};
}

export function hashWorld(w:World):string{return hashString(JSON.stringify(w)).toString(16).padStart(8,'0');}

/** Strict enough to protect both the worker and renderer from malformed imported state. */
export function validateWorld(value:unknown):World {
  const fail=(s:string):never=>{throw new Error(`Invalid GENESIS save: ${s}`);};
  const object=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))fail('expected an object');return v as Record<string,unknown>;};
  const num=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER,integer=false):number=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))fail('number out of range');return v as number;};
  const text=(v:unknown,max=1000)=>{if(typeof v!=='string'||v.length>max)fail('invalid text');return v as string;};
  const array=(v:unknown,max:number):unknown[]=>{if(!Array.isArray(v)||v.length>max)fail('invalid collection size');return v as unknown[];};
  const root=object(value);
  if(root.version!==1||root.engineVersion!==ENGINE_VERSION)fail('unsupported engine or schema version');
  if(root.width!==96||root.height!==96)fail('unsupported world dimensions');
  num(root.tick,0,Number.MAX_SAFE_INTEGER,true);num(root.rng,1,4294967295,true);text(root.seed,80);text(root.name,100);
  const tiles=array(root.tiles,9216);if(tiles.length!==9216)fail('incorrect tile count');
  for(const v of tiles){const t=object(v);if(!['water','sand','grass','forest','hill'].includes(String(t.terrain)))fail('unknown terrain');num(t.food,0,100000,true);num(t.wood,0,100000,true);num(t.fertility,0,1);}
  const coords=(v:Record<string,unknown>)=>{num(v.x,0,95,true);num(v.y,0,95,true);};
  const nullableId=(v:unknown)=>{if(v!==null)num(v,1,Number.MAX_SAFE_INTEGER,true);};
  const communities=array(root.communities,10);if(!communities.length)fail('missing communities');const communityIds=new Set<number>();
  for(const v of communities){const c=object(v);const id=num(c.id,1,100,true);if(communityIds.has(id))fail('duplicate community');communityIds.add(id);text(c.name,100);text(c.color,30);coords(c);nullableId(c.leaderId);num(c.legitimacy,0,100);num(c.treasury);}
  const buildings=array(root.buildings,500);const buildingIds=new Set<number>();
  for(const v of buildings){const b=object(v);const id=num(b.id,1,Number.MAX_SAFE_INTEGER,true);if(buildingIds.has(id))fail('duplicate building');buildingIds.add(id);if(!['home','market','granary','workshop'].includes(String(b.kind)))fail('unknown building');coords(b);num(b.progress,0,1);num(b.woodRequired,1,10000,true);text(b.name,100);nullableId(b.ownerId);}
  const agents=array(root.agents,200);const agentIds=new Set<number>();
  for(const v of agents){
    const a=object(v);const id=num(a.id,1,Number.MAX_SAFE_INTEGER,true);if(agentIds.has(id))fail('duplicate inhabitant');agentIds.add(id);text(a.name,100);num(a.age,0,150);coords(a);
    if((tiles[(a.y as number)*96+(a.x as number)] as {terrain:string}).terrain==='water')fail('inhabitant on water');
    for(const key of ['health','hunger','energy','social','skill'])num(a[key],0,100);
    const traits=object(a.traits);for(const key of ['sociability','diligence','generosity','ambition','risk'])num(traits[key],0,1);
    const inv=object(a.inventory);for(const key of ['food','wood','coins'])num(inv[key],0,1000000,true);
    nullableId(a.homeId);if(a.homeId!==null&&!buildingIds.has(a.homeId as number))fail('missing home');
    if(!communityIds.has(num(a.communityId,1,100,true)))fail('missing community');
    if(typeof a.alive!=='boolean')fail('invalid life state');text(a.color,30);text(a.profession,100);
    const act=object(a.action);if(!['idle','gather-food','gather-wood','eat','rest','trade','socialize','build','wander'].includes(String(act.kind)))fail('unknown action');
    if(act.target!==null)num(act.target,0,Number.MAX_SAFE_INTEGER,true);num(act.remaining,0,100000,true);text(act.reason,1000);
    let last=(a.y as number)*96+(a.x as number);
    for(const p of array(act.path,9216)){const i=num(p,0,9215,true);const dx=Math.abs(i%96-last%96),dy=Math.abs(Math.floor(i/96)-Math.floor(last/96));if(dx+dy!==1||(tiles[i] as {terrain:string}).terrain==='water')fail('invalid movement path');last=i;}
    for(const m of array(a.memories,MEMORY_LIMIT)){const e=object(m);num(e.tick,0,root.tick as number,true);text(e.text,1500);num(e.eventId,1,Number.MAX_SAFE_INTEGER,true);}
    for(const r of array(a.relationships,RELATION_LIMIT)){const edge=object(r);num(edge.agentId,1,Number.MAX_SAFE_INTEGER,true);num(edge.trust,0,100);num(edge.interactions,0,Number.MAX_SAFE_INTEGER,true);}
  }
  for(const v of agents){const a=object(v);for(const r of a.relationships as Array<{agentId:number}>)if(!agentIds.has(r.agentId))fail('missing relationship target');const act=object(a.action);if(act.target!==null){if(['gather-food','gather-wood','wander'].includes(act.kind as string))num(act.target,0,9215,true);if(['trade','socialize'].includes(act.kind as string)&&!agentIds.has(act.target as number))fail('missing action partner');if(['build','rest'].includes(act.kind as string)&&!buildingIds.has(act.target as number))fail('missing action building');}}
  for(const v of communities){const c=object(v);if(c.leaderId!==null&&!agentIds.has(c.leaderId as number))fail('missing representative');}
  for(const v of buildings){const b=object(v);if(b.ownerId!==null&&!agentIds.has(b.ownerId as number))fail('missing building owner');}
  let lastEventId=0;
  for(const v of array(root.events,EVENT_LIMIT)){const e=object(v);const id=num(e.id,1,Number.MAX_SAFE_INTEGER,true);if(id<=lastEventId)fail('unordered event IDs');lastEventId=id;num(e.tick,0,root.tick as number,true);if(!['world','economy','social','survival','building','intervention'].includes(String(e.category)))fail('unknown event category');text(e.title,200);text(e.detail,1500);for(const id of array(e.agentIds,200))if(!agentIds.has(num(id,1,Number.MAX_SAFE_INTEGER,true)))fail('missing event inhabitant');if(e.x!==undefined||e.y!==undefined)coords(e);}
  for(const v of array(root.history,HISTORY_LIMIT)){const h=object(v);num(h.tick,0,root.tick as number,true);num(h.population,0,200,true);num(h.happiness,0,100);for(const key of ['food','wood','trades','wealth'])num(h[key]);}
  const commandIds=new Set<string>();for(const v of array(root.commands,5000)){const c=object(v);const id=text(c.id,100);if(!id||commandIds.has(id))fail('duplicate command ID');commandIds.add(id);if(!['abundance','drought','plant','spawn'].includes(String(c.kind)))fail('unknown intervention');coords(c);num(c.tick,0,root.tick as number,true);}
  for(const key of ['nextAgentId','nextEventId','nextBuildingId'])num(root[key],1,Number.MAX_SAFE_INTEGER,true);
  if((root.nextAgentId as number)<=Math.max(0,...agentIds)||(root.nextBuildingId as number)<=Math.max(0,...buildingIds)||(root.nextEventId as number)<=lastEventId)fail('invalid next ID');
  num(root.trades,0,Number.MAX_SAFE_INTEGER,true);num(root.lastPrice,1,3);num(root.droughtUntil,0,Number.MAX_SAFE_INTEGER,true);
  const ledger=object(root.ledger);for(const key of ['foodProduced','foodConsumed','foodIntervention','woodProduced','woodConsumed','woodIntervention','initialFood','initialWood','initialCoins'])num(ledger[key],key.endsWith('Intervention')?-Number.MAX_SAFE_INTEGER:0,Number.MAX_SAFE_INTEGER,true);
  const w=value as World;
  const food=w.tiles.reduce((s,t)=>s+t.food,0)+w.agents.reduce((s,a)=>s+a.inventory.food,0);
  const wood=w.tiles.reduce((s,t)=>s+t.wood,0)+w.agents.reduce((s,a)=>s+a.inventory.wood,0);
  if(food!==w.ledger.initialFood+w.ledger.foodProduced+w.ledger.foodIntervention-w.ledger.foodConsumed)fail('food ledger does not reconcile');
  if(wood!==w.ledger.initialWood+w.ledger.woodProduced+w.ledger.woodIntervention-w.ledger.woodConsumed)fail('wood ledger does not reconcile');
  if(getMetrics(w).wealth!==w.ledger.initialCoins)fail('currency ledger does not reconcile');
  return structuredClone(w);
}
