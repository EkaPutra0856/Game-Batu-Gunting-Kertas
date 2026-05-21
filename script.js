document.addEventListener('DOMContentLoaded', () => {

  /* ── Constants ── */
  const CH = {
    rock:     { em:'✊',  nm:'BATU' },
    paper:    { em:'🖐️', nm:'KERTAS' },
    scissors: { em:'✌️', nm:'GUNTING' }
  };
  const CK = ['rock','paper','scissors'];
  const MAX_R = 5;

  /* ── State ── */
  let G = {};

  /* ── Helpers ── */
  const $  = id => document.getElementById(id);
  const rnd = () => CK[Math.floor(Math.random()*3)];

  function outcome(p,a){
    if(p===a) return 'draw';
    if((p==='rock'&&a==='scissors')||(p==='scissors'&&a==='paper')||(p==='paper'&&a==='rock')) return 'win';
    return 'lose';
  }

  function showScreen(id){
    document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
    $(id).classList.remove('hidden');
  }

  /* ── Background Animations ── */
  (function(){
    const c=$('bg-syms'),sy=['✊','🖐️','✌️'];
    for(let i=0;i<16;i++){
      const d=document.createElement('div');
      d.className='fsym';
      d.textContent=sy[i%3];
      d.style.cssText=`left:${Math.random()*100}%;font-size:${1.4+Math.random()*3}rem;animation-duration:${18+Math.random()*22}s;animation-delay:${-Math.random()*30}s`;
      c.appendChild(d);
    }
  })();

  /* ── Event Listeners ── */
  $('btn-start').addEventListener('click', openModal);
  $('pci').addEventListener('keydown', e => { if(e.key==='Enter') startGame(); });
  $('btn-ok').addEventListener('click', startGame);
  $('btn-ready').addEventListener('click', beginTurn);
  $('btn-menu').addEventListener('click', goMenu);

  document.querySelectorAll('.p-card').forEach(card => {
    card.addEventListener('click', () => pick(card.dataset.c));
  });

  /* ── Core Functions ── */
  function openModal(){
    $('modal-bg').classList.add('open');
    setTimeout(()=>$('pci').focus(),60);
  }

  function startGame(){
    const v=parseInt($('pci').value,10);
    if(!v||v<1){
      const el=$('pci');el.classList.add('err');
      setTimeout(()=>el.classList.remove('err'),400);return;
    }
    $('modal-bg').classList.remove('open');
    G={
      np:v,
      players:Array.from({length:v},(_,i)=>({name:`Player ${i+1}`,score:0})),
      cur:0,round:0,locked:false,
      tid:null,tv:10,pc:null,ac:null
    };
    toTrans();
  }

  function toTrans(){
    const p=G.players[G.cur];
    const el=$('tr-name');
    el.textContent=p.name.toUpperCase();
    el.style.animation='none';void el.offsetHeight;el.style.animation='';
    showScreen('s-trans');
  }

  function beginTurn(){
    G.round=0;
    showScreen('s-game');
    selPhase();
  }

  function updHdr(){
    const p=G.players[G.cur];
    $('h-name').textContent=p.name;
    $('h-round').textContent=`${G.round+1} / ${MAX_R}`;
    
    const pips=$('h-pips');pips.innerHTML='';
    const total=Math.max(0, Math.min(p.score, MAX_R));
    for(let i=0;i<MAX_R;i++){
      const d=document.createElement('div');
      d.className='pip'+(i<total?' on':'');
      pips.appendChild(d);
    }
  }

  function selPhase(){
    G.locked=false;G.pc=null;G.ac=null;
    $('phase-sel').classList.remove('gone');
    $('phase-vs').classList.add('gone');
    $('ai-flip').classList.remove('flipped');
    $('pick-lbl').textContent='PILIH KARTUMU';
    $('pick-lbl').style.color='';
    document.querySelectorAll('.p-card').forEach(c=>{
      c.classList.remove('sel','dim');
      c.style.pointerEvents=''; 
    });
    updHdr();
    startTimer();
  }

  function startTimer(){
    clearInterval(G.tid);
    G.tv=10;renderTimer();
    G.tid=setInterval(()=>{
      G.tv--;renderTimer();
      if(G.tv<=0){clearInterval(G.tid);if(!G.pc)autoPick();}
    },1000);
  }

  function renderTimer(){
    const urg=G.tv<=3;
    $('t-num').textContent=G.tv;
    $('t-num').className='t-num'+(urg?' urg':'');
    $('t-fill').style.width=(G.tv/10*100)+'%';
    $('t-fill').style.background=urg?'var(--orange)':'var(--cyan)';
    $('t-fill').style.boxShadow=urg?'0 0 8px var(--orange)':'0 0 8px var(--cyan)';
  }

  function autoPick(){
    $('pick-lbl').textContent='⚡ AUTO-PILIH!';
    $('pick-lbl').style.color='var(--orange)';
    pick(rnd(),true);
  }

  function pick(choice, _=false){
    if(G.locked) return;
    G.locked=true;
    clearInterval(G.tid);
    G.pc=choice;
    G.ac=rnd();
    document.querySelectorAll('.p-card').forEach(c=>{
      c.style.pointerEvents='none';
      if(c.dataset.c===choice) c.classList.add('sel');
      else c.classList.add('dim');
    });
    setTimeout(goVersus,420);
  }

  function goVersus(){
    const pc=CH[G.pc],ac=CH[G.ac];
    $('vs-pl-em').textContent=pc.em;$('vs-pl-nm').textContent=pc.nm;
    $('vs-ai-em').textContent=ac.em;$('vs-ai-nm').textContent=ac.nm;

    const va=$('vs-ai'),vp=$('vs-pl'),vt=$('vs-txt');
    va.classList.remove('show');vp.classList.remove('show');vt.classList.remove('show');

    $('phase-sel').classList.add('gone');
    $('phase-vs').classList.remove('gone');

    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      va.classList.add('show');vp.classList.add('show');
    }));
    setTimeout(()=>vt.classList.add('show'),280);

    const res=outcome(G.pc,G.ac);
    
    if(res==='win'){
      G.players[G.cur].score += 1;
    } else if(res==='lose') {
      G.players[G.cur].score -= 1;
    }
    
    updHdr();

    setTimeout(()=>showRN(res),680);
  }

  function showRN(res){
    const M={
      win: {txt:'MENANG!',  sub:'🎉 Poin +1',   cls:'win'},
      lose:{txt:'KALAH!',   sub:'😤 Poin -1', cls:'lose'},
      draw:{txt:'SERI!',    sub:'🤝 Poin Tetap',          cls:'draw'}
    };
    const m=M[res];
    $('rn-txt').textContent=m.txt;
    $('rn-txt').className='rn-txt '+m.cls;
    $('rn-sub').textContent=m.sub;
    const el=$('rn');
    el.classList.remove('gone');
    requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('show')));
    setTimeout(()=>{
      el.classList.remove('show');
      setTimeout(()=>{el.classList.add('gone');nextRound();},340);
    },1800);
  }

  function nextRound(){
    G.round++;
    if(G.round>=MAX_R){
      G.cur++;
      if(G.cur>=G.np)showResult();
      else toTrans();
    } else {
      selPhase();
    }
  }

  function showResult(){
    const medals=['🥇','🥈','🥉'];
    const rkcls=['rk1','rk2','rk3'];
    
    // Sorting berdasarkan skor (dari tinggi ke rendah)
    const sorted=[...G.players].map((p,i)=>({...p,i})).sort((a,b)=>b.score-a.score);
    const tb=$('r-tbody');tb.innerHTML='';
    
    let currentRank = 1;
    let previousScore = null;

    sorted.forEach((p,i)=>{
      // Jika skor pemain ini lebih kecil dari pemain sebelumnya, rank turun (angka membesar)
      if (previousScore !== null && p.score < previousScore) {
        currentRank++;
      }
      previousScore = p.score;

      // Index array untuk medali dan styling css (berbasis rank)
      const rankIndex = currentRank - 1;
      const displayMedal = medals[rankIndex] || '#' + currentRank;
      const displayClass = rkcls[rankIndex] || '';

      const tr=document.createElement('tr');
      tr.className='r-row ' + displayClass;
      tr.style.animationDelay=`${i*.12}s`;
      
      tr.innerHTML=`
        <td class="r-medal">${displayMedal}</td>
        <td class="r-name">${p.name}</td>
        <td class="r-wins">${p.score} <span class="of">pts</span></td>`;
      tb.appendChild(tr);
    });
    
    showScreen('s-result');
  }

  function goMenu(){
    showScreen('s-land');
    $('pci').value=2;
  }
});