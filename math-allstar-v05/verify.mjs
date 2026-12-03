import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const page=readFileSync('index.html','utf8');
const source=page.match(/<script>([\s\S]+)<\/script>/)[1];
const elements=new Map();
const el=()=>({style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(){},replaceChildren(){},querySelector(){return el()},setAttribute(){}});
const document={getElementById(id){if(!elements.has(id))elements.set(id,el());return elements.get(id)},createElement:el,querySelector:el,addEventListener(){}};
const pending=[];
const ctx={assert,document,pending,window:{addEventListener(){}},performance:{now:()=>0},setTimeout(fn,ms){pending.push({fn,ms})},setInterval(){},clearInterval(){},console};
runInNewContext(source+`
let tested=0;
for(let l=0;l<lessons.length;l++)for(let d=0;d<3;d++)for(let seed=0;seed<150;seed++){
 const q=question(l,d,rng(seed*17291));
 assert(q.check(q.answer),q.tex);
 assert(!q.check(q.answer+1)&&!q.check(q.answer-1),q.tex);
 assert(!math(q.tex).includes('\\\\'),q.tex);
 tested++;
}
for(let d=0;d<3;d++){
 const q=question(9,d,()=>0);
 assert.match(q.tex,/^[0-9]+x[+-][0-9]+=[0-9]+$/);
 const [,coef,sign,offset,rhs]=q.tex.match(/^([0-9]+)x([+-])([0-9]+)=([0-9]+)$/);
 assert.equal((Number(rhs)-(sign==='-'?-1:1)*Number(offset))/Number(coef),q.answer);
 assert.equal(sign,d===0?'+':'-');
 const word=question(10,d,()=>0);
 const [,boxes,extra,total]=word.label.match(/([0-9]+) 盒.*另有 ([0-9]+) 顆.*合計 ([0-9]+) 顆/);
 assert.equal((Number(total)-Number(extra))/Number(boxes),word.answer);
}
lesson=8;
assert.equal(answerText(9),'9x');
assert.equal(answerText(0),'0');
assert.equal(answerText(1),'x');
assert.equal(answerText(-1),'−x');
assert.equal(answerText(-9),'−9x');
for(round=0;round<6;round++){
 active=true;deadline=60000;pending.length=0;
 const [red,blue]=teams;red.score=0;blue.score=30;fresh(red);fresh(blue);
 for(let i=0;i<10;i++){
  if(round===0){choose(red,red.tiles.indexOf(red.tex));choose(red,red.tiles.indexOf(red.target))}
  else if(round===1){const j=red.tiles.findIndex((a,j)=>red.tiles.some((b,k)=>j!==k&&a+b===red.target));choose(red,j);choose(red,red.tiles.findIndex((v,k)=>k!==j&&v+red.tiles[j]===red.target))}
  else if(round===5){const lane=red.tiles.indexOf(red.target);for(let x=0;x<5;x++)mazeMove(red,[1,0]);for(let y=0;y<lane;y++)mazeMove(red,[0,1]);mazeMove(red,[1,0])}
  else if(round===3){
   const hidden=red.tiles.findIndex((_,idx)=>!moleVisible(red,idx));
   const scoreBefore=red.score;
   choose(red,hidden);
   assert.equal(red.score,scoreBefore);
   const bluePhase=blue.molePhase;
   while(!moleVisible(red,red.tiles.indexOf(red.target)))advanceAction(red,red.motionAt+1200);
   choose(red,red.tiles.indexOf(red.target));
   assert.equal(blue.molePhase,bluePhase);
  }else if(round===4){
   const blueClaw=blue.claw;
   while(red.claw!==red.tiles.indexOf(red.target))advanceAction(red,red.motionAt+700);
   dropClaw(red);
   assert.equal(blue.claw,blueClaw);
  }else choose(red,red.tiles.indexOf(red.target));
 }
 assert.equal(active,false);
 assert.equal(red.results[round],100);
 assert.equal(blue.results[round],30);
 assert.equal(red.total,(round+1)*100);
 assert.equal(blue.total,(round+1)*30);
 if(round<5)assert.equal(pending.map(t=>t.ms).join(','),'900');
}
assert.equal(teams[0].total,600);
assert.equal(teams[1].total,180);
assert.match($('overlay').innerHTML,/紅隊獲勝/);
round=0;active=true;pending.length=0;teams[0].score=30;teams[1].score=40;
endRound();
assert.equal(teams[0].results.at(-1),30);
assert.equal(teams[1].results.at(-1),40);
assert.equal(pending.map(t=>t.ms).join(','),'1800');
pending[0].fn();
assert.equal(round,1);
console.log(tested+' generated questions checked; all six rounds solved independently; total 600.');
`,ctx);
