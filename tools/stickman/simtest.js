// прогон всех игр ботами: без исключений, завершается, ранг — перестановка 0..3
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const a=src.indexOf('// ==SIM-START=='),b=src.indexOf('// ==SIM-END==');
const pre="function clamp(v,a,b){return v<a?a:v>b?b:v;}\n"+(src.match(/function lerpAng[^\n]*\n/)||[''])[0]+(src.match(/function rng\(seed\)[^\n]*\n/)||[''])[0];
const M=new Function(src.slice(a,b)+'\n;return {GAMES,GAME_INFO,createSim};')();
const only=process.argv[3];let bad=0;
for(const g of M.GAMES){if(only&&only!==g&&only!=='new')continue;if(only==='new'&&M.GAMES.indexOf(g)<14)continue;
  let ends=[],ties=0,errs=null,wins=[0,0,0,0];
  for(let s=1;s<=12;s++){try{const S=M.createSim(g,[true,true,true,true],s*7919);let t=0;const dur=M.GAME_INFO[g].dur;while(!S.done&&t<dur+5){S.step(1/30);S.ev.length=0;t+=1/30;if(JSON.stringify(S.snap()).includes('null')&&!errs)errs='NaN in snap';}
      const rk=S.rank();if(rk.slice().sort().join()!=='0,1,2,3')errs='rank '+rk;if(!S.done)errs='no end';ends.push(Math.round(t));wins[rk[0]]++;const sn=JSON.stringify(S.snap());if(sn.length>3500)errs=(errs||'')+' bigsnap'+sn.length;}catch(e){errs=String(e.stack).split('\n').slice(0,2).join(' | ').slice(0,230);}}
  if(errs)bad++;console.log(g.padEnd(9),errs?'FAIL '+errs:'ok','t='+Math.min(...ends)+'..'+Math.max(...ends),'wins',wins.join('/'));}
console.log('bad',bad);
