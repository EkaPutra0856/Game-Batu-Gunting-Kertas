document.addEventListener('DOMContentLoaded', () => {

  /* ── Constants ── */
  const CH = {
    rock:     { em:'✊',  nm:'BATU' },
    paper:    { em:'🖐️', nm:'KERTAS' },
    scissors: { em:'✌️', nm:'GUNTING' }
  };
  const CK = ['rock','paper','scissors'];

  /* ── State ── */
  let G = {};
  
  let templatePlayers = ['eka', 'azizah', 'nana', 'ara', 'lidya', 'nafisa', 'isna', 'salsa'];
  let editingIndex = -1; 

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

  /* ── Audio Synthesizer (Web Audio API) ── */
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  
  function playTone(freq, type, duration, vol = 0.05) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  const sfx = {
    hover: () => playTone(500, 'sine', 0.1, 0.03),
    tickNorm: () => playTone(300, 'square', 0.05, 0.02),
    tickUrg: () => playTone(600, 'square', 0.08, 0.04),
    win: () => { playTone(523.25, 'sine', 0.1, 0.05); setTimeout(()=>playTone(659.25, 'sine', 0.2, 0.05), 100); setTimeout(()=>playTone(783.99, 'sine', 0.4, 0.05), 200); },
    lose: () => { playTone(250, 'sawtooth', 0.2, 0.05); setTimeout(()=>playTone(200, 'sawtooth', 0.4, 0.05), 150); },
    draw: () => playTone(350, 'triangle', 0.2, 0.03),
    select: () => playTone(400, 'square', 0.1, 0.05)
  };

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
  $('btn-start').addEventListener('click', () => {
    if (audioCtx.state === 'suspended') audioCtx.resume(); 
    openModal();
  });
  
  $('btn-add').addEventListener('click', () => {
    if (editingIndex !== -1) saveEdit(editingIndex);
    templatePlayers.push(`Player ${templatePlayers.length + 1}`);
    renderPlayers();
    
    setTimeout(() => {
      const container = $('names-container');
      container.scrollTop = container.scrollHeight;
    }, 10);
  });

  $('names-container').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-act');
    if (!btn) return;
    
    const idx = parseInt(btn.dataset.idx, 10);
    
    if (btn.classList.contains('edit')) {
      if (editingIndex !== -1) saveEdit(editingIndex);
      editingIndex = idx;
      renderPlayers();
    } else if (btn.classList.contains('del')) {
      templatePlayers.splice(idx, 1);
      if (editingIndex === idx) editingIndex = -1;
      renderPlayers();
    } else if (btn.classList.contains('save')) {
      saveEdit(idx);
    }
  });

  $('names-container').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.classList.contains('pi-input')) {
      saveEdit(editingIndex);
    }
  });

  $('btn-ok').addEventListener('click', startGame);
  $('btn-ready').addEventListener('click', beginTurn);
  $('btn-menu').addEventListener('click', goMenu);

  document.querySelectorAll('.p-card').forEach(card => {
    card.addEventListener('mouseenter', sfx.hover);
    card.addEventListener('click', () => { sfx.select(); pick(card.dataset.c); });
  });

  /* ── Manajemen Daftar Pemain (Modal) ── */
  function openModal(){
    $('modal-bg').classList.add('open');
    renderPlayers();
  }

  function renderPlayers() {
    const container = $('names-container');
    container.innerHTML = '';
    
    templatePlayers.forEach((name, i) => {
      const div = document.createElement('div');
      div.className = 'player-item';
      
      if (editingIndex === i) {
        div.innerHTML = `
          <div class="pi-left">
            <span class="pi-icon">👤</span>
            <input type="text" class="pi-input" id="edit-inp-${i}" value="${name}">
          </div>
          <div class="pi-actions">
            <button class="btn-act save" data-idx="${i}">💾</button>
          </div>
        `;
        setTimeout(() => {
          const inp = $(`edit-inp-${i}`);
          if(inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        }, 10);
      } else {
        div.innerHTML = `
          <div class="pi-left">
            <span class="pi-icon">👤</span>
            <span class="pi-name">${name}</span>
          </div>
          <div class="pi-actions">
            <button class="btn-act edit" data-idx="${i}">✏️</button>
            <button class="btn-act del" data-idx="${i}">🗑️</button>
          </div>
        `;
      }
      container.appendChild(div);
    });
  }

  function saveEdit(idx) {
    const inp = $(`edit-inp-${idx}`);
    if (inp) {
      const val = inp.value.trim();
      templatePlayers[idx] = val || `Player ${idx + 1}`;
    }
    editingIndex = -1;
    renderPlayers();
  }

  /* ── Core Game Functions ── */
  function startGame(){
    let r = parseInt($('r-input').value, 10);
    
    if(!r || r < 1){ $('r-input').classList.add('err'); setTimeout(()=>$('r-input').classList.remove('err'),400); return; }
    
    if(templatePlayers.length < 1) {
      alert("Minimal harus ada 1 pemain untuk memulai game!");
      return;
    }
    
    if (editingIndex !== -1) saveEdit(editingIndex);
    
    $('modal-bg').classList.remove('open');
    
    const playersArr = templatePlayers.map(name => ({
      name: name,
      score: 0
    }));

    G = {
      np: playersArr.length,
      maxRounds: r,
      players: playersArr,
      cur: 0, round: 0, locked: false,
      tid: null, tv: 10, pc: null, ac: null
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
    const p = G.players[G.cur];
    $('h-name').textContent = p.name;
    $('h-round').textContent = `${G.round + 1} / ${G.maxRounds}`;
    
    const pips = $('h-pips');
    pips.innerHTML = ''; 
    
    const currentScore = p.score;
    const numRounds = G.maxRounds;

    // Logika baru untuk menampilkan pip hijau (positif) atau merah (negatif)
    if (currentScore > 0) {
      // Tampilkan pip hijau sebanyak skor positif
      const numPipsOn = Math.min(currentScore, numRounds);
      for (let i = 0; i < numRounds; i++) {
        const d = document.createElement('div');
        d.className = 'pip' + (i < numPipsOn ? ' on' : ''); 
        pips.appendChild(d);
      }
    } else if (currentScore < 0) {
      // Tampilkan pip merah sebanyak skor negatif (menggunakan nilai absolut)
      const numPipsNeg = Math.min(Math.abs(currentScore), numRounds); 
      for (let i = 0; i < numRounds; i++) {
        const d = document.createElement('div');
        d.className = 'pip' + (i < numPipsNeg ? ' neg' : ''); 
        pips.appendChild(d);
      }
    } else {
      // Skor nol: Tampilkan pip transparan
      for (let i = 0; i < numRounds; i++) {
        const d = document.createElement('div');
        d.className = 'pip'; 
        pips.appendChild(d);
      }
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
    G.tv=10;renderTimer(true); 
    G.tid=setInterval(()=>{
      G.tv--;
      renderTimer();
      if(G.tv<=0){clearInterval(G.tid);if(!G.pc)autoPick();}
    },1000);
  }

  function renderTimer(silent = false){
    const urg = G.tv <= 3;
    $('t-num').textContent = G.tv;
    $('t-num').className = 't-num' + (urg ? ' urg' : '');
    $('t-fill').style.width = (G.tv/10*100) + '%';
    $('t-fill').style.background = urg ? 'var(--orange)' : 'var(--cyan)';
    $('t-fill').style.boxShadow = urg ? '0 0 8px var(--orange)' : '0 0 8px var(--cyan)';
    
    if(!silent && G.tv > 0) {
      if(urg) sfx.tickUrg();
      else sfx.tickNorm();
    }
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
      win: {txt:'MENANG!',  sub:'🎉 Poin +1',   cls:'win', sfx: sfx.win},
      lose:{txt:'KALAH!',   sub:'😤 Poin -1', cls:'lose', sfx: sfx.lose},
      draw:{txt:'SERI!',    sub:'🤝 Poin Tetap',  cls:'draw', sfx: sfx.draw}
    };
    const m=M[res];
    
    $('rn-txt').textContent=m.txt;
    $('rn-txt').className='rn-txt '+m.cls;
    $('rn-sub').textContent=m.sub;
    
    m.sfx();
    if(res === 'lose' || res === 'draw') {
      const gameContainer = $('s-game');
      gameContainer.classList.remove('shake-effect');
      void gameContainer.offsetWidth;
      gameContainer.classList.add('shake-effect');
    }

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
    if(G.round>=G.maxRounds){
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
    
    const sorted=[...G.players].map((p,i)=>({...p,i})).sort((a,b)=>b.score-a.score);
    const tb=$('r-tbody');tb.innerHTML='';
    
    let currentRank = 1;
    let previousScore = null;

    sorted.forEach((p,i)=>{
      if (previousScore !== null && p.score < previousScore) {
        currentRank++;
      }
      previousScore = p.score;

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
  }
});