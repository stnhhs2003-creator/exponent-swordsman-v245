import assert from 'node:assert/strict';
import {createMagic,resolveSpell} from './magic.mjs';
const magic=createMagic();
for(let i=1;i<=6;i++)assert.equal(magic.answer(i,true).tier,i);
assert.equal(magic.streak,0);
assert.equal(magic.answer(7,true).tier,1);
assert.equal(magic.answer(7,true),null);
assert.equal(magic.answer(8,false),null);
assert.equal(magic.streak,0);
assert.equal(magic.answer(9,true).tier,1);
const hero={hp:2,maxHp:3};
for(let tier=1;tier<=6;tier++){
 magic.reset();let spell;for(let i=1;i<=tier;i++)spell=magic.answer(i,true);
 const target={x:0,y:0,hp:3},other={x:1,y:0,hp:3};
 resolveSpell(spell,hero,[target,other],target);
 assert.equal(target.hp,2);
 if(tier===1)assert.equal(target.burn,1);
 if(tier===2)assert.equal(other.freeze,1.2);
 if(tier===3)assert.equal(other.hp,2);
 if(tier===4)assert.ok(other.x>1);
 if(tier===5)assert.equal(hero.hp,3);
 if(tier===6)assert.ok(other.x<1);
}
console.log('Six magic tiers and reset tests passed');
