import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const source = page.match(/<script>([\s\S]+)<\/script>/)[1];
const questionSource = source.slice(source.indexOf('const chapters'), source.indexOf('const mathNS'));
const fusionSource = source.slice(source.indexOf('function fusion('), source.indexOf('function fresh('));
runInNewContext(questionSource + fusionSource + `
let checked=0;
const count=chapters.reduce((n,[,sections])=>n+sections.length,0);
assert.equal(count,11);
for (let unit=0;unit<count;unit++) {
  for (let difficulty=0;difficulty<levels.length;difficulty++) {
    for (let seed=0;seed<300;seed++) {
      const random=rng(seed*198491317+18812987);
      const q=question(unit,difficulty,random);
      assert(q.verify(q.answer),q.q);
      assert.equal(new Set(q.choices).size,4,q.q);
      assert.equal(q.choices.filter(q.verify).length,1,q.q);
      const core=fusion(q,random);
      assert.equal(core.right.length,4,q.q);
      assert.equal(core.right.filter(value=>q.verify(core.combine(value))).length,1,q.q);
      checked++;
    }
  }
}
console.log(checked+' 題通過題目驗算、唯一解與融合選項測試');
`, {assert,console});
