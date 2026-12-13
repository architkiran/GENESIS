import { useCallback, useEffect, useRef, useState } from 'react';
import type { World, InterventionKind } from '../simulation/types';
import type { Request, Response, SaveData } from './protocol';
import {readSave,writeSave} from '../persistence/storage';
interface Pending {resolve:(data:SaveData|undefined)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>;}
export function useSimulation() {
  const [world,setWorld]=useState<World|null>(null), [paused,setPausedState]=useState(false), [speed,setSpeedState]=useState(1);
  const [error,setError]=useState<string|null>(null),[notice,setNotice]=useState<string|null>(null);
  const [performanceState,setPerformance]=useState({tickMs:0,actualTps:0});
  const worker=useRef<Worker|null>(null),session=useRef(''),sequence=useRef(0),pending=useRef(new Map<string,Pending>()),isPaused=useRef(false),wasRunning=useRef(false);
  const post=useCallback((message:Omit<Request,'session'>)=>worker.current?.postMessage({...message,session:session.current}),[]);
  const request=useCallback((type:'snapshot'|'load',data?:unknown)=>new Promise<SaveData|undefined>((resolve,reject)=>{
    const requestId=crypto.randomUUID();
    const timer=setTimeout(()=>{pending.current.delete(requestId);reject(new Error('The simulation took too long to respond.'));},15000);
    pending.current.set(requestId,{resolve,reject,timer});
    worker.current?.postMessage({type,session:session.current,requestId,data});
  }),[]);
  useEffect(()=>{
    const w=new Worker(new URL('./simulation.worker.ts',import.meta.url),{type:'module'});worker.current=w;session.current=crypto.randomUUID();sequence.current=0;
    w.onmessage=({data}:MessageEvent<Response>)=>{
      if(data.session!==session.current)return;
      if(data.type==='state'){
        if(data.sequence<=sequence.current)return;sequence.current=data.sequence;
        setWorld(data.world);setPausedState(data.paused);isPaused.current=data.paused;setSpeedState(data.speed);setPerformance({tickMs:data.tickMs,actualTps:data.actualTps});
      }else if(data.type==='error'){
        setError(data.message);
        if(data.requestId){const p=pending.current.get(data.requestId);if(p){clearTimeout(p.timer);p.reject(new Error(data.message));pending.current.delete(data.requestId);}}
      }else if(data.type==='notice'){setNotice(data.message);}
      else{const p=pending.current.get(data.requestId);if(p){clearTimeout(p.timer);p.resolve(data.type==='save'?data.data:undefined);pending.current.delete(data.requestId);}}
    };
    w.onerror=()=>setError('The simulation worker could not start. Refresh the page or check the local server.');
    w.postMessage({type:'init',session:session.current,seed:'genesis-001'});
    const onVisibility=()=>{
      if(document.hidden){wasRunning.current=!isPaused.current;if(wasRunning.current)w.postMessage({type:'pause',session:session.current,value:true});}
      else if(wasRunning.current){setNotice('World paused while this tab was hidden. Resume when you’re ready.');wasRunning.current=false;}
    };
    document.addEventListener('visibilitychange',onVisibility);
    return()=>{w.terminate();worker.current=null;document.removeEventListener('visibilitychange',onVisibility);for(const p of pending.current.values()){clearTimeout(p.timer);p.reject(new Error('World session ended.'));}pending.current.clear();};
  },[]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(null),6000);return()=>clearTimeout(timer);},[notice]);
  const setPaused=useCallback((value:boolean)=>{worker.current?.postMessage({type:'pause',session:session.current,value});},[]);
  const setSpeed=useCallback((value:number)=>{worker.current?.postMessage({type:'speed',session:session.current,value});},[]);
  const step=useCallback(()=>post({type:'step'}),[post]);
  const intervene=useCallback((kind:InterventionKind,x:number,y:number)=>{
    worker.current?.postMessage({type:'command',session:session.current,command:{id:crypto.randomUUID(),kind,x,y}});
  },[]);
  const newWorld=useCallback((seed:string)=>{
    for(const p of pending.current.values()){clearTimeout(p.timer);p.reject(new Error('A new world was created.'));}pending.current.clear();
    session.current=crypto.randomUUID();sequence.current=0;setError(null);setWorld(null);
    worker.current?.postMessage({type:'init',session:session.current,seed:seed.trim().slice(0,100)||'genesis-001'});
  },[]);
  const save=useCallback(async()=>{
    try{const data=await request('snapshot');if(data){await writeSave(data);setNotice('World saved on this device.');}}catch(e){setError(e instanceof Error?e.message:'Save failed.');}
  },[request]);
  const load=useCallback(async()=>{
    try{await request('load',await readSave());setNotice('Saved world restored and paused.');setError(null);}catch(e){setError(e instanceof Error?e.message:'Load failed.');}
  },[request]);
  const loadAutosave=useCallback(async()=>{
    try{await request('load',await readSave('autosave'));setNotice('Autosaved world restored and paused.');setError(null);}catch(e){setError(e instanceof Error?e.message:'Load failed.');}
  },[request]);
  const exportWorld=useCallback(()=>{
    void request('snapshot').then(data=>{
      if(!data)return;const blob=new Blob([JSON.stringify(data)],{type:'application/json'});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=`genesis-${data.world.seed.replace(/[^a-zA-Z0-9_-]/g,'-')}-tick-${data.world.tick}.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Portable world exported.');
    }).catch(e=>setError(e.message));
  },[request]);
  const importWorld=useCallback(async(file:File)=>{
    try{if(file.size>20*1024*1024)throw new Error('Save files must be smaller than 20 MB.');const data=JSON.parse(await file.text());await request('load',data);setError(null);setNotice('Imported world is ready and paused.');}catch(e){setError(e instanceof Error?e.message:'Invalid save file.');}
  },[request]);
  useEffect(()=>{
    const timer=setInterval(()=>{
      if(document.hidden)return;
      void request('snapshot').then(data=>data?writeSave(data,'autosave'):undefined).then(()=>setNotice('Autosaved on this device.')).catch(e=>setError(e.message));
    },60000);return()=>clearInterval(timer);
  },[request]);
  return {world,paused,speed,error,notice,performance:performanceState,setPaused,setSpeed,step,intervene,newWorld,save,load,loadAutosave,exportWorld,importWorld,clearError:()=>setError(null)};
}
