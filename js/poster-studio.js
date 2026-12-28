/* ============================================================
   YYK UNIFORM POSTER STUDIO (HTML5 Canvas Engine)
   - 4 Locked YYK Templates: Sacred Charcoal, Temple Cream, Brick Heritage, Lotus Sage
   - Full Kannada Font Support: Noto Serif Kannada & Noto Sans Kannada
   - Devanagari Support for ॐ & Sanskrit shlokas
   - High-res PNG download + compressed JPEG export for Cloudflare KV & Email Newsletters
   ============================================================ */

(function () {
  const imageCache = new Map();

  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (imageCache.has(src)) return imageCache.get(src);
    const p = new Promise((resolve) => {
      const img = new Image();
      if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, p);
    return p;
  }

  function hasKannada(text) {
    return /[\u0C80-\u0CFF]/.test(String(text || ''));
  }

  function fontHead(mood, size, weight = 500, forceItalic = false, sampleText = '') {
    const kn = hasKannada(sampleText);
    if (mood === 'kn-serif' || (kn && mood === 'serif')) {
      return `${weight} ${size}px "Noto Serif Kannada", "Cormorant Garamond", "Nirmala UI", Georgia, serif`;
    }
    if (mood === 'kn-clean' || (kn && mood === 'clean')) {
      return `${weight} ${size}px "Noto Sans Kannada", "Nunito Sans", "Nirmala UI", sans-serif`;
    }
    const it = forceItalic || mood === 'festive' ? 'italic ' : '';
    if (mood === 'clean') {
      return `${it}${weight} ${size}px "Nunito Sans", "Noto Sans Kannada", "Segoe UI", system-ui, sans-serif`;
    }
    return `${it}${weight} ${size}px "Cormorant Garamond", "Noto Serif Kannada", "Noto Serif Devanagari", Georgia, serif`;
  }

  function fontBody(size, weight = 600) {
    return `${weight} ${size}px "Nunito Sans", "Noto Sans Kannada", "Noto Serif Devanagari", "Segoe UI", sans-serif`;
  }

  async function ensureFontsLoaded(opts) {
    if (!document.fonts || !document.fonts.load) return;
    const allText = [opts.title, opts.desc, opts.quote, opts.badge, opts.bullets, opts.dateLine, opts.timeLine, opts.modeLine].join(' ');
    const tasks = [
      document.fonts.load('500 48px "Cormorant Garamond"'),
      document.fonts.load('italic 500 48px "Cormorant Garamond"'),
      document.fonts.load('600 24px "Nunito Sans"')
    ];
    if (hasKannada(allText) || String(opts.fontMood || '').startsWith('kn-')) {
      tasks.push(document.fonts.load('600 48px "Noto Serif Kannada"', allText));
      tasks.push(document.fonts.load('600 32px "Noto Sans Kannada"', allText));
    }
    try { await Promise.allSettled(tasks); } catch {}
    try { await document.fonts.ready; } catch {}
  }

  function drawCoverImage(ctx, img, x, y, w, h, alpha = 1) {
    if (!img) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let dw = w, dh = h, dx = x, dy = y;
    if (imgRatio > boxRatio) {
      dh = h;
      dw = h * imgRatio;
      dx = x - (dw - w) / 2;
    } else {
      dw = w;
      dh = w / imgRatio;
      dy = y - (dh - h) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = line + ' ' + words[i];
      if (ctx.measureText(test).width > maxW) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    lines.push(line);
    return lines;
  }

  function drawStyledTitle(ctx, title, highlight, anchorX, startY, maxW, lineH, mood, size, mainColor, accentColor, align) {
    const words = String(title || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return startY;
    const hl = String(highlight || '').trim().toLowerCase();
    const sample = String(title || '');

    ctx.font = fontHead(mood, size, 600, false, sample);
    const lines = [];
    let current = [];
    let curW = 0;
    const sp = ctx.measureText(' ').width;
    words.forEach(w => {
      const isHl = hl && w.toLowerCase().replace(/[.,!?:;"'()]/g, '') === hl.replace(/[.,!?:;"'()]/g, '');
      ctx.font = fontHead(mood, size, isHl ? 700 : 500, isHl && !hasKannada(w), w);
      const ww = ctx.measureText(w).width;
      if (current.length && curW + sp + ww > maxW) {
        lines.push({ parts: current, width: curW });
        current = [{ text: w, isHl, w: ww }];
        curW = ww;
      } else {
        current.push({ text: w, isHl, w: ww });
        curW += (current.length > 1 ? sp : 0) + ww;
      }
    });
    if (current.length) lines.push({ parts: current, width: curW });

    let y = startY;
    lines.forEach(ln => {
      let x = align === 'left' ? anchorX : anchorX - ln.width / 2;
      ln.parts.forEach((p, idx) => {
        ctx.font = fontHead(mood, size, p.isHl ? 700 : 500, p.isHl && !hasKannada(p.text), p.text);
        ctx.fillStyle = p.isHl ? accentColor : mainColor;
        ctx.textAlign = 'left';
        ctx.fillText(p.text, x, y);
        x += p.w + (idx < ln.parts.length - 1 ? sp : 0);
      });
      y += lineH;
    });
    return y;
  }

  function drawBadge(ctx, text, cx, y, bg, border, fg, align = 'center') {
    if (!text) return y;
    ctx.save();
    ctx.font = fontBody(24, 700);
    const display = hasKannada(text) ? text : text.toUpperCase();
    const tw = ctx.measureText(display).width + 58;
    const th = 50;
    const x = align === 'left' ? cx : cx - tw / 2;
    roundRect(ctx, x, y, tw, th, 25);
    if (bg) { ctx.fillStyle = bg; ctx.fill(); }
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(display, x + tw / 2, y + th / 2 + 1);
    ctx.restore();
    return y + th;
  }

  function drawLogoCircle(ctx, img, cx, cy, radius, borderCol) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderCol;
    ctx.stroke();
    if (img) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 8, 0, Math.PI * 2);
      ctx.clip();
      const d = (radius - 10) * 2;
      ctx.drawImage(img, cx - d / 2, cy - d / 2, d, d);
    }
    ctx.restore();
  }

  function hexToRgba(hex, a) {
    const h = String(hex || '#B85D36').replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) || 184;
    const g = parseInt(h.slice(2, 4), 16) || 93;
    const b = parseInt(h.slice(4, 6), 16) || 54;
    return `rgba(${r},${g},${b},${a})`;
  }

  const DEFAULT_OPTS = {
    template: 'dark',
    format: 'portrait',
    accent: '#CFA245',
    fontMood: 'serif',
    align: 'center',
    titleScale: 100,
    badge: 'Special Class',
    priceBadge: '',
    title: '108 Surya Namaskar',
    highlight: 'Surya',
    desc: 'A guided morning sadhana celebrating vitality, breath awareness, and quiet inner warmth.',
    quote: '',
    bullets: '',
    dateLine: '',
    timeLine: '',
    modeLine: 'At Kendra & Online',
    showDateSeal: false,
    sealDay: '14',
    sealMonth: 'JAN',
    bgPhoto: 'images/yoga-center-4.jpg',
    overlay: 68,
    showOm: true,
    showFrame: true,
    showLogo: true,
    showBrand: true,
    showInstructor: true,
    showAddress: true,
    showPhone: true,
    showWebsite: true,
    cornerImage: ''
  };

  async function draw(canvas, rawOpts, config = {}) {
    const opts = Object.assign({}, DEFAULT_OPTS, rawOpts || {});
    const scale = config.scale || 1;
    const W = 1080;
    const H = opts.format === 'square' ? 1080 : 1350;
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, W, H);

    await ensureFontsLoaded(opts);

    const [logoImg, bgImg, cornerImg] = await Promise.all([
      loadImg('YYK_logo.png'),
      opts.bgPhoto && opts.bgPhoto !== 'none' ? loadImg(opts.bgPhoto) : Promise.resolve(null),
      opts.cornerImage ? loadImg(opts.cornerImage) : Promise.resolve(null)
    ]);

    const isSquare = opts.format === 'square';
    const isLight = opts.template === 'cream';
    const isBrick = opts.template === 'brick';
    const isSage = opts.template === 'sage';
    const accent = opts.accent || '#CFA245';
    const align = opts.align === 'left' ? 'left' : 'center';
    const knTitle = hasKannada(opts.title);
    const titleSize = Math.round((isSquare ? 78 : (knTitle ? 78 : 94)) * ((opts.titleScale || 100) / 100));

    // ---- 1. BACKGROUND ----
    if (isLight) {
      ctx.fillStyle = '#FBF6EE';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, W, 24);
      ctx.fillRect(0, H - 24, W, 24);
      roundRect(ctx, 46, 52, W - 92, H - 104, 18);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();
      if (opts.showFrame) {
        ctx.strokeStyle = hexToRgba(accent, 0.55);
        ctx.lineWidth = 3;
        ctx.stroke();
        roundRect(ctx, 62, 68, W - 124, H - 136, 12);
        ctx.strokeStyle = hexToRgba(accent, 0.18);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (isBrick) {
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, W, H);
      const headerH = isSquare ? 370 : 470;
      const g = ctx.createLinearGradient(0, 0, W, headerH);
      g.addColorStop(0, '#5E2714');
      g.addColorStop(1, '#2B160E');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, headerH);
      if (bgImg) drawCoverImage(ctx, bgImg, 0, 0, W, headerH, 0.72);
      const ov = ctx.createLinearGradient(0, 0, 0, headerH);
      ov.addColorStop(0, `rgba(23,18,14,${Math.max(0.2, (opts.overlay || 58) / 180)})`);
      ov.addColorStop(1, `rgba(23,18,14,${Math.min(0.92, (opts.overlay || 58) / 80)})`);
      ctx.fillStyle = ov;
      ctx.fillRect(0, 0, W, headerH);
      ctx.fillStyle = accent;
      ctx.fillRect(0, headerH - 6, W, 6);
    } else {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      if (isSage) {
        grad.addColorStop(0, '#2A3825');
        grad.addColorStop(1, '#182116');
      } else {
        grad.addColorStop(0, '#241B15');
        grad.addColorStop(1, '#15100C');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      if (bgImg) drawCoverImage(ctx, bgImg, 0, 0, W, H, 1);
      ctx.fillStyle = isSage
        ? `rgba(22, 31, 20, ${(opts.overlay || 68) / 100})`
        : `rgba(20, 15, 11, ${(opts.overlay || 68) / 100})`;
      ctx.fillRect(0, 0, W, H);

      if (opts.showFrame) {
        ctx.strokeStyle = hexToRgba(accent, 0.6);
        ctx.lineWidth = 3;
        ctx.strokeRect(38, 38, W - 76, H - 76);
        ctx.strokeStyle = hexToRgba(accent, 0.24);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(52, 52, W - 104, H - 104);
      }
    }

    // ---- 2. OPTIONAL OM WATERMARK ----
    if (opts.showOm && !isBrick) {
      ctx.save();
      ctx.font = '400 460px "Cormorant Garamond", "Noto Serif Devanagari", "Nirmala UI", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isLight ? hexToRgba(accent, 0.065) : hexToRgba(accent, 0.055);
      ctx.fillText('ॐ', W / 2, H * 0.52);
      ctx.restore();
    }

    const fgMain = (isLight || isBrick) ? '#231B15' : '#FBF6EE';
    const fgSoft = (isLight || isBrick) ? '#4A392E' : '#F2E5D3';
    const padX = isBrick ? 88 : 108;
    const textStartX = align === 'left' ? padX : W / 2;
    const maxW = W - padX * 2;

    // ---- 3. BRICK HERITAGE LAYOUT ----
    if (isBrick) {
      const headerH = isSquare ? 370 : 470;
      if (opts.showLogo) drawLogoCircle(ctx, logoImg, 138, 118, 54, accent);
      if (opts.showBrand) {
        ctx.font = fontBody(22, 700);
        ctx.fillStyle = accent;
        ctx.textAlign = 'left';
        ctx.fillText('YAJNAVALKYA YOGA KENDRA', opts.showLogo ? 214 : 88, 126);
      }
      if (opts.badge) {
        ctx.save();
        ctx.font = fontBody(20, 700);
        const bu = hasKannada(opts.badge) ? opts.badge : opts.badge.toUpperCase();
        const bw = ctx.measureText(bu).width + 44;
        roundRect(ctx, W - 88 - bw, 94, bw, 46, 23);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.fillStyle = '#231B15';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bu, W - 88 - bw / 2, 118);
        ctx.restore();
      }
      const hStart = opts.priceBadge ? headerH - 185 : headerH - 150;
      drawStyledTitle(ctx, opts.title, opts.highlight, 88, hStart, W - 176, titleSize * 1.05, opts.fontMood, titleSize * 0.88, '#FFFDF9', accent, 'left');

      if (opts.priceBadge) {
        ctx.save();
        ctx.font = fontBody(20, 700);
        const pu = hasKannada(opts.priceBadge) ? opts.priceBadge : opts.priceBadge.toUpperCase();
        const pw = ctx.measureText(pu).width + 38;
        roundRect(ctx, 88, headerH - 72, pw, 42, 21);
        ctx.fillStyle = 'rgba(255,253,249,0.92)';
        ctx.fill();
        ctx.fillStyle = '#231B15';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pu, 88 + pw / 2, headerH - 50);
        ctx.restore();
      }

      let cy = headerH + 66;
      if (opts.quote) {
        ctx.fillStyle = accent === '#E8C87A' ? '#BD9957' : accent;
        ctx.fillRect(88, cy - 26, 6, 72);
        ctx.font = fontHead(opts.fontMood, 34, 500, !hasKannada(opts.quote), opts.quote);
        ctx.fillStyle = '#B85D36';
        ctx.textAlign = 'left';
        const qLines = wrapLines(ctx, `“${opts.quote}”`, W - (cornerImg ? 350 : 210));
        qLines.slice(0, 2).forEach((l, i) => ctx.fillText(l, 114, cy + 4 + i * 44));
        cy += qLines.slice(0, 2).length * 46 + 34;
      }
      if (opts.desc) {
        ctx.font = fontBody(30, 400);
        ctx.fillStyle = '#2E2219';
        ctx.textAlign = 'left';
        const dLines = wrapLines(ctx, opts.desc, W - (cornerImg ? 340 : 176));
        dLines.slice(0, 4).forEach(l => { ctx.fillText(l, 88, cy); cy += 44; });
        cy += 22;
      }

      const bLines = String(opts.bullets || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 4);
      if (bLines.length) {
        ctx.font = fontBody(27, 600);
        bLines.forEach(bl => {
          ctx.fillStyle = accent === '#E8C87A' ? '#B85D36' : accent;
          ctx.textAlign = 'left';
          ctx.fillText('✦', 88, cy);
          ctx.fillStyle = '#2E2219';
          ctx.fillText(bl, 128, cy);
          cy += 48;
        });
      }

      const footH = 112;
      const boxY = H - footH - 150;
      const cols = [
        { k: 'DATE', v: opts.dateLine },
        { k: 'TIME', v: opts.timeLine },
        { k: 'VENUE / MODE', v: opts.modeLine }
      ].filter(c => c.v);
      if (cols.length) {
        roundRect(ctx, 88, boxY, W - 176, 116, 16);
        ctx.fillStyle = '#FAF3EB';
        ctx.fill();
        ctx.strokeStyle = hexToRgba(accent === '#E8C87A' ? '#BD9957' : accent, 0.45);
        ctx.lineWidth = 2;
        ctx.stroke();

        const cw = (W - 176) / cols.length;
        cols.forEach((c, i) => {
          const x = 88 + i * cw + cw / 2;
          ctx.font = fontBody(18, 700);
          ctx.fillStyle = '#7A5B47';
          ctx.textAlign = 'center';
          ctx.fillText(c.k, x, boxY + 40);
          ctx.font = fontHead(opts.fontMood, hasKannada(c.v) ? 26 : 30, 600, false, c.v);
          ctx.fillStyle = '#231B15';
          ctx.fillText(c.v.slice(0, 26), x, boxY + 84);
        });
      }

      if (cornerImg) {
        const qrS = 148;
        ctx.save();
        ctx.fillStyle = '#fff';
        roundRect(ctx, W - 88 - qrS, headerH + 40, qrS, qrS, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(189,153,87,0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
        drawCoverImage(ctx, cornerImg, W - 88 - qrS + 8, headerH + 48, qrS - 16, qrS - 16, 1);
        ctx.restore();
      }

      ctx.fillStyle = '#231B15';
      ctx.fillRect(0, H - footH, W, footH);
      ctx.font = fontBody(24, 600);
      ctx.fillStyle = '#F2E5D3';
      ctx.textAlign = 'left';
      const fLeft = [opts.showInstructor ? 'Sumathi S' : '', opts.showAddress ? '#667, Soundarya Layout' : ''].filter(Boolean).join(' · ');
      ctx.fillText(fLeft || 'Yajnavalkya Yoga Kendra', 88, H - 56);
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      const fRight = [opts.showPhone ? '+91 92413 81238' : '', opts.showWebsite ? 'yyk.co.in' : ''].filter(Boolean).join('  ·  ');
      ctx.fillText(fRight, W - 88, H - 56);
      return;
    }

    // ---- 4. CENTERED / EDITORIAL LAYOUT (Dark, Cream, Sage) ----
    let y = isSquare ? 94 : 120;
    if (opts.showLogo) {
      drawLogoCircle(ctx, logoImg, W / 2, y + 48, 60, accent);
      y += 130;
    }
    if (opts.showBrand) {
      ctx.font = fontBody(22, 700);
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.fillText('Y A J N A V A L K Y A   Y O G A   K E N D R A', W / 2, y);
      y += 44;
    }
    if (opts.badge) {
      y = drawBadge(
        ctx,
        opts.badge,
        textStartX,
        y,
        isLight ? hexToRgba(accent, 0.1) : hexToRgba(accent, 0.18),
        hexToRgba(accent, 0.52),
        isLight ? accent : '#F7E2A6',
        align
      ) + 30;
    }

    if (opts.showDateSeal && (opts.sealDay || opts.sealMonth)) {
      const rx = align === 'left' ? padX + 92 : W / 2;
      const ry = y + 92;
      ctx.save();
      ctx.beginPath();
      ctx.arc(rx, ry, 92, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? '#FAF3EB' : 'rgba(255,253,249,0.08)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ry, 80, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = hexToRgba(accent, 0.45);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = fontHead(opts.fontMood, 80, 600, false, opts.sealDay);
      ctx.fillStyle = isLight ? accent : '#F7E2A6';
      ctx.fillText(opts.sealDay || '14', rx, ry + 12);
      ctx.font = fontBody(22, 700);
      ctx.fillStyle = fgMain;
      ctx.fillText(hasKannada(opts.sealMonth) ? opts.sealMonth : (opts.sealMonth || 'JAN').toUpperCase(), rx, ry + 48);
      ctx.restore();
      y += 222;
    }

    y += titleSize * 0.48;
    y = drawStyledTitle(
      ctx, opts.title, opts.highlight,
      textStartX, y, maxW, titleSize * 1.12,
      opts.fontMood, titleSize, fgMain,
      isLight ? accent : (opts.accent === '#B85D36' ? '#E8C87A' : accent),
      align
    );

    if (opts.priceBadge) {
      y += 4;
      y = drawBadge(ctx, opts.priceBadge, textStartX, y, accent, null, '#231B15', align) + 46;
    } else {
      y += 18;
    }

    if (opts.quote) {
      ctx.font = fontHead(opts.fontMood, 32, 500, !hasKannada(opts.quote), opts.quote);
      ctx.fillStyle = isLight ? '#8E3E1E' : '#E8C87A';
      ctx.textAlign = align;
      const ql = wrapLines(ctx, `“${opts.quote}”`, maxW - 40);
      ql.slice(0, 2).forEach(l => { ctx.fillText(l, textStartX, y); y += 44; });
      y += 16;
    }

    if (opts.desc) {
      ctx.font = fontBody(isSquare ? 28 : 31, 400);
      ctx.fillStyle = fgSoft;
      ctx.textAlign = align;
      const dl = wrapLines(ctx, opts.desc, maxW - (align === 'center' ? 40 : 0));
      dl.slice(0, isSquare ? 3 : 4).forEach(l => { ctx.fillText(l, textStartX, y); y += isSquare ? 40 : 46; });
      y += 16;
    }

    const bLines = String(opts.bullets || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 4);
    if (bLines.length && !opts.showDateSeal) {
      ctx.font = fontBody(26, 600);
      ctx.fillStyle = fgSoft;
      ctx.textAlign = align;
      bLines.forEach(b => {
        ctx.fillText(`✦  ${b}`, textStartX, y);
        y += 42;
      });
      y += 8;
    }

    if (opts.showOm && !isSquare) {
      ctx.save();
      ctx.strokeStyle = hexToRgba(accent, 0.45);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2 - 140, y + 6); ctx.lineTo(W / 2 - 36, y + 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W / 2 + 36, y + 6); ctx.lineTo(W / 2 + 140, y + 6); ctx.stroke();
      ctx.font = '400 32px "Cormorant Garamond", "Noto Serif Devanagari", "Nirmala UI", Georgia, serif';
      ctx.fillStyle = accent;
      ctx.textAlign = 'center';
      ctx.fillText('ॐ', W / 2, y + 16);
      ctx.restore();
    }

    if (cornerImg) {
      const qs = isSquare ? 124 : 150;
      const qx = W - padX - qs;
      const qy = H - (isSquare ? 300 : 350);
      ctx.save();
      roundRect(ctx, qx, qy, qs, qs, 12);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      drawCoverImage(ctx, cornerImg, qx + 8, qy + 8, qs - 16, qs - 16, 1);
      ctx.restore();
    }

    const footY = H - (isSquare ? 132 : 162);
    const stripY = footY - (isSquare ? 108 : 132);
    const items = [
      { k: 'DATE', v: opts.dateLine },
      { k: 'TIME', v: opts.timeLine },
      { k: 'MODE', v: opts.modeLine }
    ].filter(x => x.v);

    if (items.length) {
      if (isLight) {
        roundRect(ctx, padX, stripY, maxW, 96, 12);
        ctx.fillStyle = '#FAF3EB';
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.fillRect(padX, stripY, 8, 96);
      } else {
        ctx.strokeStyle = hexToRgba(accent, 0.36);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(padX, stripY); ctx.lineTo(W - padX, stripY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(padX, stripY + 96); ctx.lineTo(W - padX, stripY + 96); ctx.stroke();
      }
      const iw = maxW / items.length;
      items.forEach((it, idx) => {
        const cx = padX + idx * iw + iw / 2;
        ctx.textAlign = 'center';
        ctx.font = fontBody(18, 700);
        ctx.fillStyle = isLight ? '#7A5B47' : accent;
        ctx.fillText(it.k, cx, stripY + 34);
        ctx.font = fontHead(opts.fontMood, hasKannada(it.v) ? 24 : (isSquare ? 28 : 31), 600, false, it.v);
        ctx.fillStyle = fgMain;
        ctx.fillText(it.v.slice(0, 24), cx, stripY + 74);
      });
    }

    ctx.textAlign = 'center';
    const line1 = [
      opts.showInstructor ? 'Guided by Sumathi S (S-VYASA)' : '',
      opts.showWebsite ? 'yyk.co.in' : ''
    ].filter(Boolean).join('  ·  ');
    const line2 = [
      opts.showAddress ? '#667, Soundarya Layout, Bengaluru' : '',
      opts.showPhone ? '+91 92413 81238' : ''
    ].filter(Boolean).join('  ·  ');
    ctx.font = fontBody(23, 600);
    ctx.fillStyle = isLight ? '#2E2219' : '#E8C87A';
    if (line1) ctx.fillText(line1, W / 2, footY + 26);
    ctx.font = fontBody(21, 600);
    ctx.fillStyle = isLight ? '#7A5B47' : '#F2E5D3';
    if (line2) ctx.fillText(line2, W / 2, footY + 62);
  }

  window.YYKPosterRenderer = { draw, DEFAULT_OPTS };
})();
