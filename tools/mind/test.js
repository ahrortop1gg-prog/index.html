global.G=null;const L=require('./logic.js');let bad=0,stale=0,turns=[];const kinds={};
for(let it=0;it<400;it++){const n=2+it%5;const g=L.newGame();global.G=g;for(let i=0;i<n;i++)g.players.push({id:'p'+i,name:'P'+i,col:i,bot:true});g.cfg.map=Object.keys(L.MAPS)[it%7];L.startGame(g);kinds[g.kind]=(kinds[g.kind]||0)+1;
  let steps=0;while(g.phase!=='end'&&steps<60000){const m=L.botMove(g,g.turn);const e=L.act(g,g.turn,m);if(typeof e==='string'){bad++;if(bad<4)console.log('ERR',e,JSON.stringify(m),g.phase);L.act(g,g.turn,{t:'end'});}steps++;
    if(g.ch.some((v,c)=>v<0||v>8||(g.own[c]===-1)!==(v===0))){bad++;console.log('INV');break;}}
  if(g.phase!=='end')stale++;else turns.push(g.round);}
turns.sort((a,b)=>a-b);console.log('bad',bad,'stale',stale,'rounds med',turns[turns.length>>1],'max',turns[turns.length-1],JSON.stringify(kinds));
for(const k of Object.keys(L.MAPS))for(const n of [2,4,6]){const m=L.genMap(k,n);if(k!=='rand')process.stdout.write(k+n+':'+m.cells.length+' ');}
