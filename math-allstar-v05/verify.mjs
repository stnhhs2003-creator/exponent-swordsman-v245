import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const page=readFileSync('index.html','utf8');
const source=page.match(/<script>([\s\S]+)<\/script>/)[1];
const elements=new Map();
const el=()=>({style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(){},replaceChildren(){},querySelector(){return el()},setAttribute(){}});
const document={getElementById(id){if(!elements.has(id))elements.set(id,el());return elements.get(id)},createElement:el,querySelector:el,addEventListener(){}};
const ctx={assert,document,window:{addEventListener(){}},performance:{now:()=>0},setTimeout(){},setInterval(){},clearInterval(){},console};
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
active=true;deadline=60000;
for(round=0;round<6;round++){
 const [red,blue]=teams;red.score=0;blue.score=0;fresh(red);fresh(blue);
 for(let i=0;i<10;i++){
  if(round===0){choose(red,red.tiles.indexOf(red.tex));choose(red,red.tiles.indexOf(red.target))}
  else if(round===1){const j=red.tiles.findIndex((a,j)=>red.tiles.some((b,k)=>j!==k&&a+b===red.target));choose(red,j);choose(red,red.tiles.findIndex((v,k)=>k!==j&&v+red.tiles[j]===red.target))}
  else if(round===5){const lane=red.tiles.indexOf(red.target);for(let x=0;x<5;x++)mazeMove(red,[1,0]);for(let y=0;y<lane;y++)mazeMove(red,[0,1]);mazeMove(red,[1,0])}
  else choose(red,red.tiles.indexOf(red.target));
 }
 assert.equal(red.score,100);assert.equal(blue.score,0);
 red.total+=red.score;red.results.push(red.score);red.score=0;
}
assert.equal(teams[0].total,600);finish();
console.log(tested+' generated questions checked; all six rounds solved independently; total 600.');
`,ctx);
