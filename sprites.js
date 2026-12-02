// Pixel-art Sprite & NTNU Restroom Arena Renderer (384x216 virtual canvas)
(function (global) {
  const W = 384;
  const H = 216;

  // Helper: crisp integer rectangle
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Helper: draw pixel grid sprite with optional horizontal flip
  function drawMatrix(ctx, matrix, palette, x, y, scale = 1, flipX = false) {
    const rows = matrix.length;
    const cols = matrix[0].length;
    const ox = Math.round(x);
    const oy = Math.round(y);
    for (let r = 0; r < rows; r++) {
      const row = matrix[r];
      for (let c = 0; c < cols; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        const color = palette[ch];
        if (!color) continue;
        const dx = flipX ? cols - 1 - c : c;
        ctx.fillStyle = color;
        ctx.fillRect(ox + dx * scale, oy + r * scale, scale, scale);
      }
    }
  }

  // 12x10 classic coiled poop sprite
  const POOP_SMALL = [
    '.....OO.....',
    '....OLLO....',
    '....OMMO....',
    '...OLLMDO...',
    '..OMMMMMDO..',
    '..OLLMDDD0..',
    '.OMMMMMMDDO.',
    '.OLLMDDDDDO.',
    'OMMMMMDDDDDO',
    '.OOOOOOOOOO.',
  ];

  // 14x11 big coiled poop sprite (with optional corn)
  const POOP_BIG = [
    '......OO......',
    '.....OLLO.....',
    '.....OMMO.....',
    '....OLLMDO....',
    '...OMMMCMDO...',
    '..OLLMDDDDDO..',
    '..OMMMMMMMDO..',
    '.OLLMMCMDDDDO.',
    '.OMMMMMMDDDDO.',
    'OMMMMMDDDDDDDO',
    '.OOOOOOOOOOOO.',
  ];

  // 13x9 Golden Crown sprite
  const CROWN_MATRIX = [
    '..O...O...O..',
    '.OYO.OYO.OYO.',
    '.OYO.OYO.OYO.',
    '.OYYOYYYOYYO.',
    '.OYYRYYYRYYO.',
    '.OYYYYYYYYYO.',
    '.OGGGGGGGGGO.',
    '.OYYYYYYYYYO.',
    '..OOOOOOOOO..',
  ];

  const CROWN_PALETTE = {
    O: '#3b1e00',
    Y: '#ffd447',
    G: '#ff9f1c',
    R: '#e63946',
  };

  // 7x7 Strain Vein symbol
  const VEIN_MATRIX = [
    '.R...R.',
    'R.R.R.R',
    '.R...R.',
    '.......',
    '.R...R.',
    'R.R.R.R',
    '.R...R.',
  ];

  // Milk tea / Spicy bowl fever icon (10x12)
  const MILK_TEA_MATRIX = [
    '.....OO...',
    '....OYYO..',
    '..OOOOOO..',
    '.OWWWWWWO.',
    '.OCCCCCC0.',
    '.OCCCCCC0.',
    '.OCBBBBCO.',
    '..OBBBBO..',
    '..OBBBBO..',
    '..OCCCCO..',
    '...OOOO...',
  ];

  const SPICY_BOWL_MATRIX = [
    '..R..R..R.',
    '.R..R..R..',
    '..........',
    '.OOOOOOOO.',
    'ORRYRRYRRO',
    'OYYYYYYYYO',
    '.ORRRRRRO.',
    '.ORRRRRRO.',
    '..ORRRRO..',
    '...OOOO...',
  ];

  const POOP_PALETTES = {
    normal: {
      O: '#2e1609',
      L: '#b57242',
      M: '#824923',
      D: '#592e12',
      0: '#4a250d',
      C: '#824923',
    },
    dark: {
      O: '#1e0d05',
      L: '#8a5230',
      M: '#5c3118',
      D: '#3c1e0c',
      0: '#2d1508',
      C: '#5c3118',
    },
    corn: {
      O: '#2e1609',
      L: '#b57242',
      M: '#824923',
      D: '#592e12',
      0: '#4a250d',
      C: '#ffe047',
    },
    golden: {
      O: '#543000',
      L: '#fff9b8',
      M: '#ffd447',
      D: '#e09612',
      0: '#b87000',
      C: '#ffffff',
    },
  };

  function drawPoop(ctx, x, y, variant = 'normal', scale = 1, big = false, squash = 1) {
    const pal = POOP_PALETTES[variant] || POOP_PALETTES.normal;
    const mat = big ? POOP_BIG : POOP_SMALL;
    const w = mat[0].length * scale;
    const h = mat.length * scale;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(2 - squash, squash);
    drawMatrix(ctx, mat, pal, -w / 2, -h, scale, false);
    ctx.restore();
  }

  function drawCrown(ctx, x, y, scale = 1) {
    drawMatrix(ctx, CROWN_MATRIX, CROWN_PALETTE, x - (13 * scale) / 2, y - 9 * scale, scale, false);
  }

  function drawFeverIcon(ctx, playerIdx, x, y) {
    if (playerIdx === 0) {
      drawMatrix(
        ctx,
        MILK_TEA_MATRIX,
        {
          O: '#1a1224',
          Y: '#ff5c6c',
          W: '#ffffff',
          C: '#d9a46c',
          0: '#b37b42',
          B: '#2d1a12',
        },
        x - 5,
        y - 6,
        1
      );
    } else {
      drawMatrix(
        ctx,
        SPICY_BOWL_MATRIX,
        {
          O: '#1a1224',
          R: '#e63946',
          Y: '#ffd447',
        },
        x - 5,
        y - 5,
        1
      );
    }
  }

  // Draw NTNU Red-Brick Campus View + Twin Restroom Stalls
  function drawArena(ctx, time, players) {
    // 1. Sky seen through high restroom transom window (y: 36..68)
    px(ctx, 0, 36, W, 34, '#79c2f2');
    px(ctx, 0, 52, W, 18, '#a6dafc');

    // Drifting pixel clouds
    const cloudOffset = Math.floor(time * 6) % (W + 60);
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 150 + cloudOffset) % (W + 60)) - 30;
      const cy = 40 + (i % 2) * 5;
      px(ctx, cx, cy, 22, 5, '#ffffff');
      px(ctx, cx + 4, cy - 3, 14, 4, '#ffffff');
    }

    // NTNU iconic red-brick Gothic arch roofline silhouette in window
    for (let bx = 8; bx < W; bx += 44) {
      px(ctx, bx, 48, 36, 22, '#9e333c');
      px(ctx, bx + 2, 46, 32, 3, '#c94c57');
      // Brick gable / pointed arches
      px(ctx, bx + 12, 42, 12, 6, '#9e333c');
      px(ctx, bx + 15, 39, 6, 4, '#b83f49');
      // Gothic windows
      px(ctx, bx + 6, 54, 6, 10, '#361b2e');
      px(ctx, bx + 24, 54, 6, 10, '#361b2e');
      px(ctx, bx + 15, 52, 6, 12, '#ffd447');
    }

    // Window frame & mullions
    px(ctx, 0, 36, W, 3, '#3b2d4a');
    px(ctx, 0, 67, W, 4, '#3b2d4a');
    for (let wx = 0; wx <= W; wx += 48) {
      px(ctx, wx, 36, 3, 34, '#4c3a5e');
    }

    // 2. Tiled Restroom Wall (y: 71..174)
    px(ctx, 0, 71, W, 104, '#e5f0eb');
    // Subtle pixel tile grid
    for (let ty = 71; ty < 175; ty += 12) {
      px(ctx, 0, ty, W, 1, '#c6dbd2');
    }
    for (let tx = 0; tx < W; tx += 16) {
      px(ctx, tx, 71, 1, 104, '#cde0d8');
    }

    // Colored dado stripe for 1P (left) and 2P (right)
    px(ctx, 0, 126, 190, 5, '#f2b8be');
    px(ctx, 194, 126, 190, 5, '#b8ddf7');
    px(ctx, 0, 131, 190, 44, '#f7ecec');
    px(ctx, 194, 131, 190, 44, '#ebf4fa');

    // Tile grout over lower wall
    for (let ty = 131; ty < 175; ty += 12) {
      px(ctx, 0, ty, W, 1, 'rgba(0,0,0,0.06)');
    }

    // Festive NTNU Contest Bunting Flags hanging below window
    const flagColors = ['#e63946', '#ffd447', '#43b5ff', '#52b788'];
    px(ctx, 0, 72, W, 1, '#2c1e38');
    for (let fx = 6; fx < W - 6; fx += 14) {
      const col = flagColors[Math.floor(fx / 14) % flagColors.length];
      px(ctx, fx, 73, 10, 3, col);
      px(ctx, fx + 2, 76, 6, 3, col);
      px(ctx, fx + 4, 79, 2, 2, col);
    }

    // Stall door plates
    drawStallSign(ctx, 20, 84, '1號間', '#a92836');
    drawStallSign(ctx, W - 58, 84, '2號間', '#1a659e');

    // Center stall partition wall
    px(ctx, 189, 71, 6, 126, '#5c496e');
    px(ctx, 190, 71, 2, 126, '#7a638f');
    px(ctx, 194, 71, 1, 126, '#362845');
    // Center Plaque: 東亞系廁所
    px(ctx, 166, 79, 52, 14, '#241830');
    px(ctx, 167, 80, 50, 12, '#7d1c27');
    px(ctx, 168, 81, 48, 10, '#241830');
    ctx.fillStyle = '#ffd447';
    ctx.font = 'bold 8px "DotGothic16", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('東亞系廁所', 192, 89);

    // 3. Checkered Pixel Tile Floor (y: 175..216)
    const tileS = 14;
    for (let fy = 175; fy < H; fy += tileS) {
      for (let fx = 0; fx < W; fx += tileS) {
        const even = ((Math.floor(fx / tileS) + Math.floor((fy - 175) / tileS)) % 2) === 0;
        px(ctx, fx, fy, tileS, tileS, even ? '#cfc4d9' : '#b2a3c2');
      }
    }
    // Baseboard shadow
    px(ctx, 0, 173, W, 3, '#4c3a5e');

    // Floor mats under each toilet
    px(ctx, 22, 184, 152, 22, '#942834');
    px(ctx, 25, 186, 146, 18, '#c73e4c');
    px(ctx, 210, 184, 152, 22, '#1d5685');
    px(ctx, 213, 186, 146, 18, '#3282c2');

    // Wall toilet paper dispensers (spin with player activity)
    drawToiletPaperRoll(ctx, 24, 122, players[0].tpSpin, false);
    drawToiletPaperRoll(ctx, W - 24, 122, players[1].tpSpin, true);
  }

  function drawStallSign(ctx, x, y, text, accent) {
    px(ctx, x, y, 38, 13, '#1a1224');
    px(ctx, x + 1, y + 1, 36, 11, accent);
    ctx.fillStyle = '#fff6df';
    ctx.font = 'bold 8px "DotGothic16", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + 19, y + 9);
  }

  function drawToiletPaperRoll(ctx, x, y, spin, flip) {
    const dir = flip ? -1 : 1;
    // Bracket
    px(ctx, x - 3, y - 4, 6, 8, '#6c757d');
    // Roll
    px(ctx, x - 5, y - 3, 10, 10, '#ffffff');
    px(ctx, x - 5, y + 4, 10, 3, '#d8dee9');
    px(ctx, x - 6, y - 3, 1, 10, '#3a3247');
    px(ctx, x + 5, y - 3, 1, 10, '#3a3247');
    px(ctx, x - 5, y - 4, 10, 1, '#3a3247');
    px(ctx, x - 5, y + 7, 10, 1, '#3a3247');

    // Fluttering paper tail
    const sway = Math.sin(spin * 0.8) * 3;
    const len = 10 + (Math.abs(Math.sin(spin * 0.35)) * 8);
    px(ctx, x + dir * 2 + sway * 0.3, y + 7, 5, len, '#ffffff');
    px(ctx, x + dir * 2 + sway * 0.3, y + 7 + len - 2, 5, 2, '#d8dee9');
    // Perforation dots
    px(ctx, x + dir * 2 + sway * 0.3, y + 12, 5, 1, '#cbd5e1');
  }

  // Draw Pixel Toilet Pedestal + Collecting Vat
  function drawToilet(ctx, x, y, facingRight, isGolden, shakeX = 0) {
    const sx = Math.round(x + shakeX);
    const sy = Math.round(y);
    const dir = facingRight ? 1 : -1;

    const main = isGolden ? '#ffd447' : '#ffffff';
    const shade = isGolden ? '#d99316' : '#cfdbe8';
    const dark = isGolden ? '#8c5500' : '#8fa2b8';
    const outline = '#1c1528';

    // Shadow on floor
    px(ctx, sx - 18, sy + 24, 36, 5, 'rgba(0,0,0,0.28)');

    // Toilet tank (behind the player)
    const tankX = facingRight ? sx - 20 : sx + 8;
    px(ctx, tankX - 1, sy - 19, 14, 28, outline);
    px(ctx, tankX, sy - 18, 12, 26, main);
    px(ctx, tankX, sy - 18, 12, 4, shade);
    px(ctx, tankX + (facingRight ? 0 : 9), sy - 14, 3, 22, shade);
    // Flush handle
    px(ctx, tankX + (facingRight ? 11 : -4), sy - 13, 5, 2, '#adb5bd');

    // Pedestal base
    px(ctx, sx - 12, sy + 11, 24, 15, outline);
    px(ctx, sx - 11, sy + 11, 22, 14, shade);
    px(ctx, sx - 8, sy + 12, 16, 12, main);
    px(ctx, sx - 14, sy + 22, 28, 4, outline);
    px(ctx, sx - 13, sy + 23, 26, 2, dark);

    // Bowl & Seat
    px(ctx, sx - 14, sy + 2, 28, 12, outline);
    px(ctx, sx - 13, sy + 3, 26, 10, main);
    px(ctx, sx - 13, sy + 9, 26, 4, shade);
    // Toilet seat rim
    px(ctx, sx - 15, sy - 1, 30, 5, outline);
    px(ctx, sx - 14, sy, 28, 3, isGolden ? '#fff3a8' : '#f1f5f9');

    // Chute pipe leading to the official NTNU Poop Mound Basin!
    const pipeStart = facingRight ? sx + 12 : sx - 32;
    px(ctx, pipeStart, sy + 12, 20, 7, outline);
    px(ctx, pipeStart + 1, sy + 13, 18, 5, isGolden ? '#f4a261' : '#8d99ae');
    px(ctx, pipeStart + 1, sy + 13, 18, 2, isGolden ? '#ffe599' : '#edf2f4');
    // Arrow indicator on pipe
    px(ctx, pipeStart + 9 + dir * 2, sy + 15, 2, 1, '#1c1528');
  }

  // Draw Contestant Basin (where the Poop Mountain stacks up!)
  function drawPoopBasin(ctx, cx, y, accentColor, isLeading) {
    // Ground shadow
    px(ctx, cx - 34, y + 14, 68, 5, 'rgba(0,0,0,0.28)');
    // Metal basin tray
    px(ctx, cx - 33, y + 2, 66, 14, '#1a1224');
    px(ctx, cx - 32, y + 3, 64, 12, '#64748b');
    px(ctx, cx - 30, y + 5, 60, 8, '#334155');
    // Rim highlight
    px(ctx, cx - 35, y, 70, 4, '#1a1224');
    px(ctx, cx - 34, y + 1, 68, 2, isLeading ? '#ffd447' : accentColor);
  }

  // Draw Chunky 16-bit Pixel Contestant sitting on the toilet
  function drawContestant(ctx, p, time) {
    const facingRight = p.id === 0;
    const dir = facingRight ? 1 : -1;

    // Wobble when straining or in fever
    let jitterX = 0;
    let jitterY = 0;
    if (p.feverTimer > 0) {
      jitterX = Math.sin(time * 55) * 2.2;
      jitterY = Math.cos(time * 48) * 1.4;
    } else if (p.strainTimer > 0) {
      const mag = Math.min(2.0, 0.7 + p.strainLevel * 1.3);
      jitterX = Math.sin(time * 42) * mag;
      jitterY = p.pushBounce * 2;
    }

    const bx = Math.round(p.seatX + jitterX);
    const by = Math.round(p.seatY + jitterY);

    // Fever Golden Aura behind character
    if (p.feverTimer > 0) {
      const auraR = 24 + Math.sin(time * 24) * 3;
      ctx.save();
      ctx.fillStyle = Math.floor(time * 16) % 2 === 0 ? 'rgba(255, 212, 71, 0.35)' : 'rgba(255, 110, 64, 0.32)';
      px(ctx, bx - auraR / 2 - 4, by - 44, auraR + 8, 48, ctx.fillStyle);
      ctx.restore();
    }

    const shirtMain = p.id === 0 ? '#e63946' : '#2596f3';
    const shirtDark = p.id === 0 ? '#9e1c28' : '#135c9c';
    const hairColor = p.id === 0 ? '#241a2b' : '#3d251e';
    const skinBase = p.feverTimer > 0 ? '#ffb5a7' : p.strainTimer > 0 ? '#ff9999' : '#ffdbac';
    const skinShade = p.strainTimer > 0 ? '#e86f7c' : '#e0ac7e';
    const outline = '#1a1224';

    // Legs & sneakers resting in front of toilet
    const footX = facingRight ? bx + 8 : bx - 17;
    // Lower leg
    px(ctx, footX + 1, by + 10, 7, 11, outline);
    px(ctx, footX + 2, by + 11, 5, 9, skinBase);
    // Dropped shorts around ankles (classic toilet cartoon gag!)
    px(ctx, footX - 1, by + 15, 11, 6, outline);
    px(ctx, footX, by + 16, 9, 4, p.id === 0 ? '#3b4252' : '#2e3440');
    // Sneaker
    px(ctx, footX - 1 + (facingRight ? 1 : -2), by + 20, 12, 6, outline);
    px(ctx, footX + (facingRight ? 1 : -2), by + 21, 10, 4, '#ffffff');
    px(ctx, footX + (facingRight ? 4 : -1), by + 21, 5, 2, shirtMain);

    // Thigh sitting on seat
    const thighX = facingRight ? bx - 4 : bx - 12;
    px(ctx, thighX, by + 2, 16, 9, outline);
    px(ctx, thighX + 1, by + 3, 14, 7, skinBase);

    // Torso (NTNU Hoodie) - leans forward slightly when straining
    const lean = p.strainTimer > 0 || p.feverTimer > 0 ? dir * 2 : 0;
    const tx = bx - 9 + lean;
    const ty = by - 16;
    px(ctx, tx - 1, ty - 1, 20, 20, outline);
    px(ctx, tx, ty, 18, 18, shirtMain);
    px(ctx, tx + (facingRight ? 0 : 12), ty, 6, 18, shirtDark);
    // NTNU white stripe on hoodie
    px(ctx, tx + 2, ty + 7, 14, 3, '#fff6df');
    // Arms gripping knees / fist pumping
    const armY = ty + 6 + (p.pushBounce > 0 ? 1 : 0);
    const armX = facingRight ? tx + 11 : tx - 5;
    px(ctx, armX, armY, 12, 7, outline);
    px(ctx, armX + 1, armY + 1, 10, 5, shirtMain);
    // Clenched fist
    const fistX = facingRight ? armX + 9 : armX - 2;
    px(ctx, fistX, armY + 1, 5, 5, outline);
    px(ctx, fistX + 1, armY + 2, 3, 3, skinBase);

    // Head
    const hx = bx - 10 + lean;
    const hy = by - 36 + (p.pushBounce > 0 ? 1 : 0);
    px(ctx, hx - 1, hy - 1, 22, 20, outline);
    px(ctx, hx, hy, 20, 18, skinBase);
    px(ctx, hx + (facingRight ? 0 : 16), hy + 2, 4, 15, skinShade);

    // Hair
    px(ctx, hx - 1, hy - 3, 22, 7, outline);
    px(ctx, hx, hy - 2, 20, 6, hairColor);
    if (p.id === 0) {
      // Spiky hair
      px(ctx, hx + 2, hy - 5, 4, 4, hairColor);
      px(ctx, hx + 9, hy - 6, 5, 5, hairColor);
      px(ctx, hx + 15, hy - 4, 4, 3, hairColor);
    } else {
      // Neat student bangs + sideburns
      px(ctx, hx + (facingRight ? 0 : 17), hy + 3, 3, 8, hairColor);
    }

    // Contest headband (白底紅字/藍字頭帶)
    px(ctx, hx - 1, hy + 2, 22, 4, outline);
    px(ctx, hx, hy + 3, 20, 2, '#fff6df');
    px(ctx, hx + (facingRight ? 12 : 4), hy + 3, 4, 2, shirtMain);
    // Headband tails fluttering behind
    const tailX = facingRight ? hx - 6 : hx + 21;
    const tailWave = Math.round(Math.sin(time * 16 + p.id) * 1.5);
    px(ctx, tailX, hy + 3 + tailWave, 5, 2, '#fff6df');

    // Facial Expression!
    const faceX = facingRight ? hx + 8 : hx + 3;
    if (p.mood === 'winner') {
      // Happy gleaming eyes ^ ^ + wide grin
      px(ctx, faceX, hy + 8, 3, 1, outline);
      px(ctx, faceX + 6, hy + 8, 3, 1, outline);
      px(ctx, faceX + 1, hy + 7, 1, 1, outline);
      px(ctx, faceX + 7, hy + 7, 1, 1, outline);
      px(ctx, faceX + 1, hy + 12, 7, 3, '#c9184a');
      px(ctx, faceX + 2, hy + 12, 5, 1, '#ffffff');
    } else if (p.mood === 'loser') {
      // Dizzy X X eyes
      px(ctx, faceX, hy + 8, 3, 3, outline);
      px(ctx, faceX + 1, hy + 9, 1, 1, skinBase);
      px(ctx, faceX + 6, hy + 8, 3, 3, outline);
      px(ctx, faceX + 7, hy + 9, 1, 1, skinBase);
      // Wavy defeated mouth
      px(ctx, faceX + 2, hy + 13, 5, 2, outline);
    } else if (p.feverTimer > 0) {
      // Glowing FEVER eyes + roaring mouth!
      px(ctx, faceX, hy + 8, 3, 3, '#ffffff');
      px(ctx, faceX + 6, hy + 8, 3, 3, '#ffffff');
      px(ctx, faceX + 1, hy + 12, 7, 4, '#590d22');
      px(ctx, faceX + 2, hy + 12, 5, 1, '#ffffff');
    } else if (p.strainTimer > 0) {
      // Straining > < squeezed eyes + gritting teeth!
      px(ctx, faceX, hy + 8, 2, 1, outline);
      px(ctx, faceX + 1, hy + 9, 2, 1, outline);
      px(ctx, faceX, hy + 10, 2, 1, outline);

      px(ctx, faceX + 7, hy + 8, 2, 1, outline);
      px(ctx, faceX + 6, hy + 9, 2, 1, outline);
      px(ctx, faceX + 7, hy + 10, 2, 1, outline);

      // Gritting teeth rectangle
      px(ctx, faceX + 1, hy + 12, 7, 4, outline);
      px(ctx, faceX + 2, hy + 13, 5, 2, '#ffffff');
      px(ctx, faceX + 4, hy + 13, 1, 2, outline);

      // Blushing cheeks
      px(ctx, faceX - 2, hy + 11, 2, 2, '#ff4d6d');
      px(ctx, faceX + 9, hy + 11, 2, 2, '#ff4d6d');

      // Popping anger/strain vein on forehead
      if (Math.floor(time * 12) % 2 === 0) {
        drawMatrix(
          ctx,
          VEIN_MATRIX,
          { R: '#d90429' },
          facingRight ? hx + 1 : hx + 13,
          hy - 4,
          1
        );
      }
    } else {
      // Normal determined eyes (with occasional blink)
      const blink = Math.floor(time * 2 + p.id) % 7 === 0 && (time * 2) % 1 < 0.15;
      if (blink) {
        px(ctx, faceX, hy + 9, 3, 1, outline);
        px(ctx, faceX + 6, hy + 9, 3, 1, outline);
      } else {
        px(ctx, faceX, hy + 8, 3, 3, outline);
        px(ctx, faceX + (facingRight ? 2 : 0), hy + 8, 1, 1, '#ffffff');
        px(ctx, faceX + 6, hy + 8, 3, 3, outline);
        px(ctx, faceX + 6 + (facingRight ? 2 : 0), hy + 8, 1, 1, '#ffffff');
      }
      // Glasses for 2P
      if (p.id === 1) {
        px(ctx, faceX - 1, hy + 7, 5, 1, '#1a1224');
        px(ctx, faceX + 5, hy + 7, 5, 1, '#1a1224');
        px(ctx, faceX + 4, hy + 8, 1, 1, '#1a1224');
      }
      // Mouth
      px(ctx, faceX + 2, hy + 13, 5, 1, outline);
    }

    // Winner Golden Crown!
    if (p.mood === 'winner') {
      const bob = Math.round(Math.sin(time * 6) * 1.5);
      drawCrown(ctx, bx + lean, hy - 5 + bob, 1);
    }
  }

  // Draw Wavy Pixel Stink Lines above a Poop Mountain
  function drawStinkWaves(ctx, cx, topY, intensity, time, isFever) {
    if (intensity <= 0) return;
    const count = Math.min(4, 1 + Math.floor(intensity / 8));
    for (let i = 0; i < count; i++) {
      const baseX = cx + (i - (count - 1) / 2) * 14;
      const phase = (time * 3 + i * 1.7) % 3;
      const y = topY - 4 - phase * 10;
      const alpha = Math.max(0, 1 - phase / 3);
      ctx.fillStyle = isFever
        ? `rgba(255, 212, 71, ${alpha.toFixed(2)})`
        : `rgba(142, 202, 86, ${alpha.toFixed(2)})`;
      for (let seg = 0; seg < 6; seg++) {
        const sx = baseX + Math.round(Math.sin(time * 8 + seg * 0.9 + i) * 2);
        ctx.fillRect(Math.round(sx), Math.round(y - seg * 2), 2, 2);
      }
    }
  }

  // Draw Buzzing Pixel Flies around tall poop piles
  function drawFlies(ctx, cx, topY, count, time) {
    const n = Math.min(5, Math.floor(count / 7));
    for (let i = 0; i < n; i++) {
      const angle = time * (4 + i * 0.7) + i * 2.1;
      const fx = Math.round(cx + Math.cos(angle) * (16 + (i % 3) * 7));
      const fy = Math.round(topY - 6 + Math.sin(angle * 1.5) * 9);
      px(ctx, fx, fy, 2, 2, '#1a1224');
      const wingUp = Math.floor(time * 24 + i) % 2 === 0;
      px(ctx, fx - 1, fy - (wingUp ? 1 : 0), 1, 1, '#e2e8f0');
      px(ctx, fx + 2, fy - (wingUp ? 1 : 0), 1, 1, '#e2e8f0');
    }
  }

  // Top Arcade Pixel HUD (y: 0..36)
  function drawHUD(ctx, state, players) {
    px(ctx, 0, 0, W, 36, '#1a1224');
    px(ctx, 0, 34, W, 2, '#ffd447');

    // Left 1P HUD
    drawPlayerHUD(ctx, players[0], 6, 3, true);
    // Right 2P HUD
    drawPlayerHUD(ctx, players[1], W - 148, 3, false);

    // Center Clock / Target Box
    px(ctx, 154, 2, 76, 31, '#312347');
    px(ctx, 156, 4, 72, 27, '#140d1f');

    ctx.textAlign = 'center';
    if (state.rule === 'time20') {
      const secs = Math.max(0, state.timeLeft);
      const urgent = secs <= 5 && state.phase === 'playing';
      ctx.fillStyle = urgent && Math.floor(state.time * 8) % 2 === 0 ? '#ff4d6d' : '#ffd447';
      ctx.font = 'bold 14px "Press Start 2P", monospace';
      ctx.fillText(secs.toFixed(1), 192, 20);
      ctx.fillStyle = '#c8b8df';
      ctx.font = '7px "DotGothic16", monospace';
      ctx.fillText('剩餘秒數', 192, 29);
    } else {
      ctx.fillStyle = '#ffd447';
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.fillText(`GOAL ${state.targetPoops}`, 192, 18);
      ctx.fillStyle = '#c8b8df';
      ctx.font = '7px "DotGothic16", monospace';
      ctx.fillText('先達標奪冠', 192, 29);
    }
  }

  function drawPlayerHUD(ctx, p, x, y, isLeft) {
    const color = isLeft ? '#ff5c6c' : '#43b5ff';
    const barW = 142;

    // Name + Count
    ctx.font = 'bold 9px "DotGothic16", monospace';
    ctx.fillStyle = color;
    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.fillText(p.name, isLeft ? x : x + barW, y + 9);

    ctx.font = 'bold 11px "Press Start 2P", monospace';
    const scoreStr = `${p.score}`;
    const scoreW = ctx.measureText(scoreStr).width;
    if (isLeft) {
      ctx.fillStyle = '#ffd447';
      ctx.textAlign = 'right';
      ctx.fillText(scoreStr, x + barW - 12, y + 10);
      ctx.font = '8px "DotGothic16", monospace';
      ctx.fillStyle = '#fff6df';
      ctx.fillText('坨', x + barW, y + 10);
    } else {
      ctx.fillStyle = '#ffd447';
      ctx.textAlign = 'left';
      ctx.fillText(scoreStr, x, y + 10);
      ctx.font = '8px "DotGothic16", monospace';
      ctx.fillStyle = '#fff6df';
      ctx.fillText('坨', x + scoreW + 2, y + 10);
    }

    // Strain / Push progress bar (builds to 100% -> drops a poop!)
    px(ctx, x, y + 13, barW, 6, '#0d0914');
    px(ctx, x + 1, y + 14, barW - 2, 4, '#2d2140');
    const pushFill = Math.round(((barW - 2) * Math.min(100, p.pushGauge)) / 100);
    if (pushFill > 0) {
      px(
        ctx,
        isLeft ? x + 1 : x + barW - 1 - pushFill,
        y + 14,
        pushFill,
        4,
        p.feverTimer > 0 ? '#ffd447' : '#a8653b'
      );
    }

    // Fever Gauge bar (「腸胃爆發條」)
    px(ctx, x, y + 21, barW, 8, '#0d0914');
    px(ctx, x + 1, y + 22, barW - 2, 6, '#261a38');
    const feverPct = p.feverTimer > 0 ? p.feverTimer / p.feverDuration : p.feverGauge / 100;
    const feverFill = Math.round((barW - 2) * Math.max(0, Math.min(1, feverPct)));
    const feverCol =
      p.feverTimer > 0
        ? '#ff9f1c'
        : p.feverGauge >= 100
        ? '#ffd447'
        : isLeft
        ? '#ff5c6c'
        : '#43b5ff';
    if (feverFill > 0) {
      px(ctx, isLeft ? x + 1 : x + barW - 1 - feverFill, y + 22, feverFill, 6, feverCol);
    }

    // Fever label inside bar
    ctx.font = '7px "DotGothic16", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = p.feverGauge >= 100 || p.feverTimer > 0 ? '#1a1224' : '#fff6df';
    const feverText =
      p.feverTimer > 0
        ? '★ 噴射狂拉中 ★'
        : p.feverGauge >= 100
        ? isLeft
          ? '按 [W] 喝大冰奶！'
          : '按 [↑] 吃麻辣燙！'
        : isLeft
        ? '大冰奶能量'
        : '麻辣燙能量';
    ctx.fillText(feverText, x + barW / 2, y + 27);
  }

  global.PixelSprites = {
    W,
    H,
    px,
    drawPoop,
    drawCrown,
    drawFeverIcon,
    drawArena,
    drawToilet,
    drawPoopBasin,
    drawContestant,
    drawStinkWaves,
    drawFlies,
    drawHUD,
  };
})(window);
