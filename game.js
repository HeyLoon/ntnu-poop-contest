// Core Game Loop & Mechanics for 臺師大拉屎大賽 (NTNU Poop Contest)
(function () {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const S = window.PixelSprites;
  const audio = new window.RetroAudio();

  // DOM Elements
  const overlayTitle = document.getElementById('overlay-title');
  const overlayResult = document.getElementById('overlay-result');
  const p1NameInput = document.getElementById('p1-name');
  const p2NameInput = document.getElementById('p2-name');
  const btnStart = document.getElementById('btn-start');
  const btnRematch = document.getElementById('btn-rematch');
  const btnHome = document.getElementById('btn-home');
  const btnSound = document.getElementById('btn-sound');
  const btnBgm = document.getElementById('btn-bgm');
  const statusTicker = document.getElementById('status-ticker');

  const keyEls = {
    'p1-left': document.getElementById('key-p1-left'),
    'p1-right': document.getElementById('key-p1-right'),
    'p1-fever': document.getElementById('key-p1-fever'),
    'p2-left': document.getElementById('key-p2-left'),
    'p2-right': document.getElementById('key-p2-right'),
    'p2-fever': document.getElementById('key-p2-fever'),
  };

  // Game State
  const state = {
    phase: 'title', // 'title' | 'countdown' | 'playing' | 'coronation' | 'result'
    opponent: '2p', // '2p' | 'cpu'
    rule: 'time20', // 'time20' | 'race30'
    time: 0,
    timeLeft: 20,
    targetPoops: 30,
    countdownTimer: 0,
    lastCountdownNum: 4,
    coronationTimer: 0,
    lastUrgentSec: 6,
    shakeTime: 0,
    shakeMag: 0,
    winnerIndex: -1, // 0, 1, or 2 (tie)
    particles: [],
    floatingTexts: [],
    confetti: [],
  };

  function createPlayer(id) {
    const isLeft = id === 0;
    return {
      id,
      name: isLeft ? '誠正戰神' : '勤樸霸主',
      seatX: isLeft ? 64 : S.W - 64,
      seatY: 162,
      basinX: isLeft ? 142 : S.W - 142,
      basinY: 178,
      score: 0,
      weightKg: 0,
      goldCount: 0,
      pushGauge: 0,
      feverGauge: 0,
      feverTimer: 0,
      feverDuration: 3.2,
      feverAutoTick: 0,
      combo: 0,
      maxCombo: 0,
      lastSide: null, // 'left' | 'right'
      strainTimer: 0,
      strainLevel: 0,
      pushBounce: 0,
      tpSpin: 0,
      mood: 'normal', // 'normal' | 'winner' | 'loser'
      flyingPoops: [],
      stackedPoops: [],
      cpuTimer: 0,
      cpuSide: 'left',
    };
  }

  let players = [createPlayer(0), createPlayer(1)];

  function setTicker(msg) {
    statusTicker.textContent = msg;
  }

  function resetMatch() {
    players = [createPlayer(0), createPlayer(1)];
    players[0].name = (p1NameInput.value || '誠正戰神').trim().slice(0, 8);
    const defaultP2 = state.opponent === 'cpu' ? '東亞系電腦' : '勤樸霸主';
    players[1].name = (p2NameInput.value || defaultP2).trim().slice(0, 8);
    if (state.opponent === 'cpu' && p2NameInput.value.trim() === '勤樸霸主') {
      players[1].name = '東亞系電腦';
    }

    state.timeLeft = 20;
    state.targetPoops = 30;
    state.countdownTimer = 2.6;
    state.lastCountdownNum = 4;
    state.coronationTimer = 0;
    state.lastUrgentSec = 6;
    state.shakeTime = 0;
    state.winnerIndex = -1;
    state.particles = [];
    state.floatingTexts = [];
    state.confetti = [];
    updateFeverKeyHighlights();
  }

  function startMatch() {
    audio.ensureContext();
    resetMatch();
    state.phase = 'countdown';
    overlayTitle.classList.remove('active');
    overlayResult.classList.remove('active');
    setTicker('各就各位！雙手放在鍵盤上準備開拉！');
  }

  function goHome() {
    audio.stopBGM();
    state.phase = 'title';
    overlayResult.classList.remove('active');
    overlayTitle.classList.add('active');
    players.forEach((p) => {
      p.mood = 'normal';
    });
    setTicker('雙手準備好，爭奪東亞系屎王！');
  }

  function triggerShake(duration, mag) {
    state.shakeTime = Math.max(state.shakeTime, duration);
    state.shakeMag = Math.max(state.shakeMag, mag);
  }

  function addFloatingText(x, y, text, color = '#ffd447', life = 0.85) {
    state.floatingTexts.push({
      x,
      y,
      vy: -22,
      text,
      color,
      life,
      maxLife: life,
    });
  }

  function spawnSweat(p) {
    const dir = p.id === 0 ? 1 : -1;
    for (let i = 0; i < 2; i++) {
      state.particles.push({
        x: p.seatX - dir * 8 + (Math.random() - 0.5) * 10,
        y: p.seatY - 30 + Math.random() * 6,
        vx: -dir * (18 + Math.random() * 24),
        vy: -24 - Math.random() * 20,
        gravity: 95,
        size: 2,
        color: '#72efdd',
        life: 0.45 + Math.random() * 0.2,
      });
    }
  }

  function spawnSplat(x, y, isGolden) {
    const colors = isGolden
      ? ['#ffd447', '#fff6a8', '#ff9f1c', '#ffffff']
      : ['#824923', '#b57242', '#592e12', '#a8653b'];
    const count = isGolden ? 14 : 7;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * Math.random();
      const spd = 22 + Math.random() * (isGolden ? 65 : 40);
      state.particles.push({
        x,
        y: y - 3,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        gravity: 130,
        size: isGolden && i % 2 === 0 ? 3 : 2,
        color: colors[i % colors.length],
        life: 0.38 + Math.random() * 0.3,
      });
    }
  }

  function spawnConfettiBurst(count = 70) {
    const colors = ['#ffd447', '#ff5c6c', '#43b5ff', '#52b788', '#ffffff', '#ff9f1c'];
    for (let i = 0; i < count; i++) {
      state.confetti.push({
        x: Math.random() * S.W,
        y: -10 - Math.random() * 90,
        vx: (Math.random() - 0.5) * 32,
        vy: 28 + Math.random() * 44,
        color: colors[i % colors.length],
        size: Math.random() < 0.25 ? 3 : 2,
        isGoldenPoop: Math.random() < 0.14,
        wobble: Math.random() * Math.PI * 2,
      });
    }
  }

  // Compute organic pyramid slot position inside contestant's Poop Basin
  function computeStackSlot(index, basinX, basinY) {
    // Layers: bottom has 6 wide, tapering slightly upward, then keeps piling nicely
    let remaining = index;
    let layer = 0;
    let capacity = 6;
    while (remaining >= capacity) {
      remaining -= capacity;
      layer++;
      capacity = Math.max(2, 6 - Math.floor(layer / 2));
    }
    const spread = Math.max(12, capacity * 8.5);
    const frac = capacity === 1 ? 0.5 : remaining / (capacity - 1);
    const jitterX = Math.sin(index * 4.7) * 3.5;
    const x = basinX - spread / 2 + frac * spread + jitterX;
    const y = basinY + 4 - layer * 7.2 + Math.cos(index * 3.1) * 1.2;
    return { x, y: Math.max(58, y) };
  }

  function launchPoop(p, isFeverBonus = false) {
    const isGolden = Math.random() < (p.feverTimer > 0 ? 0.2 : 0.09);
    const variants = ['normal', 'normal', 'dark', 'corn'];
    const variant = isGolden ? 'golden' : variants[Math.floor(Math.random() * variants.length)];
    const value = isGolden ? 3 : 1;
    const big = isGolden || p.combo >= 8 || isFeverBonus;

    const dir = p.id === 0 ? 1 : -1;
    const startX = p.seatX + dir * 24;
    const startY = p.seatY + 14;
    const slot = computeStackSlot(p.stackedPoops.length + p.flyingPoops.length, p.basinX, p.basinY);

    p.flyingPoops.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: slot.x,
      targetY: slot.y,
      t: 0,
      dur: 0.22,
      variant,
      value,
      big,
    });
  }

  function handlePush(playerIdx, side) {
    if (state.phase !== 'playing') return;
    const p = players[playerIdx];

    const alternated = p.lastSide !== null && p.lastSide !== side;
    p.lastSide = side;

    if (alternated) {
      p.combo++;
      if (p.combo > p.maxCombo) p.maxCombo = p.combo;
    } else if (p.combo > 0) {
      p.combo = Math.max(0, Math.floor(p.combo * 0.5));
    }

    const comboMult = 1 + Math.min(0.65, p.combo * 0.035);
    const feverMult = p.feverTimer > 0 ? 2.15 : 1;
    const baseGain = alternated ? 34 : 22;

    p.pushGauge += baseGain * comboMult * feverMult;
    p.strainTimer = 0.28;
    p.strainLevel = Math.min(1, p.strainLevel + 0.22);
    p.pushBounce = 1;
    p.tpSpin += 1.4;

    if (p.feverTimer <= 0) {
      p.feverGauge = Math.min(100, p.feverGauge + (alternated ? 7.5 : 4.2));
    }

    audio.playPush(playerIdx, p.combo);
    if (Math.random() < 0.45) spawnSweat(p);

    // Emit poops for every 100 gauge accumulated
    while (p.pushGauge >= 100) {
      p.pushGauge -= 100;
      launchPoop(p, false);
    }

    updateFeverKeyHighlights();
  }

  function handleFever(playerIdx) {
    if (state.phase !== 'playing') return;
    const p = players[playerIdx];
    if (p.feverGauge < 100 || p.feverTimer > 0) return;

    p.feverGauge = 0;
    p.feverTimer = p.feverDuration;
    p.feverAutoTick = 0.12;
    audio.playFever();
    triggerShake(0.32, 3.2);

    const skillName = playerIdx === 0 ? '大冰奶爆發！' : '麻辣燙爆發！';
    addFloatingText(p.seatX, p.seatY - 46, skillName, '#ffd447', 1.2);
    setTicker(
      playerIdx === 0
        ? `🥤 ${p.name} 狂飲早餐店大冰奶，進入噴射狂拉模式！`
        : `🌶️ ${p.name} 吃下和平東路麻辣燙，腸胃全面失守！`
    );
    // Instant bonus launch!
    launchPoop(p, true);
    updateFeverKeyHighlights();
  }

  function finishMatch() {
    state.phase = 'coronation';
    state.coronationTimer = 1.25;
    audio.stopBGM();
    audio.playVictory();
    triggerShake(0.35, 3);
    spawnConfettiBurst(85);

    // Flush any flying poops immediately so scores are exact
    players.forEach((p) => {
      while (p.flyingPoops.length > 0) {
        const fp = p.flyingPoops.shift();
        landPoop(p, fp, true);
      }
    });

    if (players[0].score > players[1].score) {
      state.winnerIndex = 0;
      players[0].mood = 'winner';
      players[1].mood = 'loser';
      setTicker(`👑 恭喜 ${players[0].name} 登基成為「東亞系屎王」！`);
    } else if (players[1].score > players[0].score) {
      state.winnerIndex = 1;
      players[1].mood = 'winner';
      players[0].mood = 'loser';
      setTicker(`👑 恭喜 ${players[1].name} 登基成為「東亞系屎王」！`);
    } else {
      state.winnerIndex = 2;
      players[0].mood = 'winner';
      players[1].mood = 'winner';
      setTicker('👑 世紀平手！雙人並列「東亞系屎王」！');
    }
  }

  function showResultOverlay() {
    state.phase = 'result';
    const titleEl = document.getElementById('result-title');
    const winnerEl = document.getElementById('result-winner');
    const commentEl = document.getElementById('result-comment');

    const p1 = players[0];
    const p2 = players[1];

    if (state.winnerIndex === 2) {
      titleEl.textContent = '雙重東亞系屎王';
      winnerEl.textContent = `${p1.name} 與 ${p2.name} 並列稱王！`;
      commentEl.textContent = '「兩位括約肌旗鼓相當，誠大樓廁所甘拜下風！」';
    } else {
      const win = players[state.winnerIndex];
      titleEl.textContent = '👑 東亞系屎王 👑';
      winnerEl.textContent = `${win.name} 榮獲稱號！`;
      commentEl.textContent = pickComment(win);
    }

    document.getElementById('stat-p1-name').textContent = p1.name;
    document.getElementById('stat-p1-count').textContent = `${p1.score} 坨`;
    document.getElementById('stat-p1-weight').textContent = `${p1.weightKg.toFixed(1)} kg`;
    document.getElementById('stat-p1-combo').textContent = `${p1.maxCombo} 連擊`;
    document.getElementById('stat-p1-gold').textContent = `${p1.goldCount} 顆`;

    document.getElementById('stat-p2-name').textContent = p2.name;
    document.getElementById('stat-p2-count').textContent = `${p2.score} 坨`;
    document.getElementById('stat-p2-weight').textContent = `${p2.weightKg.toFixed(1)} kg`;
    document.getElementById('stat-p2-combo').textContent = `${p2.maxCombo} 連擊`;
    document.getElementById('stat-p2-gold').textContent = `${p2.goldCount} 顆`;

    overlayResult.classList.add('active');
  }

  function pickComment(winner) {
    if (winner.goldCount >= 4) {
      return '「金光閃閃！傳說中的黃金腸道，文學院全都震驚了！」';
    }
    if (winner.score >= 45) {
      return '「順暢如和平東路綠燈一路通，清潔阿姨直呼不可思議！」';
    }
    if (winner.score >= 30) {
      return '「早餐店大冰奶唯一真神，東亞系走廊已瀰漫傳奇氣息！」';
    }
    if (winner.maxCombo >= 20) {
      return '「行雲流水般的節奏掌控，堪稱師大衛浴界貝多芬！」';
    }
    return '「穩紮穩打登基衛冕，誠正勤樸的最佳腸胃典範！」';
  }

  function landPoop(p, fp, silent = false) {
    p.score += fp.value;
    p.weightKg += fp.variant === 'golden' ? 0.9 : fp.big ? 0.45 : 0.32;
    if (fp.variant === 'golden') {
      p.goldCount++;
    }

    p.stackedPoops.push({
      x: fp.targetX,
      y: fp.targetY,
      variant: fp.variant,
      big: fp.big,
      squash: 0.65,
    });

    if (!silent) {
      audio.playPlop(fp.variant === 'golden');
      spawnSplat(fp.targetX, fp.targetY, fp.variant === 'golden');
      if (fp.variant === 'golden') {
        triggerShake(0.18, 2.2);
        addFloatingText(fp.targetX, fp.targetY - 14, '★黃金+3!', '#ffd447', 1.0);
        setTicker(`✨ ${p.name} 拉出傳說中的黃金大便（+3 坨）！`);
      } else {
        const label = p.combo >= 12 ? `+${fp.value} 順暢!` : `+${fp.value}`;
        addFloatingText(fp.targetX, fp.targetY - 10, label, '#fff6df', 0.65);
      }

      // Check race-to-30 win condition
      if (state.rule === 'race30' && p.score >= state.targetPoops && state.phase === 'playing') {
        finishMatch();
      }
    }
  }

  function updateFeverKeyHighlights() {
    if (keyEls['p1-fever']) {
      keyEls['p1-fever'].classList.toggle(
        'fever-ready',
        state.phase === 'playing' && players[0].feverGauge >= 100 && players[0].feverTimer <= 0
      );
    }
    if (keyEls['p2-fever']) {
      keyEls['p2-fever'].classList.toggle(
        'fever-ready',
        state.phase === 'playing' && players[1].feverGauge >= 100 && players[1].feverTimer <= 0
      );
    }
  }

  function flashKeycap(id) {
    const el = keyEls[id];
    if (!el) return;
    el.classList.add('pressed');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('pressed'), 90);
  }

  // Update Simulation
  function update(dt) {
    state.time += dt;

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
    }

    // Countdown Phase
    if (state.phase === 'countdown') {
      state.countdownTimer -= dt;
      const num = Math.ceil(state.countdownTimer);
      if (num < state.lastCountdownNum && num >= 1) {
        state.lastCountdownNum = num;
        audio.playCountdown(false);
      }
      if (state.countdownTimer <= 0) {
        state.phase = 'playing';
        audio.playCountdown(true);
        audio.startBGM(false);
        setTicker('💩 開拉！！左右交替按鍵最順暢！');
      }
    }

    // Playing Phase
    if (state.phase === 'playing') {
      if (state.rule === 'time20') {
        state.timeLeft -= dt;
        const secCeil = Math.ceil(state.timeLeft);
        if (secCeil <= 5 && secCeil >= 1 && secCeil < state.lastUrgentSec) {
          state.lastUrgentSec = secCeil;
          audio.playUrgentTick();
          audio.setBGMFast(true);
          if (secCeil === 5) {
            setTicker('🔥 最後 5 秒！括約肌全力衝刺！');
          }
        }
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          finishMatch();
        }
      }

      // CPU Opponent Logic for 2P
      if (state.opponent === 'cpu') {
        const cpu = players[1];
        cpu.cpuTimer -= dt;
        if (cpu.feverGauge >= 100 && cpu.feverTimer <= 0) {
          handleFever(1);
          flashKeycap('p2-fever');
        } else if (cpu.cpuTimer <= 0) {
          // Adaptive lively tempo so matches are thrilling!
          const behind = players[0].score - cpu.score;
          const baseRate = behind > 3 ? 0.125 : behind < -4 ? 0.185 : 0.15;
          cpu.cpuTimer = baseRate + Math.random() * 0.045;
          cpu.cpuSide = cpu.cpuSide === 'left' ? 'right' : 'left';
          handlePush(1, cpu.cpuSide);
          flashKeycap(cpu.cpuSide === 'left' ? 'p2-left' : 'p2-right');
        }
      }
    }

    // Coronation pause before showing stat card
    if (state.phase === 'coronation') {
      state.coronationTimer -= dt;
      if (state.coronationTimer <= 0) {
        showResultOverlay();
      }
    }

    // Update both players
    players.forEach((p) => {
      if (p.strainTimer > 0) {
        p.strainTimer = Math.max(0, p.strainTimer - dt);
      } else {
        p.strainLevel = Math.max(0, p.strainLevel - dt * 1.5);
      }

      if (p.pushBounce > 0) {
        p.pushBounce = Math.max(0, p.pushBounce - dt * 9);
      }

      if (p.feverTimer > 0) {
        p.feverTimer = Math.max(0, p.feverTimer - dt);
        p.feverAutoTick -= dt;
        p.tpSpin += dt * 10;
        if (state.phase === 'playing' && p.feverAutoTick <= 0) {
          p.feverAutoTick = 0.27;
          launchPoop(p, true);
        }
        if (p.feverTimer === 0) {
          updateFeverKeyHighlights();
        }
      }

      // Flying poop projectiles
      for (let i = p.flyingPoops.length - 1; i >= 0; i--) {
        const fp = p.flyingPoops[i];
        fp.t += dt / fp.dur;
        if (fp.t >= 1) {
          p.flyingPoops.splice(i, 1);
          landPoop(p, fp, false);
        } else {
          const arc = Math.sin(fp.t * Math.PI) * 28;
          fp.x = fp.startX + (fp.targetX - fp.startX) * fp.t;
          fp.y = fp.startY + (fp.targetY - fp.startY) * fp.t - arc;
        }
      }

      // Settle squash-and-stretch on stacked poops
      p.stackedPoops.forEach((sp) => {
        if (sp.squash < 1) {
          sp.squash = Math.min(1, sp.squash + dt * 3.5);
        }
      });
    });

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
      } else {
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }

    // Update floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatingTexts.splice(i, 1);
      } else {
        ft.y += ft.vy * dt;
      }
    }

    // Update coronation confetti
    if (state.phase === 'coronation' || state.phase === 'result') {
      state.confetti.forEach((c) => {
        c.wobble += dt * 4;
        c.x += (c.vx + Math.sin(c.wobble) * 14) * dt;
        c.y += c.vy * dt;
        if (c.y > S.H + 10) {
          c.y = -10;
          c.x = Math.random() * S.W;
        }
      });
    }
  }

  // Render Pixel Frame
  function render() {
    ctx.save();
    if (state.shakeTime > 0) {
      const dx = Math.round((Math.random() - 0.5) * 2 * state.shakeMag);
      const dy = Math.round((Math.random() - 0.5) * 2 * state.shakeMag);
      ctx.translate(dx, dy);
    }

    // 1. Arena background & stalls
    S.drawArena(ctx, state.time, players);

    // 2. Toilets, Basins, Contestants & Poop Mountains
    const p1Lead = players[0].score > players[1].score;
    const p2Lead = players[1].score > players[0].score;

    players.forEach((p, idx) => {
      const isGoldenToilet = p.mood === 'winner' || p.feverTimer > 0;
      const shakeX = p.strainTimer > 0 ? Math.sin(state.time * 40) * 0.7 : 0;

      // Basin tray
      S.drawPoopBasin(
        ctx,
        p.basinX,
        p.basinY,
        idx === 0 ? '#ff5c6c' : '#43b5ff',
        idx === 0 ? p1Lead : p2Lead
      );

      // Toilet pedestal
      S.drawToilet(ctx, p.seatX, p.seatY, idx === 0, isGoldenToilet, shakeX);

      // Contestant sitting on toilet
      S.drawContestant(ctx, p, state.time);

      // Stacked Poop Mountain!
      let highestY = p.basinY;
      for (let i = 0; i < p.stackedPoops.length; i++) {
        const sp = p.stackedPoops[i];
        if (sp.y < highestY) highestY = sp.y;
        S.drawPoop(ctx, sp.x, sp.y, sp.variant, 1, sp.big, sp.squash);
      }

      // Stink waves & buzzing flies over mountain
      if (p.stackedPoops.length > 0) {
        S.drawStinkWaves(ctx, p.basinX, highestY - 6, p.stackedPoops.length, state.time, p.feverTimer > 0);
        S.drawFlies(ctx, p.basinX, highestY - 4, p.stackedPoops.length, state.time);
      }

      // Flying poops mid-air
      p.flyingPoops.forEach((fp) => {
        S.drawPoop(ctx, fp.x, fp.y, fp.variant, 1, fp.big, 1);
      });

      // Fever drink/food icon pop-in above head during FEVER
      if (p.feverTimer > 0) {
        const bob = Math.sin(state.time * 14) * 2;
        S.drawFeverIcon(ctx, idx, p.seatX, p.seatY - 46 + bob);
      }

      // Combo indicator pill
      if (state.phase === 'playing' && p.combo >= 4) {
        const cx = p.seatX;
        const cy = 104;
        S.px(ctx, cx - 22, cy - 7, 44, 11, '#1a1224');
        S.px(ctx, cx - 21, cy - 6, 42, 9, p.combo >= 12 ? '#ffd447' : idx === 0 ? '#a92836' : '#1a659e');
        ctx.fillStyle = p.combo >= 12 ? '#1a1224' : '#ffffff';
        ctx.font = 'bold 7px "DotGothic16", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${p.combo} 順暢連擊`, cx, cy + 1);
      }
    });

    // 3. Particles
    state.particles.forEach((pt) => {
      S.px(ctx, pt.x, pt.y, pt.size, pt.size, pt.color);
    });

    // 4. Floating Texts
    state.floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = 'bold 9px "DotGothic16", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1a1224';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    });

    // 5. Top HUD
    S.drawHUD(ctx, state, players);

    // 6. Countdown Overlay Banner on Canvas
    if (state.phase === 'countdown') {
      const n = Math.ceil(state.countdownTimer);
      const label = n > 0 ? `${n}` : '開拉！';
      S.px(ctx, 132, 88, 120, 44, '#1a1224');
      S.px(ctx, 134, 90, 116, 40, '#a92836');
      S.px(ctx, 136, 92, 112, 36, '#231932');
      ctx.fillStyle = '#ffd447';
      ctx.font = 'bold 22px "Press Start 2P", "DotGothic16", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, S.W / 2, 119);
    }

    // 7. Coronation Confetti & Golden Banner
    if (state.phase === 'coronation' || state.phase === 'result') {
      state.confetti.forEach((c) => {
        if (c.isGoldenPoop) {
          S.drawPoop(ctx, c.x, c.y, 'golden', 1, false, 1);
        } else {
          S.px(ctx, c.x, c.y, c.size, c.size, c.color);
        }
      });

      if (state.phase === 'coronation') {
        S.px(ctx, 72, 74, 240, 40, '#1a1224');
        S.px(ctx, 74, 76, 236, 36, '#ffd447');
        S.px(ctx, 76, 78, 232, 32, '#7d1c27');
        ctx.fillStyle = '#ffd447';
        ctx.font = 'bold 16px "DotGothic16", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('👑 東亞系屎王 誕生！ 👑', S.W / 2, 100);
      }
    }

    ctx.restore();
  }

  // Main RAF Loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement && document.activeElement.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      if (e.code === 'Enter') {
        document.activeElement.blur();
      }
      return;
    }

    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    // Space / Enter to start or rematch
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      if (state.phase === 'title' || state.phase === 'result') {
        startMatch();
        return;
      }
    }

    if (e.repeat || state.phase !== 'playing') return;

    // 1P Controls: A / D + W (or S)
    if (e.code === 'KeyA') {
      handlePush(0, 'left');
      flashKeycap('p1-left');
    } else if (e.code === 'KeyD') {
      handlePush(0, 'right');
      flashKeycap('p1-right');
    } else if (e.code === 'KeyW' || e.code === 'KeyS') {
      handleFever(0);
      flashKeycap('p1-fever');
    }

    // 2P Controls (only when 2p mode): ArrowLeft/ArrowRight or J/L + ArrowUp/I
    if (state.opponent === '2p') {
      if (e.code === 'ArrowLeft' || e.code === 'KeyJ') {
        handlePush(1, 'left');
        flashKeycap('p2-left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyL') {
        handlePush(1, 'right');
        flashKeycap('p2-right');
      } else if (e.code === 'ArrowUp' || e.code === 'KeyI') {
        handleFever(1);
        flashKeycap('p2-fever');
      }
    }
  });

  // On-screen clickable keycaps (great for mouse/touch or quick demo)
  Object.entries(keyEls).forEach(([sim, el]) => {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state.phase !== 'playing') return;
      flashKeycap(sim);
      if (sim === 'p1-left') handlePush(0, 'left');
      else if (sim === 'p1-right') handlePush(0, 'right');
      else if (sim === 'p1-fever') handleFever(0);
      else if (state.opponent === '2p') {
        if (sim === 'p2-left') handlePush(1, 'left');
        else if (sim === 'p2-right') handlePush(1, 'right');
        else if (sim === 'p2-fever') handleFever(1);
      }
    });
  });

  // UI Buttons & Mode Toggles
  btnStart.addEventListener('click', startMatch);
  btnRematch.addEventListener('click', startMatch);
  btnHome.addEventListener('click', goHome);

  btnSound.addEventListener('click', () => {
    audio.sfxEnabled = !audio.sfxEnabled;
    btnSound.textContent = audio.sfxEnabled ? '🔊 音效:開' : '🔇 音效:關';
  });

  btnBgm.addEventListener('click', () => {
    audio.bgmEnabled = !audio.bgmEnabled;
    btnBgm.textContent = audio.bgmEnabled ? '🎵 BGM:開' : '🎵 BGM:關';
    if (!audio.bgmEnabled) {
      audio.stopBGM();
    } else if (state.phase === 'playing') {
      audio.startBGM(state.timeLeft <= 5 && state.rule === 'time20');
    }
  });

  document.querySelectorAll('[data-opponent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.opponent = btn.dataset.opponent;
      document.querySelectorAll('[data-opponent]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('[data-rule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.rule = btn.dataset.rule;
      document.querySelectorAll('[data-rule]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Start rendering loop immediately so the NTNU restroom animates on the title screen
  requestAnimationFrame(loop);
})();
