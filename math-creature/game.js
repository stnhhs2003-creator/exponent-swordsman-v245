
const beasts=[['烈焰靈狐','火',3],['碧水幼龍','水',3],['翠葉靈鹿','木',3],['雷霆戰獅','雷',4],['極寒靈狼','冰',4],['星辰幻龍','光',5]];
const specialMoves = {火:'烈焰爆破',水:'碧海龍捲',木:'森林之怒',雷:'天雷轟鳴',冰:'極寒風暴',光:'星辰墜落'};
const attackColors = {火:'#ff843b',水:'#40d5ff',木:'#8ef660',雷:'#d7a5ff',冰:'#a0f3ff',光:'#ffe185'};
const moveNames = ['','普攻','連擊','幻獸技','強化幻獸技'];
// Columns are targets rated 3, 4 and 5 stars. A zero denotes an ineligible ball.
const rates=[[60,0,0],[74,38,0],[84,55,25],[92,73,48],[100,91,73]];
const minimumBallForStar = rates[0].map((_, star) => rates.findIndex(tier => tier[star] > 0));
const maxAimBonus = 12;
const balls=['普通球','藍晶球','黃金球','幻紫球','星辰球'], strong={火:['木','冰'],水:['火','土'],木:['水','土'],冰:['木','雷'],雷:['水'],土:['雷','火'],光:['暗'],暗:['光']};
const roster = ['fire-fox','water-dragon','leaf-deer','thunder-lion','ice-wolf','star-dragon'];
const ui = document.querySelector('main');
const setup = document.querySelector('#setup');
const arena = document.querySelector('#arena');
const shared = document.querySelector('#shared');
const clock = document.querySelector('#clock');
const unit = document.querySelector('#unit');
const levelSelect = document.querySelector('#level');
const arenaPreview = new URLSearchParams(location.search).get('mode') === 'arena';
const strikeDuration = 820;
const arenaStart = 135000;
const levels = {
  beginner:{name:'翡翠森林',minimum:0,target:0,penalty:0,arena:'arena.webp?v=emerald-scenes'},
  advanced:{name:'幽竹秘境',minimum:1,target:3,penalty:8,arena:'temple.webp'},
  challenge:{name:'星櫻幻境',minimum:2,target:5,penalty:15,minimumFiveStarBall:3,arena:'starfield.webp'}
};
let level = levels.beginner;
const preloadedArenaImages = new Set();
function preloadArena(stage) {
  const urls = ['assets/scenes/'+stage.arena,...roster.map(art=>'assets/creatures/'+art+'-side.webp')];
  for (const url of urls) {
    if (preloadedArenaImages.has(url)) continue;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = url;
    document.head.append(link);
    preloadedArenaImages.add(url);
  }
}
const rand=n=>Math.floor(Math.random()*n), shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
let questionId=0;
const difficulty = ['簡單','中等','進階'];
function questionPair(correct = 0) {
  const difficultyLevel = Math.max(level.minimum,correct < 3 ? 0 : correct < 7 ? 1 : 2);
  const a = rand(5)+2, b = rand(7)+2, c = rand(4)+2, y = rand(9)+1;
  const sign = unit.value !== 'ratio' && difficultyLevel > 0 && rand(2) ? -1 : 1;
  const first = rand(9)+1;
  const second = first < 9 ? first+1 : first-1;
  return shuffle([first,second]).map(value => question(difficultyLevel,sign*value,a,b,c,y));
}

function question(level,x,a,b,c,y) {
  const signed = n => '('+n+')';
  let t, correctValue = x;
  switch (unit.value) {
    case 'expr': {
      const operation = x < 0 ? '−' : '+';
      const term = Math.abs(x) === 1 ? 'x' : Math.abs(x)+'x';
      t = ['x = '+x+'，求 x + '+b,
        '合併：'+a+'x '+operation+' '+term+' = ?x',
        '化簡 '+a+'(x + '+c+') '+operation+' '+term+'，求 x 的係數'][level];
      correctValue = level === 0 ? x+b : a+x;
      break;
    }
    case 'int':
      t = [x+a+' − '+a+' = ?', b+' + '+signed(x-b)+' = ?', c+' × '+signed(-a)+' + '+(x+c*a)+' = ?'][level];
      break;
    case 'ratio':
      t = [a+' : '+a*x+' = 1 : ?', a+' : '+a*x+' = '+b+' : ?', a*b+' : '+a*c*x+' = '+b+' : ?'][level];
      correctValue = [x,b*x,c*x][level];
      break;
    case 'sys':
      t = ['x + y = '+(x+y)+'，y = '+y+'，求 x', 'x + y = '+(x+y)+'，x − y = '+(x-y)+'，求 x',
        a+'x + y = '+(a*x+y)+'，x − '+b+'y = '+(x-b*y)+'，求 x'][level];
      break;
    default:
      t = ['x + '+b+' = '+(x+b)+'，求 x',a+'x − '+b+' = '+(a*x-b)+'，求 x',
        '('+(a+c)+'x + '+b+') − '+c+'x = '+(a*x+b)+'，求 x'][level];
  }
  return {id:++questionId,t,level,x:correctValue,o:shuffle([correctValue,correctValue+1,correctValue-1,correctValue+3])};
}
const rescueWait = 20000;
const captureAnswerWindow = 6000;
let captureCorrect=0,captureQuestionStart=0,captureAdvanceAt=0;
let roundId=0,teams=[],phase='idle',deadline=0,begin=0,roundQuestions,battleCorrect=0,locked=false,timer;const now=()=>performance.now();
function start(){level=levels[levelSelect.value];ui.dataset.level=levelSelect.value;delete ui.dataset.winner;document.querySelector('#replay').hidden=true;clock.textContent=arenaPreview?'2:45':'5:00';roundId++;clearInterval(timer);locked=false;captureCorrect=0;captureAdvanceAt=0;battleCorrect=0;setup.hidden=true;begin=now();deadline=begin+300000;phase='catch';roundQuestions=questionPair();captureQuestionStart=begin;teams=[0,1].map(()=>({caught:[],selected:[],answeredQuestion:0,count:0,answerTime:0,speedBonus:0,streak:0,total:0,window:now(),ball:-1,rescueUsed:false,target:level.target,combo:0,active:0,msg:'答對 3 題可以領球',lock:0}));
  if (arenaPreview) {
    begin -= arenaStart;
    deadline -= arenaStart;
    teams[0].selected = [0,2,3].map(makeFighter);
    teams[1].selected = [1,4,5].map(makeFighter);
    teams.forEach(p => {p.msg='同一題，先答對先出招';});
    startBattle();
  } else {
    render();
  }
  preloadArena(level);
  timer=setInterval(tick,100);
}
function tick(){let elapsed=now()-begin;
if (phase === 'catch' && elapsed < 120000) {
  if (captureAdvanceAt && now() >= captureAdvanceAt) {
    advanceCaptureQuestion();
    render();
  }
  if (elapsed >= 117800) {
    const liveThrowButtons = arena.querySelectorAll('[data-action="throw"]:enabled');
    if (liveThrowButtons.length) render();
  }
  arena.querySelectorAll('[data-action="claim"]').forEach(button => {
    const p = teams[Number(button.closest('section').dataset.player)];
    button.disabled = !(elapsed < 117800 && p.count >= 3 && p.ball < 0 && !p.busy && p.caught.length < 6);
    const label = claimLabel(p, now());
    if (button.textContent !== label) button.textContent = label;
  });
  arena.querySelectorAll('[data-action="rescue"]').forEach(button => {
    const p = teams[Number(button.closest('section').dataset.player)];
    const ready = canUseRescue(p);
    if (button.disabled === ready) button.disabled = !ready;
  });
}
const limit = {catch:120000,team:135000,battle:285000,end:300000}[phase];
const left = Math.max(0, Math.ceil((deadline-now())/1000));
clock.textContent = Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
document.querySelector('#phase-time').textContent = Math.max(0,Math.ceil((phase==='end'?deadline-now():limit-elapsed)/1000))+' 秒';if(phase==='catch'&&elapsed>=120000){teams.forEach(p=>{if(p.settleCapture)p.settleCapture();});phase='team';teams.forEach(p=>p.selected=p.caught.slice().sort((a,b)=>b.star-a.star).slice(0,3));render()}if(phase==='team'&&elapsed>=arenaStart){startBattle()}if(phase==='battle'&&elapsed>=285000)finish();if(phase==='battle')teams.forEach((p,i)=>{if(p.lock&&now()>=p.lock){p.lock=0;render()}});if(phase==='end'&&now()>=deadline){clearInterval(timer);document.querySelector('#replay').hidden=false}}
function target(p){return beasts[p.target%6]}
function makeFighter(index) {
  const [name,element,star] = beasts[index];
  const hp = [100,120,150][star-3];
  return {name,element,star,art:roster[index],hp,max:hp,atk:[60,80,100][star-3],def:[50,65,80][star-3]};
}
function canAnswerCapture(player, index) {
  return player.ball < 0 && !player.busy && player.answeredQuestion !== roundQuestions[index].id;
}

function advanceCaptureQuestion() {
  roundQuestions = questionPair(captureCorrect);
  captureQuestionStart = now();
  captureAdvanceAt = 0;
}

function answerCapture(index, value) {
  const player = teams[index];
  const q = roundQuestions[index];
  if (!canAnswerCapture(player,index)) return;
  player.answeredQuestion = q.id;
  player.failure = null;
  const time = now();
  if (!player.streak || time-player.window > 30000) {
    player.window = time;
    player.streak = 0;
  }
  if (value === q.x) {
    player.total++;
    player.count++;
    player.answerTime += time-captureQuestionStart;
    player.streak++;
    captureCorrect++;
    player.msg = player.count >= 3 ? '答對！可以領球' : '答對！';
  } else {
    player.streak = 0;
    player.msg = '答錯，請留意下一題';
  }
  if (teams.some(canAnswerCapture)) {
    if (!captureAdvanceAt) captureAdvanceAt = time + captureAnswerWindow;
  } else {
    advanceCaptureQuestion();
  }
  render();
}

function setBattleQuestion() {
  const [q] = questionPair(battleCorrect);
  roundQuestions = [q,q];
}

function startBattle() {
  phase = 'battle';
  setBattleQuestion();
  teams.forEach((player, index) => {
    if (player.selected.length) return;
    if (player.caught.length) {
      player.selected = [player.caught[0]];
      player.msg = player.selected[0].name+' 自動出戰';
      return;
    }
    const beastIndex = index === 0 ? 0 : 1;
    const [name, element, star] = beasts[beastIndex];
    player.selected = [{name, element, star, art:roster[beastIndex], hp:70, max:70, atk:45, def:40}];
    player.msg = '借用 '+name+' 出戰';
  });
  render();
  playBattleIntro();
}
function answer(i,n,id) {
  if (phase !== 'catch' && phase !== 'battle') return;
  const q = roundQuestions[i];
  if (id !== q.id) return;
  const elapsed = now()-begin;
  if (phase === 'catch') {
    if (elapsed < 120000) answerCapture(i,n);
    return;
  }
  const player = teams[i];
  if (elapsed >= 285000 || locked || now() < player.lock) return;
  if (n !== q.x) {
    player.combo = 0;
    player.lock = now()+2000;
    player.msg = '答錯，暫停 2 秒';
    render();
    return;
  }
  const enemy = teams[1-i];
  const attacker = player.selected[player.active];
  const defender = enemy.selected[enemy.active];
  if (!attacker || !defender) return;
  locked = true;
  player.total++;
  battleCorrect++;
  player.combo = Math.min(5,player.combo+1);
  enemy.combo = 0;
  const multiplier = strong[attacker.element].includes(defender.element) ? 1.5
    : strong[defender.element].includes(attacker.element) ? .75 : 1;
  const damage = Math.round(attacker.atk*100/(100+defender.def)*multiplier*[0,1,1.2,1.5,1.8,2.2][player.combo]*.45);
  defender.hp = Math.max(0,defender.hp-damage);
  player.strike = 'attack';
  player.attackName = moveNames[player.combo] || specialMoves[attacker.element];
  const affinity = multiplier > 1 ? '｜屬性相剋加成' : multiplier < 1 ? '｜效果較弱' : '';
  player.msg = player.attackName+'｜傷害 '+damage+affinity;
  enemy.strike = 'hit';
  enemy.damage = damage;
  enemy.impactTier = player.combo;
  enemy.hitTarget = defender;
  if (!defender.hp) enemy.active++;
  playStrike(player.combo,attacker.element);
  render();
  const round = roundId;
  setTimeout(() => {
    if (round !== roundId || phase !== 'battle' || now()-begin >= 285000) return;
    teams.forEach(team => team.strike = '');
    if (enemy.active >= enemy.selected.length) {
      finish();
      return;
    }
    setBattleQuestion();
    locked = false;
    render();
  },strikeDuration);
}
function orbTier(streak,elapsed){return elapsed>30000?0:streak>=6?4:streak>=5?3:streak>=4?2:streak>=3?1:0;}
function claimLabel(p,time){return '領球 '+p.count+'/3'+(p.count>=3?' · '+balls[orbTier(p.streak,time-p.window)]: '');}
function claim(i){let p=teams[i];if(phase!=='catch'||now()-begin>=117800||p.count<3||p.ball>=0||p.busy||p.caught.length>=6)return;p.failure=null;p.aimStart=now();p.ball=orbTier(p.streak,now()-p.window);p.speedBonus=answerSpeedBonus(p.answerTime/p.count);p.count=0;p.answerTime=0;p.streak=0;p.window=now();p.msg='取得'+balls[p.ball];render()}
function answerSpeedBonus(averageMs) {
  if (averageMs <= 4000) return 12;
  if (averageMs <= 8000) return 6;
  return averageMs <= 15000 ? 3 : 0;
}
function minimumCaptureBall(stars) {
  return stars === 5 && level.minimumFiveStarBall !== undefined
    ? level.minimumFiveStarBall
    : minimumBallForStar[stars-3];
}

function captureRate(p, aimBonus=0) {
  const stars = target(p)[2];
  if (p.ball < minimumCaptureBall(stars)) return 0;
  const base = rates[p.ball]?.[stars-3] ?? 0;
  if (!base) return 0;
  if (base === 100) return 100;
  return Math.max(5,Math.min(98,base+p.speedBonus+aimBonus-level.penalty));
}

function canThrow(p) {
  return phase === 'catch' && now()-begin < 117800 && !p.busy &&
    p.caught.length < 6 && captureRate(p) > 0;
}
function canUseRescue(p) {
  const elapsed = now()-begin;
  return phase === 'catch' && elapsed >= rescueWait && elapsed < 117800 &&
    !p.rescueUsed && !p.busy && p.ball < 0 && p.count < 3 && p.caught.length < 6;
}
function rescue(i) {
  const p = teams[i];
  if (!canUseRescue(p)) return;
  p.rescueUsed = true;
  p.failure = null;
  p.ball = 0;
  p.speedBonus = 0;
  p.aimStart = now();
  p.msg = '已領備用普通球，答題進度保留';
  render();
}
function aimQuality(p){let v=Math.abs(((now()-p.aimStart)%1800)/900-1);return v<.16?maxAimBonus:v<.4?6:0}
function throwBall(i,release){let p=teams[i];if(!canThrow(p))return;let [name]=target(p),r=captureRate(p,aimQuality(p));const round=roundId;p.busy=true;p.release=release;p.catchResult=rand(100)<r?'caught':'escaped';p.throwStart=now();const throwStarted=p.throwStart;p.msg='投球・命中・吸收中…';render();setTimeout(()=>{if(round!==roundId||p.throwStart!==throwStarted||!p.busy||phase!=='catch')return;p.msg='捕獲球晃動中…';render()},650);const settle=()=>{if(round!==roundId||p.settleCapture!==settle)return;p.settleCapture=null;p.busy=false;if(phase!=='catch')return;p.ball=-1;if(p.catchResult==='caught'){p.caught.push(makeFighter(p.target%beasts.length));p.msg='捕獲成功！'+name}else {
  p.msg=name+'掙脫逃跑！';
  const failure = {name,rate:r};
  p.failure = failure;
  setTimeout(() => {
    if (round === roundId && phase === 'catch' && p.failure === failure) {
      p.failure = null;
      render();
    }
  },1500);
}p.target++;render()};p.settleCapture=settle;setTimeout(settle,2200)}
function next(i) {
  const p = teams[i];
  if (phase !== 'catch' || now()-begin >= 120000 || p.busy ||
      [...swipes.values()].some(swipe => swipe.player === i)) return;
  p.failure = null;
  p.target++;
  if (p.ball >= 0) p.aimStart = now();
  render();
}
function toggle(i,j){if(phase!=='team'||now()-begin>=arenaStart)return;let p=teams[i],b=p.caught[j];if(p.selected.includes(b))p.selected=p.selected.filter(x=>x!==b);else if(p.selected.length<3)p.selected.push(b);render()}
function finish(){phase='end';locked=true;deadline=Math.min(deadline,now()+15000);let score=p=>[p.selected.filter(b=>b.hp>0).length,p.selected.reduce((s,b)=>s+b.hp/b.max,0)];let a=score(teams[0]),b=score(teams[1]),d=a[0]-b[0]||a[1]-b[1]||teams[0].total-teams[1].total;ui.dataset.winner=d===0?'draw':d>0?'blue':'red';shared.textContent=d===0?'擂台平手！':(d>0?'藍隊':'紅隊')+' 勝利！';render();playVictory(d===0)}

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
  const flight = p.release ? '--launch-x:'+p.release.x+'px;--launch-y:'+p.release.y+'px;' : '';
  const trail = p.release && p.busy ? '<svg class="gesture-trail fading" viewBox="0 0 '+p.release.width+' '+p.release.height+'"><polyline points="'+p.release.path+'"/></svg>' : '';
  const ready = canThrow(p);
  const effect = p.busy
    ? '<span class="capture-orb has-art tier-'+p.ball+' '+p.catchResult+'" style="'+flight+'animation-delay:-'+elapsed+'ms">'+orbArt(p.ball)+'<span class="capture-energy"></span></span>'
    : ready ? '<span class="aim-ring" style="animation-delay:-'+((now()-p.aimStart)%1800)+'ms"></span>' : '';
  const player = '<img class="trainer" src="assets/characters/'+(i === 0 ? 'xingyu.webp" alt="星宇' : 'miyan.webp" alt="米妍')+'">';
  const hasBall = p.ball >= 0 && !p.busy;
  const low = captureRate(p);
  const high = captureRate(p,maxAimBonus);
  const chance = low === high ? low+'%' : low+'–'+high+'%';
  const minimumBall = balls[minimumCaptureBall(target(p)[2])];
  let hint = '';
  if (hasBall) {
    hint = ready
      ? '<div class="swipe-hint"><strong>↑ 往上滑或按投球</strong><small>'+balls[p.ball]+'｜成功率 '+chance+'</small></div>'
      : low === 0
        ? '<div class="swipe-hint"><strong>需要'+minimumBall+'以上</strong><small>可換目標，手上的球會保留</small></div>'
        : '<div class="swipe-hint"><strong>投球時間已到</strong></div>';
  }
  const failure = p.failure ? '<div class="capture-failed" role="status"><strong>捕獲失敗</strong><span>'+p.failure.name+'逃走了｜本次成功率 '+p.failure.rate+'%</span></div>' : '';
  const rig = hasBall ? '<svg class="gesture-trail" aria-hidden="true"><polyline/></svg><img class="drag-ball" src="'+orbAssets[p.ball][0]+'" alt="'+balls[p.ball]+'">' : '';
  return '<div class="field'+(ready ? ' aiming' : '')+'">'+player+hint+failure+rig+trail+'<div class="capture-target'+(p.busy ? ' absorbing '+p.catchResult : '')+'" style="--throw-delay:-'+elapsed+'ms">'+creatureArt(key)+'</div>'+effect+'</div>';
}

function playerPanel(p,i,ended) {
  const q = roundQuestions[i];
  const [name,,stars] = target(p);
  const active = p.selected[p.active];
  const blocked = phase === 'catch' ? !canAnswerCapture(p,i) : locked || ended || now() < p.lock;
  const answers = q && !ended ? '<div class="answers">'+q.o.map(n =>
    '<button data-action="answer" data-value="'+n+'" data-question="'+q.id+'" '+(blocked?'disabled':'')+'>'+n+'</button>').join('')+'</div>' : '';
  let content;
  if (phase === 'catch') {
    const canClaim = now()-begin < 117800 && p.count >= 3 && p.ball < 0 && !p.busy && p.caught.length < 6;
    const requirement = stars > 3 ? ' <small>｜'+balls[minimumCaptureBall(stars)]+'起</small>' : '';
    content = captureField(p,i)+'<div class="target-info">'+name+' <span>'+ '★'.repeat(stars)+'</span>'+requirement+'</div>'+
      answers+
      '<div class="capture-controls"><button data-action="next" '+(p.busy?'disabled':'')+'>換目標</button>'+
      '<button data-action="claim" '+(canClaim?'':'disabled')+'>'+claimLabel(p,now())+'</button>'+
       '<button data-action="rescue" '+(canUseRescue(p)?'':'disabled')+'>'+(p.rescueUsed?'備用球已用':'備用普通球')+'</button>'+
      '<button data-action="throw" '+(canThrow(p)?'':'disabled')+'>投球</button></div>';
  } else if (phase === 'team') {
    content = '<div class="team-grid">'+p.caught.map((beast,j) =>
      '<button data-action="toggle" data-value="'+j+'" aria-pressed="'+p.selected.includes(beast)+'">'+creatureArt(beast.art)+beast.name+' ★'+beast.star+'</button>').join('')+
      '</div>'+(p.caught.length?'出戰 '+p.selected.length+'／3':'本輪沒有捕獲精靈');
  } else if (phase === 'battle') {
    const fighter = p.strike === 'hit' ? p.hitTarget : active;
    const skill = p.strike === 'attack'
      ? '<span class="duel-slash" aria-hidden="true"></span>'+(p.combo >= 2 ? '<strong class="duel-skill">'+p.attackName+'</strong>' : '')
      : '';
    const sparks = p.strike === 'hit' ? Array.from({length:p.impactTier >= 5 ? 16 : p.impactTier >= 3 ? 10 : 6},(_,i) =>
      '<i style="--spark-index:'+i+'"></i>').join('') : '';
    const impact = p.strike === 'hit'
      ? '<span class="duel-impact" aria-hidden="true">'+sparks+'</span><strong class="duel-damage" aria-hidden="true">−'+p.damage+'</strong>'
      : '';
    const label = fighter ? '<div class="duel-creature-label"><span role="img" aria-label="'+fighter.star+' 星">'+
      '★'.repeat(fighter.star)+'</span><span>'+fighter.element+'屬性</span></div>' : '';
    const health = fighter ? '<div class="target-info duel-health"><strong>'+fighter.name+
      '</strong><meter aria-label="血量" min="0" max="'+fighter.max+'" value="'+fighter.hp+'"></meter><span>'+fighter.hp+'/'+fighter.max+'</span></div>' : '';
    const knockedOut = p.strike === 'hit' && fighter?.hp === 0;
    const exit = knockedOut ? '<strong class="duel-knockout" role="status">擊倒</strong><span class="duel-exit-light" aria-hidden="true"></span>' : '';
    content = fighter ? health+'<div class="field duel-field '+(p.strike||'')+(knockedOut?' knocked-out':'')+' combo-'+p.combo+'" style="--skill-color:'+attackColors[fighter.element]+'">'+
      label+creatureArt(fighter.art+'-side')+skill+impact+exit+'</div>'+answers
      : '<div class="empty-team">無出戰精靈</div>';
  } else {
    content = '<div class="score">捕獲 '+p.caught.length+' 隻<br>答對 '+p.total+' 題</div>';
  }
  return '<div class="player-title"><strong>'+(i?'紅隊':'藍隊')+'</strong><span>捕獲 '+p.caught.length+' / 6</span></div>'+
    content+'<div class="feedback">'+p.msg+'</div>';
}

function render() {
  const ended = phase === 'battle' && teams.some(p=>p.active>=p.selected.length);
  if (phase !== 'catch' || ui.dataset.phase !== phase) {
    for (const [id, swipe] of swipes) {
      clearSwipe(swipe);
      swipes.delete(id);
      if (arena.hasPointerCapture(id)) arena.releasePointerCapture(id);
    }
  }
  ui.dataset.phase = phase;
  const attacker = phase === 'battle' ? teams.findIndex(p => p.strike === 'attack') : -1;
  if (attacker >= 0) {
    const fighter = teams[attacker].selected[teams[attacker].active];
    arena.dataset.attack = attacker === 0 ? 'blue' : 'red';
    const combo = teams[attacker].combo;
    arena.dataset.power = combo >= 5 ? 'ultimate' : combo >= 3 ? 'special' : 'normal';
    arena.style.setProperty('--impact-color',attackColors[fighter.element]);
  } else {
    delete arena.dataset.attack;
    delete arena.dataset.power;
  }
  document.querySelector('#match').hidden = false;
  document.querySelector('#stage').textContent = {catch:level.name+'｜捕獲',team:'編隊',battle:'競技場對戰',end:'頒獎'}[phase];
  const showQuestions = phase === 'catch';
  shared.classList.toggle('paired',showQuestions);
  if (showQuestions) {
    shared.replaceChildren(...roundQuestions.map((q,i) => {
      const label = document.createElement('span');
      label.className = 'duel-question';
      label.textContent = (i ? '紅隊' : '藍隊')+'｜'+difficulty[q.level]+'｜'+q.t;
      return label;
    }));
  } else if (phase !== 'end') {
    shared.textContent = phase === 'battle' ? (ended ? '最後一擊！' : difficulty[roundQuestions[0].level]+'｜'+roundQuestions[0].t) : '選擇最多三隻出戰精靈';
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
    // Preserve a live gesture while the other player updates the board.
    if (phase === 'catch' && [...swipes.values()].some(s => s.player === i && s.round === roundId && s.aim === p.aimStart)) return;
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
    rescue: () => rescue(i),
    toggle: () => toggle(i,value)
  };
  actions[button.dataset.action]();
});
const swipes = new Map();

function drawSwipe(swipe,event) {
  const x = Math.round(Math.min(swipe.box.width,Math.max(0,event.clientX-swipe.box.left)));
  const y = Math.round(Math.min(swipe.box.height,Math.max(0,event.clientY-swipe.box.top)));
  swipe.points.push(x+','+y);
  if (swipe.points.length > 90) swipe.points.shift();
  swipe.line.setAttribute('points',swipe.points.join(' '));
  swipe.ball.style.left=x+'px';
  swipe.ball.style.top=y+'px';
  return {x,y};
}
function clearSwipe(swipe) {
  swipe.line.removeAttribute('points');
  swipe.ball.style.left='';
  swipe.ball.style.top='';
  swipe.field.classList.remove('dragging');
}
arena.addEventListener('pointerdown',event => {
  if (phase !== 'catch' || now()-begin >= 117800 || event.button !== 0) return;
  const field = event.target.closest('.field.aiming');
  if (!field) return;
  const player = Number(field.closest('section').dataset.player);
  if ([...swipes.values()].some(s=>s.player===player)) return;
  const box = field.getBoundingClientRect();
  field.querySelector('svg').setAttribute('viewBox','0 0 '+box.width+' '+box.height);
  const swipe={player,field,box,line:field.querySelector('polyline'),ball:field.querySelector('.drag-ball'),
    x:event.clientX,y:event.clientY,round:roundId,aim:teams[player].aimStart,points:[]};
  swipes.set(event.pointerId,swipe);
  field.classList.add('dragging');
  drawSwipe(swipe,event);
  arena.setPointerCapture(event.pointerId);
});
arena.addEventListener('pointermove',event => {
  const swipe=swipes.get(event.pointerId);
  if (swipe) drawSwipe(swipe,event);
});
arena.addEventListener('pointerup',event => {
  const swipe=swipes.get(event.pointerId);
  if (!swipe) return;
  swipes.delete(event.pointerId);
  const point=drawSwipe(swipe,event);
  clearSwipe(swipe);
  if (swipe.round !== roundId || swipe.aim !== teams[swipe.player].aimStart) return;
  const up=swipe.y-event.clientY;
  if (up>=Math.min(26,swipe.box.height*.22) && up>=Math.abs(event.clientX-swipe.x)) {
    throwBall(swipe.player,{x:point.x-swipe.box.width/2,y:point.y-swipe.box.height/2,
      width:swipe.box.width,height:swipe.box.height,path:swipe.points.join(' ')});
  } else if (phase === 'catch') render();
});
for (const type of ['pointercancel','lostpointercapture']) {
  arena.addEventListener(type,event => {
    const swipe=swipes.get(event.pointerId);
    if (swipe) clearSwipe(swipe);
    swipes.delete(event.pointerId);
    if (swipe && phase === 'catch') render();
  });
}

const musicButton=document.querySelector('#music');
let audio,musicGain,musicTimer,musicBeat=0,musicOn=true;
const soundtracks = {
  beginner:{
    captureVoice:'sine', battleVoice:'triangle', root:60, harmony:4, accents:[0,2],
    capture:[60,64,67,69,67,64,62,67,60,64,67,72,69,67,64,62],
    battle:[57,57,60,64,67,64,60,55,53,57,60,65,64,60,56,52]
  },
  advanced:{
    captureVoice:'triangle', battleVoice:'sine', root:62, harmony:3, accents:[0,3],
    capture:[62,65,69,72,69,65,64,69,62,65,69,74,72,69,65,64],
    battle:[62,62,65,69,74,72,69,65,58,58,62,65,69,67,65,60]
  },
  challenge:{
    captureVoice:'sine', battleVoice:'triangle', root:64, harmony:3, accents:[0,1,3],
    capture:[64,67,71,76,74,71,67,71,64,67,71,79,76,74,71,67],
    battle:[64,67,64,71,76,74,71,67,60,64,60,67,72,71,67,62]
  }
};
function playNote(midi,length,volume,type,delay=0) {
  const tone=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+delay;
  tone.type=type;
  tone.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(volume,t+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  tone.connect(gain).connect(musicGain);
  tone.start(t);
  tone.stop(t+length+.01);
}
function musicPulse() {
  const mode=ui.dataset.phase;
  if (mode==='idle'||mode==='end'||!musicOn||document.hidden||audio?.state!=='running') return;
  const track = soundtracks[ui.dataset.level];
  const beat = musicBeat % 4;
  if (mode === 'team') {
    if (beat%2 === 0) playNote(track.root+(beat===2?7:0),.68,.1,'sine');
    if (beat === 0) playNote(track.root+track.harmony,.88,.05,'triangle',.08);
  } else if (mode === 'battle') {
    const note = track.battle[musicBeat%track.battle.length];
    playNote(note,.34,.15,track.battleVoice);
    if (beat%2 === 0) playNote(track.root-12+(beat===2?7:0),.34,.12,'triangle');
    if (track.accents.includes(beat)) playNote(31,.17,.18,'sine');
    if (beat === 1 || beat === 3) playNote(87,.072,.055,'triangle',.12);
    if (beat === 3) playNote(note+12,.19,.062,'sine',.095);
  } else {
    const note = track.capture[musicBeat%track.capture.length];
    playNote(note,.42,.12,track.captureVoice);
    if (beat === 0) {
      playNote(track.root-12,.81,.074,'sine');
      playNote(track.root+track.harmony,.68,.045,'triangle',.09);
    } else if (beat === 2) {
      playNote(note+12,.23,.052,'sine',.08);
    }
  }
  musicBeat++;
}
function playBattleIntro() {
  musicBeat = 0;
  if (!musicOn || audio?.state !== 'running') return;
  const root = soundtracks[ui.dataset.level].battle[0];
  playNote(root,.22,.14,'triangle');
  playNote(root+7,.24,.14,'triangle',.14);
  playNote(root+12,.42,.17,'triangle',.28);
}

function playStrike(combo,element) {
  if (!musicOn || audio?.state !== 'running') return;
  const root = {火:62,水:67,木:60,雷:71,冰:74,光:76}[element];
  const special = combo >= 3;
  const ultimate = combo === 5;
  const now = audio.currentTime;
  const sweep = audio.createOscillator(), gain = audio.createGain();
  sweep.type = special ? 'sawtooth' : 'triangle';
  sweep.frequency.setValueAtTime(special ? 160 : 280,now);
  sweep.frequency.exponentialRampToValueAtTime(special ? 720 : 120,now+.18);
  gain.gain.setValueAtTime(.0001,now);
  gain.gain.exponentialRampToValueAtTime(special ? .09 : .06,now+.055);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.23);
  sweep.connect(gain).connect(musicGain);
  sweep.start(now);
  sweep.stop(now+.24);
  playNote(special ? 30 : 38,.28,.21,'sine',.23);
  playNote(root,.21,.14,'triangle',.23);
  if (special) {
    playNote(root+7,.30,.13,'triangle',.31);
    playNote(root+12,.35,.10,'sine',.39);
  }
  if (ultimate) {
    playNote(root+19,.33,.10,'triangle',.46);
    playNote(root+24,.26,.07,'sine',.53);
  }
}
function playVictory(draw) {
  if (!musicOn || audio?.state !== 'running') return;
  const melody = draw ? [60,64,67,64] : [60,64,67,72,76,79];
  melody.forEach((note,i) => playNote(note,i===melody.length-1?.62:.24,.15,'triangle',i*.155));
}

function enableMusic() {
  if (!musicOn) return;
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if (!AudioEngine) return;
  if (!audio) {
    audio=new AudioEngine();
    musicGain=audio.createGain();
    musicGain.gain.value=.8;
    musicGain.connect(audio.destination);
  }
  if (audio.state !== 'running') {
    audio.resume().then(() => {
      musicPulse();
      if (arenaPreview && phase === 'battle' && battleCorrect === 0) playBattleIntro();
    }).catch(()=>{});
  }
  if (!musicTimer) musicTimer=setInterval(musicPulse,300);
}
musicButton.addEventListener('click',() => {
  musicOn=!musicOn;
  musicButton.setAttribute('aria-pressed',String(musicOn));
  musicButton.textContent=musicOn?'配樂開':'配樂關';
  if (musicGain) musicGain.gain.setTargetAtTime(musicOn?.8:0,audio.currentTime,.02);
  if (musicOn) enableMusic();
});
const startButton = document.querySelector('#start');
if (arenaPreview) {
  preloadArena(levels.beginner);
  startButton.textContent = '開始擂台試打';
  document.querySelector('#stage').textContent = '擂台試打';
  clock.textContent = '2:45';
}
startButton.addEventListener('click',() => {start();enableMusic();});
arena.addEventListener('pointerdown',() => {
  if (musicOn && audio?.state !== 'running') enableMusic();
});
document.querySelector('#replay').addEventListener('click',() => {
  ui.dataset.phase = 'idle';
  document.querySelector('#match').hidden = true;
  setup.hidden = false;
  document.querySelector('#stage').textContent = arenaPreview?'擂台試打':levels[levelSelect.value].name;
  clock.textContent = arenaPreview?'2:45':'5:00';
});
