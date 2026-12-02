export const SPELLS=Object.freeze([
{ name:'烈焰火球',color:'#ff713b',effect:'burn'},
{ name:'極寒冰封',color:'#79e5ff',effect:'freeze'},
{ name:'雷霆連擊',color:'#c39bff',effect:'chain'},
{ name:'旋風之刃',color:'#78efb3',effect:'knockback'},
{ name:'神聖光柱',color:'#ffe68a',effect:'heal'},
{ name:'黑洞湮滅',color:'#a471ff',effect:'pull'}
].map(Object.freeze));
export function createMagic(){let streak=0,last=null;return Object.freeze({
 answer(id,correct){if(typeof correct!=='boolean'||id==null||id===last)return null;last=id;if(!correct){streak=0;return null}const tier=++streak;const spell={...SPELLS[tier-1],tier};if(streak===6)streak=0;return spell},
 reset(){streak=0;last=null},get streak(){return streak}
})}
export function resolveSpell(spell,hero,enemies,target){if(!spell||!target||!enemies.includes(target)||target.hp<=0)return;const distance=m=>Math.hypot(m.x-target.x,m.y-target.y);const nearby=enemies.filter(m=>m.hp>0&&m!==target&&distance(m)<=3);const hit=m=>{m.hp=Math.max(0,m.hp-1);m.hit=.45};hit(target);switch(spell.effect){case 'burn':target.burn=1;break;case 'freeze':for(const m of [target,...nearby])m.freeze=1.2;break;case 'chain':nearby.sort((a,b)=>distance(a)-distance(b)).slice(0,2).forEach(hit);break;case 'knockback':case 'pull':for(const m of nearby){let d=distance(m);if(d>.01){let k=spell.effect==='pull'?-.65:.8;m.x+=(m.x-target.x)/d*k;m.y+=(m.y-target.y)/d*k}}break;case 'heal':hero.hp=Math.min(hero.maxHp,hero.hp+1);break} }
