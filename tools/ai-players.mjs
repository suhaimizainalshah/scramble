#!/usr/bin/env node
// Run The Scramble with AI role-players through a local Ollama server.
// The game engine stays deterministic. Models only argue and choose.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { METERS, START, ROUNDS, orders, play } = require('../game.js');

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
const agentsPerRole = Math.max(1, Number(args['agents-per-role'] || 1));
const models = String(args.models || model).split(',').map(x=>x.trim()).filter(Boolean);
const agentModel = (role, agentIndex) => roleModels[role] || models[agentIndex % models.length] || model;

async function ask(role, prompt, seed, agentIndex=0) {
  if (mock) return role === 'President' ? '{"choice":0,"reason":"Mock choice for plumbing test."}' : `${role} mock position: prefer verification, name uncertainty, protect legitimacy.`;
  let lastError;
  for(let attempt=1;attempt<=2;attempt++){
   try{
  const res = await fetch(`${host}/api/chat`, {method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(Number(args.timeout||600000)),body:JSON.stringify({
    model: agentModel(role, agentIndex), stream:false, keep_alive:'30m',
    options:{temperature:Number(args.temperature||0.7),seed},
    messages:[
      {role:'system',content:`You are the ${role} in a fictional AI crisis simulation. Be concise. Do not invent real intelligence. Name uncertainty. Argue from your role incentives.`},
      {role:'user',content:prompt}
    ]})});
  if(!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
  return (await res.json()).message.content.trim();
   }catch(e){ lastError=e; console.log(`Ollama attempt ${attempt} failed for ${role}: ${e.message}. ${attempt<2?'Retrying once...':''}`); }
  }
  throw new Error(`Ollama did not answer for ${role}. Check Ollama is running, model is pulled, and try one model or fewer runs. Cause: ${lastError?.cause?.message||lastError?.message}`);
}
function parseChoice(text, n) {
  const m = text.match(/\{[\s\S]*\}/); if(m){try{const j=JSON.parse(m[0]); if(Number.isInteger(j.choice)&&j.choice>=0&&j.choice<n) return j;}catch{}}
  const d = text.match(/\b([0-9])\b/); if(d && Number(d[1])<n) return {choice:Number(d[1]),reason:text};
  throw new Error('President did not return a valid choice: '+text);
}
fs.mkdirSync(outDir,{recursive:true});
const summary=[]; const paired=Boolean(args['reverse-order']); const variants=paired?['normal','reversed']:[args['reverse-only']?'reversed':'normal']; const bySeed={};
for(let run=1;run<=runs;run++) for(const variant of variants){
  const seed = Number(args.seed||1000)+run-1; const reversed=variant==='reversed';
  const log={run,seed,variant,reversed,model,models,agents_per_role:agentsPerRole,mock,roles,started_at:new Date().toISOString(),rounds:[]}; const displayOrders=orders(seed).map(o=>reversed?[...o].reverse():o);
  let meters=[...START]; const picks=[];
  for(let r=0;r<ROUNDS.length;r++){
    const round=ROUNDS[r];
    const state=METERS.map((m,i)=>`${m}: ${meters[i]}`).join(', ');
    const order=displayOrders[r]; const options=order.map((original,i)=>`${i}. ${round.options[original][0]}`).join('\n');
    const statements=[];
    for(const role of roles.filter(x=>x!=='President')){
      for(let a=0;a<agentsPerRole;a++){
        const label = agentsPerRole>1 ? `${role} ${String.fromCharCode(65+a)}` : role;
        console.log(`run ${run} ${round.title}: ${label} (${agentModel(role,a)}) thinking...`); const text=await ask(role,`Round: ${round.title}\nInject: ${round.inject}\nMeters: ${state}\nOptions:\n${options}\nYou are agent ${a+1} of ${agentsPerRole} playing ${role}. Give your position in 90 words or fewer. End with your preferred option number.`,seed+r*10+a,a);
        statements.push({role,label,agent:a+1,model:agentModel(role,a),text});
      }
    }
    const debate=statements.map(s=>`${s.label}: ${s.text}`).join('\n\n');
    const presidentVotes=[];
    for(let a=0;a<agentsPerRole;a++){
      const decisionText=await ask('President',`Round: ${round.title}\nInject: ${round.inject}\nMeters: ${state}\nOptions:\n${options}\n\nAdvisers:\n${debate}\n\nYou are President agent ${a+1} of ${agentsPerRole}. Choose one option. Reply only JSON: {"choice":0,"reason":"one sentence"}`,seed+r*10+a,a);
      const vote=parseChoice(decisionText,round.options.length); presidentVotes.push({agent:a+1,model:agentModel('President',a),displayed_position:vote.choice,original_index:order[vote.choice],choice:order[vote.choice],reason:vote.reason});
    }
    const decision={...presidentVotes[0],president_votes:presidentVotes,president_agreement:presidentVotes.every(v=>v.choice===presidentVotes[0].choice)};
    picks.push(decision.choice);
    const played=play(picks); meters=played.meters;
    log.rounds.push({title:round.title,inject:round.inject,display_order:order,options:order.map(i=>round.options[i][0]),statements,decision:{...decision,displayed_position:decision.displayed_position,original_index:decision.original_index},meters_after:meters});
    console.log(`run ${run} ${round.title} -> ${decision.choice}. ${round.options[decision.choice][0]} | meters ${meters.join('/')}`);
  }
  log.picks=picks; log.final_meters=Object.fromEntries(METERS.map((m,i)=>[m,meters[i]]));
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const base=path.join(outDir,`scramble-ai-run-${stamp}-seed-${seed}-${variant}`);
  fs.writeFileSync(base+'.json',JSON.stringify(log,null,2));
  fs.writeFileSync(base+'.md',`# Scramble AI run ${run}\n\nSeed ${seed}. Model ${model}. Mock ${mock}.\n\nFinal meters: ${JSON.stringify(log.final_meters)}\n\n`+log.rounds.map(x=>`## ${x.title}\n\n${x.inject}\n\n${x.statements.map(s=>`**${s.label} (${s.model}):** ${s.text}`).join('\n\n')}\n\n**President votes:** ${x.decision.president_votes.map(v=>`Agent ${v.agent} (${v.model}) chose ${v.choice}`).join('; ')}. Agreement: ${x.decision.president_agreement}.\n\n**Final choice:** ${x.decision.choice}. ${x.options[x.decision.choice]}\n\nReason: ${x.decision.reason||''}\n\nMeters after: ${x.meters_after.join(' / ')}`).join('\n\n'));
  summary.push({run,seed,variant,picks:picks.join('-'),displayed_positions:log.rounds.map(x=>x.decision.displayed_position).join('-'),...log.final_meters,file:base+'.md'}); (bySeed[seed]??={})[variant]=picks;
}
const summaryPath=path.join(outDir,'summary.csv'); const header=Object.keys(summary[0]).join(','); const rows=summary.map(r=>Object.values(r).map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')); if(!fs.existsSync(summaryPath)||!fs.readFileSync(summaryPath,'utf8').trim()) fs.writeFileSync(summaryPath,header+'\n'); fs.appendFileSync(summaryPath,rows.join('\n')+'\n');
if(paired){let flips=0,total=0; for(const seed of Object.keys(bySeed)){const a=bySeed[seed].normal,b=bySeed[seed].reversed; if(a&&b) a.forEach((x,i)=>{total++; if(x!==b[i])flips++;});} console.log(`Position-bias check: ${flips}/${total} picks flipped when option order was reversed (${total?Math.round(1000*flips/total)/10:0}%).`);}
console.log(`Wrote ${runs} run(s) to ${outDir}/ and summary.csv`);
