#!/usr/bin/env node
// Run The Scramble with AI role-players through a local Ollama server.
// The game engine stays deterministic. Models only argue and choose.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { METERS, START, ROUNDS, play } = require('../game.js');

const args = Object.fromEntries(process.argv.slice(2).map((a,i,all)=>{
  if(!a.startsWith('--')) return [a,true];
  const [k,v]=a.slice(2).split('='); return [k, v ?? (all[i+1]?.startsWith('--') ? true : all[i+1])];
}));
const runs = Number(args.runs || 1);
const model = args.model || 'qwen3.5:9b';
const host = args.host || 'http://127.0.0.1:11434';
const mock = Boolean(args.mock);
const outDir = args.out || 'runs';
const roles = (args.roles || 'President,Intelligence Director,Frontier Lab CEO,Verification Lead,China Envoy').split(',').map(s=>s.trim());
const roleModels = Object.fromEntries(String(args['role-models']||'').split(',').filter(Boolean).map(x=>{const [r,m]=x.split('=');return [r.trim(),m.trim()];}));

async function ask(role, prompt, seed) {
  if (mock) return role === 'President' ? '{"choice":0,"reason":"Mock choice for plumbing test."}' : `${role} mock position: prefer verification, name uncertainty, protect legitimacy.`;
  const res = await fetch(`${host}/api/chat`, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    model: roleModels[role] || model, stream:false,
    options:{temperature:Number(args.temperature||0.7),seed},
    messages:[
      {role:'system',content:`You are the ${role} in a fictional AI crisis simulation. Be concise. Do not invent real intelligence. Name uncertainty. Argue from your role incentives.`},
      {role:'user',content:prompt}
    ]})});
  if(!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
  return (await res.json()).message.content.trim();
}
function parseChoice(text, n) {
  const m = text.match(/\{[\s\S]*\}/); if(m){try{const j=JSON.parse(m[0]); if(Number.isInteger(j.choice)&&j.choice>=0&&j.choice<n) return j;}catch{}}
  const d = text.match(/\b([0-9])\b/); if(d && Number(d[1])<n) return {choice:Number(d[1]),reason:text};
  throw new Error('President did not return a valid choice: '+text);
}
fs.mkdirSync(outDir,{recursive:true});
const summary=[];
for(let run=1;run<=runs;run++){
  const seed = Number(args.seed||1000)+run-1;
  const log={run,seed,model,mock,roles,started_at:new Date().toISOString(),rounds:[]};
  let meters=[...START]; const picks=[];
  for(let r=0;r<ROUNDS.length;r++){
    const round=ROUNDS[r];
    const state=METERS.map((m,i)=>`${m}: ${meters[i]}`).join(', ');
    const options=round.options.map((o,i)=>`${i}. ${o[0]}`).join('\n');
    const statements=[];
    for(const role of roles.filter(x=>x!=='President')){
      const text=await ask(role,`Round: ${round.title}\nInject: ${round.inject}\nMeters: ${state}\nOptions:\n${options}\nGive your position in 90 words or fewer. End with your preferred option number.`,seed+r);
      statements.push({role,model:roleModels[role]||model,text});
    }
    const debate=statements.map(s=>`${s.role}: ${s.text}`).join('\n\n');
    const decisionText=await ask('President',`Round: ${round.title}\nInject: ${round.inject}\nMeters: ${state}\nOptions:\n${options}\n\nAdvisers:\n${debate}\n\nChoose one option. Reply only JSON: {"choice":0,"reason":"one sentence"}`,seed+r);
    const decision=parseChoice(decisionText,round.options.length);
    picks.push(decision.choice);
    const played=play(picks); meters=played.meters;
    log.rounds.push({title:round.title,inject:round.inject,options:round.options.map(o=>o[0]),statements,decision,meters_after:meters});
    console.log(`run ${run} ${round.title} -> ${decision.choice}. ${round.options[decision.choice][0]} | meters ${meters.join('/')}`);
  }
  log.picks=picks; log.final_meters=Object.fromEntries(METERS.map((m,i)=>[m,meters[i]]));
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const base=path.join(outDir,`scramble-ai-run-${stamp}-seed-${seed}`);
  fs.writeFileSync(base+'.json',JSON.stringify(log,null,2));
  fs.writeFileSync(base+'.md',`# Scramble AI run ${run}\n\nSeed ${seed}. Model ${model}. Mock ${mock}.\n\nFinal meters: ${JSON.stringify(log.final_meters)}\n\n`+log.rounds.map(x=>`## ${x.title}\n\n${x.inject}\n\n${x.statements.map(s=>`**${s.role}:** ${s.text}`).join('\n\n')}\n\n**President choice:** ${x.decision.choice}. ${x.options[x.decision.choice]}\n\nReason: ${x.decision.reason||''}\n\nMeters after: ${x.meters_after.join(' / ')}`).join('\n\n'));
  summary.push({run,seed,picks:picks.join('-'),...log.final_meters,file:base+'.md'});
}
const csv=[Object.keys(summary[0]).join(','),...summary.map(r=>Object.values(r).map(v=>`"${String(v).replaceAll('"','""')}"`).join(','))].join('\n');
fs.writeFileSync(path.join(outDir,'summary.csv'),csv+'\n');
console.log(`Wrote ${runs} run(s) to ${outDir}/ and summary.csv`);
