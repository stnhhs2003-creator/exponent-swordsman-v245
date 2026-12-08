
const beasts=[['烈焰靈狐','火',3],['碧水幼龍','水',3],['翠葉靈鹿','木',3],['雷霆戰獅','雷',4],['極寒靈狼','冰',4],['星辰幻龍','光',5]];
const rates=[[60,30,10],[80,50,20],[90,70,40],[100,90,65],[100,100,100]], balls=['普通球','藍晶球','黃金球','幻紫球','星辰球'], strong={火:['木','冰'],水:['火','土'],木:['水','土'],冰:['木','雷'],雷:['水'],土:['雷','火'],光:['暗'],暗:['光']};
const roster = ['fire-fox','water-dragon','leaf-deer','thunder-lion','ice-wolf','star-dragon'];
const ui = document.querySelector('main');
const setup = document.querySelector('#setup');
const arena = document.querySelector('#arena');
const shared = document.querySelector('#shared');
const clock = document.querySelector('#clock');
const unit = document.querySelector('#unit');
const rand=n=>Math.floor(Math.random()*n), shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
let questionId=0;
function question(){let x=rand(12)+1,a=rand(7)+2,b=rand(15)-7,t;switch(unit.value){case'int':t='('+b+') + ('+(x-b)+') = ?';break;case'ratio':t=a+' : '+a*x+' = 1 : ?';break;case'sys':t='x+y='+ (x+a)+'，y='+a+'，x=?';break;default:t=a+'x '+(b<0?'− '+(-b):'+ '+b)+' = '+(a*x+b)+'，x=?'}return {id:++questionId,t,x,o:shuffle([x,x+1,x-1,x+3])}}
let roundId=0,teams=[],phase='idle',deadline=0,begin=0,sharedQ,locked=false,timer;const now=()=>performance.now();
function start(){document.querySelector('#replay').hidden=true;clock.textContent='5:00';roundId++;clearInterval(timer);locked=false;sharedQ=null;setup.hidden=true;begin=now();deadline=begin+300000;phase='catch';teams=[0,1].map(()=>({caught:[],selected:[],q:question(),count:0,streak:0,total:0,window:now(),ball:-1,target:0,combo:0,active:0,msg:'答對題目取得捕獲球',lock:0}));render();timer=setInterval(tick,100)}
function tick(){let elapsed=now()-begin;
const limit = {catch:120000,team:135000,battle:285000,end:300000}[phase];
const left = Math.max(0, Math.ceil((deadline-now())/1000));
clock.textContent = Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
document.querySelector('#phase-time').textContent = Math.max(0,Math.ceil((limit-elapsed)/1000))+' 秒';if(phase==='catch'&&elapsed>=120000){phase='team';teams.forEach(p=>p.selected=p.caught.slice().sort((a,b)=>b.star-a.star).slice(0,3));render()}if(phase==='team'&&elapsed>=135000){phase='battle';sharedQ=question();render();check()}if(phase==='battle'&&elapsed>=285000)finish();if(phase==='battle')teams.forEach((p,i)=>{if(p.lock&&now()>=p.lock){p.lock=0;render()}});if(elapsed>=300000){clearInterval(timer);document.querySelector('#replay').hidden=false}}
function target(p){return beasts[p.target%6]}
function answer(i,n,id){if(phase!=='catch'&&phase!=='battle')return;if(id!==(phase==='catch'?teams[i].q:sharedQ).id)return;if(phase==='catch'&&now()-begin>=120000||phase==='battle'&&now()-begin>=285000)return;let p=teams[i];if(phase==='catch'){if(p.ball>=0||p.busy)return;if(!p.streak||now()-p.window>30000){p.window=now();p.streak=0}if(n===p.q.x){p.total++;p.count++;p.streak++;p.msg='答對！';}else{p.streak=0;p.msg='答錯，請再試下一題'}p.q=question();render()}else if(phase==='battle'&&!locked&&now()>=p.lock){if(n!==sharedQ.x){p.combo=0;p.lock=now()+2000;p.msg='答錯，暫停2秒';render();return}locked=true;p.total++;p.combo=Math.min(5,p.combo+1);let enemy=teams[1-i];enemy.combo=0;let a=p.selected[p.active],d=enemy.selected[enemy.active];if(!a||!d){locked=false;return}let m=strong[a.element].includes(d.element)?1.5:strong[d.element].includes(a.element)?.75:1;let dmg=Math.round(a.atk*100/(100+d.def)*m*[0,1,1.2,1.5,1.8,2.2][p.combo]*.45);d.hp=Math.max(0,d.hp-dmg);p.msg='技能 '+p.combo+' 階！傷害 '+dmg;if(!d.hp)enemy.active++;render();if(check())return;const round=roundId;setTimeout(()=>{if(round===roundId&&phase==='battle'&&now()-begin<285000&&!check()){sharedQ=question();locked=false;render()}},650)}}
function claim(i){let p=teams[i];if(phase!=='catch'||now()-begin>=117800||p.count<3||p.ball>=0||p.caught.length>=6)return;let s=now()-p.window<=30000?p.streak:0;p.aimStart=now();p.ball=s>=6?4:s>=5?3:s>=4?2:s>=3?1:0;p.count=0;p.streak=0;p.window=now();p.msg='取得'+balls[p.ball];render()}
function aimQuality(p){let v=Math.abs(((now()-p.aimStart)%1800)/900-1);return v<.16?1.5:v<.4?1.25:1}
function throwBall(i){let p=teams[i];if(phase!=='catch'||now()-begin>=117800||p.ball<0||p.busy||p.caught.length>=6)return;let [name,element,star]=target(p),r=Math.min(100,rates[p.ball][star-3]*aimQuality(p));const round=roundId;p.busy=true;p.catchResult=rand(100)<r?'caught':'escaped';p.throwStart=now();p.msg='投球・命中・吸收中…';render();setTimeout(()=>{if(round!==roundId)return;if(phase!=='catch'){p.busy=false;return}p.msg='捕獲球晃動中…';render()},650);setTimeout(()=>{if(round!==roundId)return;p.busy=false;if(phase!=='catch')return;p.ball=-1;if(p.catchResult==='caught'){let hp=[100,120,150][star-3];p.caught.push({name,element,star,art:roster[p.target%roster.length],hp,max:hp,atk:[60,80,100][star-3],def:[50,65,80][star-3]});p.msg='捕獲成功！'+name}else p.msg=name+'掙脫逃跑！';p.target++;render()},2200)}
function next(i){if(phase==='catch'&&now()-begin<120000&&!teams[i].busy&&teams[i].ball<0){teams[i].target++;render()}}
function toggle(i,j){if(phase!=='team'||now()-begin>=135000)return;let p=teams[i],b=p.caught[j];if(p.selected.includes(b))p.selected=p.selected.filter(x=>x!==b);else if(p.selected.length<3)p.selected.push(b);render()}
function check(){if(teams.some(p=>p.active>=p.selected.length)){locked=true;shared.textContent='戰鬥結束，等待頒獎倒數';return true}return false}
function finish(){phase='end';locked=true;let score=p=>[p.selected.filter(b=>b.hp>0).length,p.selected.reduce((s,b)=>s+b.hp/b.max,0)];let a=score(teams[0]),b=score(teams[1]),d=a[0]-b[0]||a[1]-b[1]||teams[0].total-teams[1].total;shared.textContent=d===0?'平手！':(d>0?'藍隊':'紅隊')+' 冠軍！';render()}

const orbAssets = Array.from({length:5}, (_,tier) =>
  ['front','side','back'].map(view => 'assets/orbs/orb-'+tier+'-'+view+'.webp'));
orbAssets.flat().forEach(url => {const img = new Image(); img.src = url;});

function orbArt(tier) {
  return orbAssets[tier].map((url,index) => ['', ' lower'].map(half =>
    '<img alt="" class="orb-art '+['front','side','back'][index]+half+'" src="'+url+'">').join('')).join('');
}

function creatureArt(key, className = '') {
  return '<img class="creature-art sprite '+className+'" alt="" src="assets/creatures/'+key+'.webp">';
}

function captureField(p, i) {
  const key = roster[p.target % roster.length];
  const elapsed = p.busy ? Math.max(0,now()-p.throwStart) : 0;
  const effect = p.busy
    ? '<span class="capture-orb has-art tier-'+p.ball+' '+p.catchResult+'" style="animation-delay:-'+elapsed+'ms">'+orbArt(p.ball)+'<span class="capture-energy"></span></span>'
    : p.ball >= 0 ? '<span class="aim-ring" style="animation-delay:-'+((now()-p.aimStart)%1800)+'ms"></span>' : '';
  const player = '<img class="trainer" src="assets/characters/'+(i === 0 ? 'xingyu.webp" alt="星宇' : 'miyan.webp" alt="米妍')+'">';
  const ready = p.ball >= 0 && !p.busy;
  return '<div class="field'+(ready ? ' aiming' : '')+'">'+player+'<div class="capture-target'+(p.busy ? ' absorbing '+p.catchResult : '')+'" style="--throw-delay:-'+elapsed+'ms">'+creatureArt(key)+'</div>'+effect+'</div>';
}

function playerPanel(p,i,ended) {
  const q = phase === 'catch' ? p.q : sharedQ;
  const [name,,stars] = target(p);
  const active = p.selected[p.active];
  const blocked = phase === 'catch' ? p.ball >= 0 || p.busy : locked || ended || now() < p.lock;
  const answers = q && !ended ? '<div class="answers">'+q.o.map(n =>
    '<button data-action="answer" data-value="'+n+'" data-question="'+q.id+'" '+(blocked?'disabled':'')+'>'+n+'</button>').join('')+'</div>' : '';
  let content;
  if (phase === 'catch') {
    const canThrow = p.ball >= 0 && !p.busy && p.caught.length < 6;
    const canClaim = p.count >= 3 && p.ball < 0 && p.caught.length < 6;
    content = captureField(p,i)+'<div class="target-info">'+name+' <span>'+ '★'.repeat(stars)+'</span></div>'+
      '<div class="question">'+q.t+'</div>'+answers+
      '<div class="capture-controls"><button data-action="next" '+(p.ball>=0?'disabled':'')+'>換目標</button>'+
      '<button data-action="claim" '+(canClaim?'':'disabled')+'>領球 '+p.count+'/3</button>'+
      '<button data-action="throw" '+(canThrow?'':'disabled')+'>'+(p.ball>=0?balls[p.ball]+'・':'')+'投球</button></div>';
  } else if (phase === 'team') {
    content = '<div class="team-grid">'+p.caught.map((beast,j) =>
      '<button data-action="toggle" data-value="'+j+'" aria-pressed="'+p.selected.includes(beast)+'">'+creatureArt(beast.art)+beast.name+' ★'+beast.star+'</button>').join('')+
      '</div>'+(p.caught.length?'出戰 '+p.selected.length+'／3':'本輪沒有捕獲精靈');
  } else if (phase === 'battle') {
    content = active ? '<div class="field">'+creatureArt(active.art)+'</div><div class="target-info">'+active.name+
      ' <meter min="0" max="'+active.max+'" value="'+active.hp+'"></meter> '+active.hp+'/'+active.max+'</div>'+answers : '<div class="empty-team">無出戰精靈</div>';
  } else {
    content = '<div class="score">捕獲 '+p.caught.length+' 隻<br>答對 '+p.total+' 題</div>';
  }
  return '<div class="player-title"><strong>'+(i?'紅隊':'藍隊')+'</strong><span>捕獲 '+p.caught.length+' / 6</span></div>'+
    content+'<div class="feedback">'+p.msg+'</div>';
}

function render() {
  const ended = phase === 'battle' && teams.some(p=>p.active>=p.selected.length);
  ui.dataset.phase = phase;
  document.querySelector('#match').hidden = false;
  document.querySelector('#stage').textContent = {catch:'探索捕獲',team:'編隊',battle:'競技場對戰',end:'頒獎'}[phase];
  if (phase !== 'end') {
    shared.textContent = phase === 'battle' ? (ended?'戰鬥結束，等待頒獎':sharedQ.t)
      : phase === 'catch' ? '答對 3 題即可領球，30 秒內連對可升階。領球後往上滑，或按投球。瞄準圈最小時較容易捕獲。'
      : '選擇最多三隻出戰精靈';
  }
  teams.forEach((p,i) => {
    let panel = arena.children[i];
    if (!panel) {
      panel = document.createElement('section');
      panel.dataset.player = i;
      arena.append(panel);
    }
    const markup = playerPanel(p,i,ended);
    if (panel.lastMarkup === markup) return;
    panel.innerHTML = markup;
    panel.lastMarkup = markup;
  });
}

arena.addEventListener('click',event => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const i = Number(button.closest('section').dataset.player);
  const value = Number(button.dataset.value);
  const actions = {
    answer: () => answer(i,value,Number(button.dataset.question)),
    next: () => next(i),
    claim: () => claim(i),
    throw: () => throwBall(i),
    toggle: () => toggle(i,value)
  };
  actions[button.dataset.action]();
});
const swipes = new Map();
arena.addEventListener('pointerdown', event => {
  if (phase !== 'catch' || event.button !== 0) return;
  const field = event.target.closest('.field.aiming');
  if (!field) return;
  const player = Number(field.closest('section').dataset.player);
  swipes.set(event.pointerId,{player, x:event.clientX, y:event.clientY, round:roundId, aim:teams[player].aimStart});
  arena.setPointerCapture(event.pointerId);
});
arena.addEventListener('pointerup', event => {
  const swipe = swipes.get(event.pointerId);
  swipes.delete(event.pointerId);
  if (!swipe || swipe.round !== roundId || swipe.aim !== teams[swipe.player].aimStart) return;
  const up = swipe.y - event.clientY;
  const sideways = Math.abs(event.clientX - swipe.x);
  if (up >= 26 && up >= sideways) throwBall(swipe.player);
});
for (const type of ['pointercancel','lostpointercapture']) {
  arena.addEventListener(type,event => swipes.delete(event.pointerId));
}
document.querySelector('#start').addEventListener('click',start);
document.querySelector('#replay').addEventListener('click',() => {
  ui.dataset.phase = 'idle';
  document.querySelector('#match').hidden = true;
  setup.hidden = false;
  document.querySelector('#stage').textContent = '翡翠森林';
  clock.textContent = '5:00';
});
