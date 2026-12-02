(function (global) {
  'use strict';

  const Flyeapp = (global.Flyeapp = global.Flyeapp || {});

  // Offscreen caches para máximo rendimiento (60fps) y cero dependencias
  const demoCache = new Map();
  let stackCanvas = null;
  let slotCanvas = null;
  let logoCanvas = null;
  let grainPatternCanvas = null;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hexToRgb(hex) {
    const clean = (hex || '#000000').replace('#', '').trim();
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255
    };
  }

  function rgba(hex, alpha) {
    const c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + clamp(alpha, 0, 1) + ')';
  }

  function isLightColor(hex) {
    const c = hexToRgb(hex);
    const luma = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    return luma > 145;
  }

  function ensureCanvas(existing, w, h) {
    const c = existing || document.createElement('canvas');
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    return c;
  }

  function getGrainTile() {
    if (grainPatternCanvas) return grainPatternCanvas;
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(160, 160);
    const d = img.data;
    // Ruido determinista liviano
    let seed = 4219;
    for (let i = 0; i < d.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed & 255);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 16;
    }
    ctx.putImageData(img, 0, 0);
    grainPatternCanvas = c;
    return c;
  }

  /**
   * Genera fondos artísticos de escenario en Canvas (100% locales, sin CORS ni tainted canvas)
   * para que el usuario vea el efecto de proporciones, degradados y filtros apenas abre la app.
   */
  function getDemoCanvas(kind) {
    const key = kind || 'symphony';
    if (demoCache.has(key)) return demoCache.get(key);

    const size = 1080;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    if (key === 'symphony') {
      // Sala de concierto cálida con paneles acústicos y focos dorados
      const bg = ctx.createLinearGradient(0, 0, 0, size);
      bg.addColorStop(0, '#4f2c1d');
      bg.addColorStop(0.32, '#2d1711');
      bg.addColorStop(0.68, '#1a0c0e');
      bg.addColorStop(1, '#11060b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Listones acústicos de madera arriba
      ctx.fillStyle = 'rgba(255, 198, 138, 0.08)';
      for (let x = 0; x < size; x += 28) {
        ctx.fillRect(x, 0, 10, size * 0.36);
      }

      // Focos cálidos de escenario
      const spots = [
        [240, 290, 380, 'rgba(255, 190, 120, 0.34)'],
        [680, 260, 440, 'rgba(255, 155, 100, 0.32)'],
        [890, 460, 320, 'rgba(230, 110, 125, 0.22)'],
        [460, 560, 420, 'rgba(255, 210, 165, 0.18)']
      ];
      spots.forEach(([x, y, r, col]) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      });

      // Siluetas sutiles de arcos y atriles de orquesta
      ctx.strokeStyle = 'rgba(255, 215, 175, 0.22)';
      ctx.lineWidth = 4;
      const bows = [
        [80, 420, 380, 310],
        [280, 470, 590, 370],
        [520, 390, 860, 510],
        [670, 350, 990, 455]
      ];
      bows.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      // Siluetas suaves de músicos
      ctx.fillStyle = 'rgba(18, 8, 12, 0.55)';
      const figures = [
        [170, 420, 70, 260],
        [370, 390, 82, 290],
        [610, 340, 96, 360],
        [840, 430, 80, 280]
      ];
      figures.forEach(([cx, cy, w, h]) => {
        ctx.beginPath();
        ctx.arc(cx, cy - 42, w * 0.42, 0, Math.PI * 2);
        ctx.ellipse(cx, cy + h * 0.35, w, h * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (key === 'stageWarm') {
      // Cortinado cálido de club musical con lámpara ámbar
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, '#5a1d14');
      bg.addColorStop(0.5, '#2b0e0b');
      bg.addColorStop(1, '#140707');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Pliegues de cortina
      for (let x = 0; x < size; x += 68) {
        const g = ctx.createLinearGradient(x, 0, x + 68, 0);
        g.addColorStop(0, 'rgba(0,0,0,0.28)');
        g.addColorStop(0.5, 'rgba(255,140,90,0.09)');
        g.addColorStop(1, 'rgba(0,0,0,0.28)');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 68, size);
      }

      // Luz cálida principal + bokeh
      const lights = [
        [150, 360, 340, 'rgba(255, 175, 95, 0.44)'],
        [630, 240, 420, 'rgba(255, 130, 70, 0.32)'],
        [840, 560, 380, 'rgba(220, 95, 55, 0.22)']
      ];
      lights.forEach(([x, y, r, col]) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      });
    } else if (key === 'guitarWarm') {
      // Escena acústica nocturna con luz de vela y guitarra
      const bg = ctx.createLinearGradient(0, 0, 0, size);
      bg.addColorStop(0, '#3a1a0e');
      bg.addColorStop(0.55, '#22100a');
      bg.addColorStop(1, '#100705');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      const g1 = ctx.createRadialGradient(690, 480, 20, 690, 480, 480);
      g1.addColorStop(0, 'rgba(255, 185, 110, 0.42)');
      g1.addColorStop(0.5, 'rgba(210, 110, 55, 0.16)');
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, size, size);

      const g2 = ctx.createRadialGradient(310, 640, 10, 310, 640, 360);
      g2.addColorStop(0, 'rgba(255, 205, 140, 0.28)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, size, size);

      // Cuerdas diagonales sutiles
      ctx.strokeStyle = 'rgba(255, 215, 170, 0.18)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(460 + i * 11, 790);
        ctx.lineTo(940 + i * 7, 170);
        ctx.stroke();
      }
    } else if (key === 'danceBlue') {
      // Haz teatral azul / cian de escenario
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, '#091a38');
      bg.addColorStop(0.55, '#0f2854');
      bg.addColorStop(1, '#070f21');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Haces diagonales
      const beams = [
        [200, 0, 580, size, 'rgba(56, 189, 248, 0.25)'],
        [780, 0, 410, size, 'rgba(99, 102, 241, 0.24)'],
        [520, 0, 880, size, 'rgba(236, 72, 153, 0.14)']
      ];
      beams.forEach(([x1, y1, x2, y2, col]) => {
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x1 - 70, y1);
        ctx.lineTo(x1 + 70, y1);
        ctx.lineTo(x2 + 220, y2);
        ctx.lineTo(x2 - 220, y2);
        ctx.closePath();
        ctx.fill();
      });
    } else {
      // 'acousticLight' — salón luminoso cálido
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, '#d8c5ae');
      bg.addColorStop(0.5, '#c4a889');
      bg.addColorStop(1, '#9e7f61');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      const sun = ctx.createRadialGradient(740, 220, 20, 740, 220, 560);
      sun.addColorStop(0, 'rgba(255, 250, 240, 0.65)');
      sun.addColorStop(1, 'rgba(255, 250, 240, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, size, size);
    }

    // Bokeh sutil común
    const bokeh = [
      [140, 180, 34, 0.12],
      [320, 120, 18, 0.16],
      [790, 210, 44, 0.11],
      [920, 340, 22, 0.15],
      [210, 620, 28, 0.09],
      [620, 740, 38, 0.08]
    ];
    bokeh.forEach(([bx, by, br, ba]) => {
      ctx.fillStyle = 'rgba(255, 244, 230, ' + ba + ')';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    });

    demoCache.set(key, c);
    return c;
  }

  /**
   * Calcula las zonas exactas de las imágenes (útil tanto para renderizar como para arrastrar en el canvas)
   */
  function getImageZoneMetrics(state, W, H) {
    const ratio = clamp(state.layout.imageRatio, 0.15, 1);
    const zoneH = Math.round(H * ratio);
    const isBottom = state.layout.imagePosition === 'bottom' && ratio < 0.995;
    const zoneTop = isBottom ? H - zoneH : 0;
    const zoneBottom = zoneTop + zoneH;

    const slots = state.images || [];
    const totalWeight = slots.reduce((sum, s) => sum + Math.max(5, Number(s.weight) || 50), 0) || 1;
    const bands = [];
    let cursorY = zoneTop;

    slots.forEach((slot, idx) => {
      const wNorm = Math.max(5, Number(slot.weight) || 50) / totalWeight;
      const bandH = idx === slots.length - 1 ? zoneBottom - cursorY : Math.round(zoneH * wNorm);
      bands.push({
        index: idx,
        top: cursorY,
        bottom: cursorY + bandH,
        height: bandH,
        slot
      });
      cursorY += bandH;
    });

    return { zoneTop, zoneBottom, zoneH, isBottom, ratio, bands };
  }

  /**
   * Dibuja una sola foto con recorte tipo cover (panX, panY, zoom) + filtros (brillo, contraste, saturación)
   */
  function drawCroppedSlot(targetCtx, imgSource, slot, W, boxY, boxH) {
    if (!imgSource || boxH <= 0) return;
    const srcW = imgSource.naturalWidth || imgSource.width;
    const srcH = imgSource.naturalHeight || imgSource.height;
    if (!srcW || !srcH) return;

    const baseScale = Math.max(W / srcW, boxH / srcH);
    const zoom = clamp(Number(slot.zoom) || 1, 1, 3.2);
    const scale = baseScale * zoom;
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const panX = clamp(slot.panX !== undefined ? slot.panX : 0.5, 0, 1);
    const panY = clamp(slot.panY !== undefined ? slot.panY : 0.5, 0, 1);
    const dx = (W - drawW) * panX;
    const dy = boxY + (boxH - drawH) * panY;

    const brightness = clamp(Number(slot.brightness) || 0, -75, 60);
    const contrast = clamp(Number(slot.contrast) || 100, 40, 180);
    const saturation = clamp(slot.saturation !== undefined ? Number(slot.saturation) : 100, 0, 170);

    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(0, boxY, W, boxH);
    targetCtx.clip();

    const supportsFilter = typeof targetCtx.filter === 'string';
    if (supportsFilter) {
      const brightPct = Math.max(18, 100 + brightness);
      targetCtx.filter = 'brightness(' + brightPct + '%) contrast(' + contrast + '%) saturate(' + saturation + '%)';
    }

    targetCtx.drawImage(imgSource, dx, dy, drawW, drawH);
    targetCtx.filter = 'none';

    // Fallback por si un navegador muy antiguo ignora ctx.filter
    if (!supportsFilter && brightness !== 0) {
      targetCtx.fillStyle = brightness < 0
        ? 'rgba(0,0,0,' + clamp(-brightness / 100, 0, 0.85) + ')'
        : 'rgba(255,255,255,' + clamp(brightness / 100, 0, 0.7) + ')';
      targetCtx.fillRect(0, boxY, W, boxH);
    }

    targetCtx.restore();
  }

  /**
   * Dibuja el fondo base (color sólido, degradado sutil, viñeta o grano)
   */
  function drawBackground(ctx, state, W, H) {
    const { bg, bgSecondary } = state.colors;
    const pattern = state.layout.bgPattern || 'gradient';

    if (pattern === 'solid') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    } else if (pattern === 'vignette') {
      const g = ctx.createRadialGradient(W * 0.5, H * 0.42, W * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
      g.addColorStop(0, bgSecondary || bg);
      g.addColorStop(1, bg);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else {
      // 'gradient' o 'grain'
      const g = ctx.createLinearGradient(0, 0, W * 0.25, H);
      g.addColorStop(0, bg);
      g.addColorStop(0.55, bgSecondary || bg);
      g.addColorStop(1, bg);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    if (pattern === 'grain') {
      const tile = getGrainTile();
      const pat = ctx.createPattern(tile, 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }
  }

  /**
   * Dibuja todas las imágenes (1, 2 o 3) con degradado entre imágenes y degradado hacia el fondo
   */
  function drawImagesLayer(ctx, state, W, H, metrics) {
    const bands = metrics.bands;
    if (!bands.length) return;

    stackCanvas = ensureCanvas(stackCanvas, W, H);
    const stCtx = stackCanvas.getContext('2d');
    stCtx.clearRect(0, 0, W, H);

    const betweenEnabled = Boolean(state.layout.betweenFadeEnabled) && bands.length > 1;
    const betweenPct = clamp(Number(state.layout.betweenFadeHeight) || 0, 0, 0.45);
    const maxOverlap = betweenEnabled ? Math.round(metrics.zoneH * betweenPct * 0.5) : 0;

    bands.forEach((band, idx) => {
      const slot = band.slot;
      let imgSource = null;
      if (slot.src) {
        imgSource = Flyeapp.store.getLoadedImage(slot.src);
      } else if (slot.placeholderSrc) {
        imgSource = Flyeapp.store.getLoadedImage(slot.placeholderSrc);
      }
      if (!imgSource && slot.demoKind) {
        imgSource = getDemoCanvas(slot.demoKind);
      }
      if (!imgSource) return;

      const hasPrev = idx > 0;
      const hasNext = idx < bands.length - 1;
      const prevBandH = hasPrev ? bands[idx - 1].height : 0;
      const nextBandH = hasNext ? bands[idx + 1].height : 0;
      const topOverlap = hasPrev ? Math.min(maxOverlap, Math.floor(prevBandH * 0.45), Math.floor(band.height * 0.45)) : 0;
      const bottomOverlap = hasNext ? Math.min(maxOverlap, Math.floor(nextBandH * 0.45), Math.floor(band.height * 0.45)) : 0;

      const drawTop = band.top - topOverlap;
      const drawH = band.height + topOverlap + bottomOverlap;

      if (!hasPrev || topOverlap < 4) {
        drawCroppedSlot(stCtx, imgSource, slot, W, drawTop, drawH);
      } else {
        // Cross-fade fotográfico suave con máscara alfa en canvas auxiliar
        slotCanvas = ensureCanvas(slotCanvas, W, H);
        const slCtx = slotCanvas.getContext('2d');
        slCtx.clearRect(0, 0, W, H);
        drawCroppedSlot(slCtx, imgSource, slot, W, drawTop, drawH);

        slCtx.save();
        slCtx.globalCompositeOperation = 'destination-in';
        const fadeStart = band.top - topOverlap;
        const fadeEnd = band.top + topOverlap;
        const mask = slCtx.createLinearGradient(0, fadeStart, 0, fadeEnd);
        mask.addColorStop(0, 'rgba(0,0,0,0)');
        mask.addColorStop(0.25, 'rgba(0,0,0,0.22)');
        mask.addColorStop(0.5, 'rgba(0,0,0,0.58)');
        mask.addColorStop(0.75, 'rgba(0,0,0,0.88)');
        mask.addColorStop(1, 'rgba(0,0,0,1)');
        slCtx.fillStyle = mask;
        slCtx.fillRect(0, fadeStart, W, H - fadeStart);
        slCtx.restore();

        stCtx.drawImage(slotCanvas, 0, 0);
      }
    });

    // Tinte / veladura de color sobre las imágenes (clave para que funcionen como fondo)
    const tintOpacity = clamp(Number(state.layout.tintOpacity) || 0, 0, 0.88);
    if (tintOpacity > 0) {
      stCtx.save();
      stCtx.globalCompositeOperation = 'source-atop';
      stCtx.fillStyle = rgba(state.layout.tintColor || state.colors.bg, tintOpacity);
      stCtx.fillRect(0, metrics.zoneTop, W, metrics.zoneH);
      stCtx.restore();
    }

    // Viñeta oscura opcional sobre la zona de imágenes
    const vignette = clamp(Number(state.layout.vignette) || 0, 0, 0.85);
    if (vignette > 0) {
      stCtx.save();
      stCtx.globalCompositeOperation = 'source-atop';
      const vig = stCtx.createRadialGradient(
        W * 0.5,
        metrics.zoneTop + metrics.zoneH * 0.45,
        Math.min(W, metrics.zoneH) * 0.18,
        W * 0.5,
        metrics.zoneTop + metrics.zoneH * 0.5,
        Math.max(W, metrics.zoneH) * 0.8
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, rgba(state.colors.bg, vignette));
      stCtx.fillStyle = vig;
      stCtx.fillRect(0, metrics.zoneTop, W, metrics.zoneH);
      stCtx.restore();
    }

    // Degradado de transición entre zona de imágenes y color de fondo
    const fadeEnabled = Boolean(state.layout.fadeEnabled);
    const fadePct = clamp(Number(state.layout.fadeHeight) || 0, 0, 0.7);
    if (fadeEnabled && fadePct > 0.01) {
      if (metrics.ratio < 0.995) {
        const fadePx = Math.max(24, Math.round(metrics.zoneH * fadePct * 1.45));
        stCtx.save();
        stCtx.globalCompositeOperation = 'destination-in';
        if (!metrics.isBottom) {
          // Imagen arriba: desvanecer hacia abajo en un solo fillRect (destination-in recorta todo el canvas en cada llamada)
          const startY = Math.max(0, metrics.zoneBottom - fadePx);
          const mask = stCtx.createLinearGradient(0, startY, 0, metrics.zoneBottom);
          mask.addColorStop(0, 'rgba(0,0,0,1)');
          mask.addColorStop(0.28, 'rgba(0,0,0,0.88)');
          mask.addColorStop(0.56, 'rgba(0,0,0,0.52)');
          mask.addColorStop(0.8, 'rgba(0,0,0,0.16)');
          mask.addColorStop(1, 'rgba(0,0,0,0)');
          stCtx.fillStyle = mask;
          stCtx.fillRect(0, 0, W, H);
        } else {
          // Imagen abajo: desvanecer hacia arriba en un solo fillRect
          const endY = Math.min(H, metrics.zoneTop + fadePx);
          const mask = stCtx.createLinearGradient(0, metrics.zoneTop, 0, endY);
          mask.addColorStop(0, 'rgba(0,0,0,0)');
          mask.addColorStop(0.2, 'rgba(0,0,0,0.16)');
          mask.addColorStop(0.44, 'rgba(0,0,0,0.52)');
          mask.addColorStop(0.72, 'rgba(0,0,0,0.88)');
          mask.addColorStop(1, 'rgba(0,0,0,1)');
          stCtx.fillStyle = mask;
          stCtx.fillRect(0, 0, W, H);
        }
        stCtx.restore();
      } else {
        // Modo 100% fondo: degradado suave de legibilidad en borde inferior y superior
        stCtx.save();
        stCtx.globalCompositeOperation = 'source-atop';
        const scrimBottom = stCtx.createLinearGradient(0, H * (1 - fadePct * 1.15), 0, H);
        scrimBottom.addColorStop(0, rgba(state.colors.bg, 0));
        scrimBottom.addColorStop(1, rgba(state.colors.bg, 0.88));
        stCtx.fillStyle = scrimBottom;
        stCtx.fillRect(0, H * (1 - fadePct * 1.15), W, H * fadePct * 1.15);
        stCtx.restore();
      }
    }

    ctx.drawImage(stackCanvas, 0, 0);
  }

  /* ================== Helpers de texto y dibujo vectorial ================== */

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const paragraphs = String(text || '').replace(/\r/g, '').split('\n');
    const out = [];
    paragraphs.forEach((para) => {
      const trimmed = para.trim();
      if (!trimmed) {
        out.push('');
        return;
      }
      const words = trimmed.split(/\s+/);
      let line = '';
      words.forEach((word) => {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          out.push(line);
          line = word;
        } else {
          line = test;
        }
      });
      if (line) out.push(line);
    });
    return out;
  }

  /**
   * Envuelve líneas con formato enriquecido "Etiqueta: descripción..." (etiqueta en negrita)
   */
  function wrapRichParagraphs(ctx, text, maxWidth, boldFont, regularFont) {
    const paragraphs = String(text || '').replace(/\r/g, '').split('\n');
    const lines = []; // Cada línea: Array<{ text, bold }>

    paragraphs.forEach((raw) => {
      const para = raw.trim();
      if (!para) {
        lines.push([]);
        return;
      }
      const match = para.match(/^([^:]{2,30}:)(\s*)(.*)$/);
      const tokens = [];
      if (match) {
        const labelWords = match[1].split(/\s+/);
        labelWords.forEach((w, i) => tokens.push({ text: (i > 0 ? ' ' : '') + w, bold: true }));
        if (match[3]) {
          match[3].trim().split(/\s+/).forEach((w) => tokens.push({ text: ' ' + w, bold: false }));
        }
      } else {
        para.split(/\s+/).forEach((w, i) => tokens.push({ text: (i > 0 ? ' ' : '') + w, bold: false }));
      }

      let currentLine = [];
      let currentW = 0;

      tokens.forEach((tok) => {
        ctx.font = tok.bold ? boldFont : regularFont;
        const piece = currentLine.length === 0 ? tok.text.replace(/^\s+/, '') : tok.text;
        const pieceW = ctx.measureText(piece).width;

        if (currentLine.length > 0 && currentW + pieceW > maxWidth) {
          lines.push(currentLine);
          const cleanText = tok.text.replace(/^\s+/, '');
          currentLine = [{ text: cleanText, bold: tok.bold }];
          currentW = ctx.measureText(cleanText).width;
        } else {
          currentLine.push({ text: piece, bold: tok.bold });
          currentW += pieceW;
        }
      });

      if (currentLine.length > 0) lines.push(currentLine);
    });

    return lines;
  }

  function drawPinIcon(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(0, -3.5, 6.8, Math.PI * 0.82, Math.PI * 0.18, false);
    ctx.lineTo(0, 10.5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -3.5, 2.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawSocialIcon(ctx, type, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (type === 'instagram') {
      roundRectPath(ctx, -9, -9, 18, 18, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.2, -5.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'whatsapp') {
      ctx.beginPath();
      ctx.arc(0, 0, 8.8, Math.PI * 0.65, Math.PI * 2.45);
      ctx.lineTo(-8.8, 8.8);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3.2, -3.5);
      ctx.quadraticCurveTo(-2.5, 2.5, 3.5, 3.4);
      ctx.stroke();
    } else if (type === 'tiktok') {
      ctx.beginPath();
      ctx.moveTo(2, -9);
      ctx.lineTo(2, 4.2);
      ctx.arc(-1.8, 4.2, 3.8, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, -9);
      ctx.quadraticCurveTo(3.2, -4.2, 7.8, -3.8);
      ctx.stroke();
    } else {
      // web / globe
      ctx.beginPath();
      ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 8.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8.8, 0);
      ctx.lineTo(8.8, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function getTintedLogoCanvas(img, tintHex) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    logoCanvas = ensureCanvas(logoCanvas, w, h);
    const lctx = logoCanvas.getContext('2d');
    lctx.clearRect(0, 0, w, h);
    lctx.drawImage(img, 0, 0, w, h);
    lctx.globalCompositeOperation = 'source-in';
    lctx.fillStyle = tintHex;
    lctx.fillRect(0, 0, w, h);
    lctx.globalCompositeOperation = 'source-over';
    return logoCanvas;
  }

  /* ================== Medición y dibujo de secciones ================== */

  function buildRenderBlocks(ctx, state, W, H, unit) {
    const fontPair = Flyeapp.presets.FONT_PAIRS[state.typography.fontPair] || Flyeapp.presets.FONT_PAIRS.editorial;
    const scale = clamp(Number(state.layout.textScale) || 1, 0.7, 1.35) * unit;
    const padX = Math.round(W * clamp(Number(state.layout.paddingX) || 0.08, 0.04, 0.16));
    const maxW = W - padX * 2;
    const align = state.layout.textAlign === 'center' ? 'center' : 'left';
    const gapBase = Math.round(28 * scale * clamp(Number(state.layout.sectionGap) || 1, 0.5, 1.8));
    const blocks = [];

    const order = state.sectionOrder || [];
    order.forEach((id) => {
      if (id === 'footer') return; // El pie se ancla abajo por separado
      const sec = state.sections[id];
      if (!sec || !sec.enabled) return;

      if (id === 'datetime') {
        const text = (sec.text || '').trim();
        if (!text) return;
        const isPill = sec.style === 'pill';
        const fontSize = Math.round((isPill ? 34 : 37) * scale);
        const font = (isPill ? '600 ' : '700 ') + fontSize + 'px ' + fontPair.body;
        ctx.font = font;
        if (isPill) {
          const textW = Math.min(maxW - 44 * scale, ctx.measureText(text).width);
          const pillH = Math.round(fontSize * 1.9);
          const pillW = Math.round(textW + 52 * scale);
          blocks.push({
            id,
            height: pillH,
            gapAfter: Math.round(gapBase * 0.95),
            draw: (y) => {
              const px = align === 'center' ? (W - pillW) / 2 : padX;
              const pillBg = isLightColor(state.colors.bg)
                ? rgba(state.colors.textPrimary, 0.1)
                : rgba('#000000', 0.45);
              ctx.save();
              roundRectPath(ctx, px, y, pillW, pillH, pillH / 2);
              ctx.fillStyle = pillBg;
              ctx.fill();
              ctx.strokeStyle = rgba(state.colors.textPrimary, 0.18);
              ctx.lineWidth = Math.max(1, 1.5 * unit);
              ctx.stroke();
              ctx.font = font;
              ctx.fillStyle = state.colors.textPrimary;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(text, px + pillW / 2, y + pillH / 2 + 1);
              ctx.restore();
            }
          });
        } else {
          const lines = wrapLines(ctx, text, maxW);
          const lh = Math.round(fontSize * 1.28);
          blocks.push({
            id,
            height: lines.length * lh,
            gapAfter: Math.round(gapBase * 0.35),
            draw: (y) => {
              ctx.font = font;
              ctx.fillStyle = state.colors.textPrimary;
              ctx.textAlign = align;
              ctx.textBaseline = 'top';
              const x = align === 'center' ? W / 2 : padX;
              lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lh));
            }
          });
        }
      } else if (id === 'title') {
        const raw = (sec.text || '').trim();
        if (!raw) return;
        const text = state.typography.titleUppercase ? raw.toUpperCase() : raw;
        const sizeMul = clamp(Number(state.typography.titleSize) || 1, 0.65, 1.55);
        // Ajuste ligero para serif / garamond más estilizados
        const pairBoost = fontPair.id === 'serif' ? 1.16 : fontPair.id === 'display' ? 1.12 : fontPair.id === 'garamond' ? 1.1 : 1.0;
        const fontSize = Math.round(78 * sizeMul * pairBoost * scale);
        const font = fontPair.headingWeight + ' ' + fontSize + 'px ' + fontPair.heading;
        ctx.font = font;
        const lines = wrapLines(ctx, text, maxW);
        const lh = Math.round(fontSize * (fontPair.id === 'serif' || fontPair.id === 'garamond' ? 1.06 : 1.09));
        blocks.push({
          id,
          height: lines.length * lh,
          gapAfter: Math.round(gapBase * 0.8),
          draw: (y) => {
            ctx.font = font;
            ctx.fillStyle = state.colors.textPrimary;
            ctx.textAlign = align;
            ctx.textBaseline = 'top';
            const x = align === 'center' ? W / 2 : padX;
            lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lh));
          }
        });
      } else if (id === 'divider') {
        const style = sec.style || 'line';
        if (style === 'none') return;
        const h = style === 'plus' ? Math.round(38 * scale) : Math.round(12 * scale);
        blocks.push({
          id,
          height: h,
          gapAfter: Math.round(gapBase * 0.75),
          draw: (y) => {
            ctx.save();
            if (style === 'plus') {
              const cx = align === 'center' ? W / 2 : padX + 18 * scale;
              const cy = y + h / 2;
              const arm = 16 * scale;
              ctx.strokeStyle = state.colors.textPrimary;
              ctx.lineWidth = Math.max(2, 3 * scale);
              ctx.beginPath();
              ctx.moveTo(cx - arm, cy);
              ctx.lineTo(cx + arm, cy);
              ctx.moveTo(cx, cy - arm);
              ctx.lineTo(cx, cy + arm);
              ctx.stroke();
            } else {
              const lineW = Math.round((style === 'accent' ? 88 : 54) * scale);
              const lineH = Math.max(2.5, (style === 'accent' ? 5 : 3) * scale);
              const x = align === 'center' ? (W - lineW) / 2 : padX;
              ctx.fillStyle = style === 'accent' ? state.colors.accent : state.colors.textPrimary;
              ctx.fillRect(x, y + (h - lineH) / 2, lineW, lineH);
            }
            ctx.restore();
          }
        });
      } else if (id === 'subtitle') {
        const raw = (sec.text || '').trim();
        if (!raw) return;
        const text = sec.uppercase ? raw.toUpperCase() : raw;
        const isItalic = Boolean(sec.italic);
        const subMul = clamp(Number(sec.size) || 1, 0.7, 1.4);
        const useHeadingFont = fontPair.id === 'serif' || sec.uppercase;
        const fontSize = Math.round((useHeadingFont ? 48 : 44) * subMul * scale);
        const weight = useHeadingFont ? '600' : '700';
        const family = useHeadingFont ? fontPair.heading : fontPair.body;
        const font = (isItalic ? 'italic ' : '') + weight + ' ' + fontSize + 'px ' + family;
        ctx.font = font;
        const lines = wrapLines(ctx, text, maxW);
        const lh = Math.round(fontSize * 1.2);
        blocks.push({
          id,
          height: lines.length * lh,
          gapAfter: Math.round(gapBase * 0.72),
          draw: (y) => {
            ctx.font = font;
            ctx.fillStyle = state.colors.textPrimary;
            ctx.textAlign = align;
            ctx.textBaseline = 'top';
            const x = align === 'center' ? W / 2 : padX;
            lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lh));
          }
        });
      } else if (id === 'lineup') {
        const text = (sec.text || '').trim();
        if (!text) return;
        const fontSize = Math.round(33 * scale);
        const boldFont = '700 ' + fontSize + 'px ' + fontPair.body;
        const regFont = '300 ' + fontSize + 'px ' + fontPair.body;
        const lines = wrapRichParagraphs(ctx, text, maxW, boldFont, regFont);
        const lh = Math.round(fontSize * 1.38);
        blocks.push({
          id,
          height: lines.length * lh,
          gapAfter: Math.round(gapBase * 1.05),
          draw: (y) => {
            ctx.textBaseline = 'top';
            ctx.textAlign = 'left';
            lines.forEach((segments, lineIdx) => {
              if (!segments.length) return;
              // Medir ancho total de la línea para centrar si align === 'center'
              let totalW = 0;
              segments.forEach((seg) => {
                ctx.font = seg.bold ? boldFont : regFont;
                totalW += ctx.measureText(seg.text).width;
              });
              let cx = align === 'center' ? (W - totalW) / 2 : padX;
              segments.forEach((seg) => {
                ctx.font = seg.bold ? boldFont : regFont;
                ctx.fillStyle = seg.bold ? state.colors.textPrimary : state.colors.textSecondary;
                ctx.fillText(seg.text, cx, y + lineIdx * lh);
                cx += ctx.measureText(seg.text).width;
              });
            });
          }
        });
      } else if (id === 'location') {
        const mainText = (sec.text || '').trim();
        const secText = (sec.secondary || '').trim();
        if (!mainText && !secText) return;
        const showPin = Boolean(sec.showPin);
        const fontSize = Math.round(35 * scale);
        const mainFont = (showPin ? '600 ' : '300 ') + fontSize + 'px ' + fontPair.body;
        const secFont = '300 ' + Math.round(30 * scale) + 'px ' + fontPair.body;
        const pinReserve = showPin ? Math.round(38 * scale) : 0;

        ctx.font = mainFont;
        const mainLines = mainText ? wrapLines(ctx, mainText, maxW - pinReserve) : [];
        const mainLh = Math.round(fontSize * 1.3);

        ctx.font = secFont;
        const secLines = secText ? wrapLines(ctx, secText, maxW) : [];
        const secLh = Math.round(30 * scale * 1.32);

        const totalH = mainLines.length * mainLh + (secLines.length ? Math.round(6 * scale) + secLines.length * secLh : 0);
        blocks.push({
          id,
          height: totalH,
          gapAfter: Math.round(gapBase * 0.72),
          draw: (y) => {
            let cy = y;
            ctx.textBaseline = 'top';
            if (mainLines.length) {
              ctx.font = mainFont;
              ctx.fillStyle = showPin ? state.colors.textPrimary : state.colors.textSecondary;
              mainLines.forEach((ln, i) => {
                if (i === 0 && showPin) {
                  const tw = ctx.measureText(ln).width;
                  const iconSize = Math.round(32 * scale);
                  const gapIcon = Math.round(10 * scale);
                  const groupW = iconSize + gapIcon + tw;
                  const startX = align === 'center' ? (W - groupW) / 2 : padX;
                  drawPinIcon(ctx, startX + iconSize * 0.45, cy + mainLh * 0.44, iconSize, state.colors.textPrimary);
                  ctx.textAlign = 'left';
                  ctx.fillText(ln, startX + iconSize + gapIcon, cy);
                } else {
                  ctx.textAlign = align;
                  const x = align === 'center' ? W / 2 : padX;
                  ctx.fillText(ln, x, cy);
                }
                cy += mainLh;
              });
            }
            if (secLines.length) {
              cy += Math.round(6 * scale);
              ctx.font = secFont;
              ctx.fillStyle = state.colors.textSecondary;
              ctx.textAlign = align;
              const x = align === 'center' ? W / 2 : padX;
              secLines.forEach((ln) => {
                ctx.fillText(ln, x, cy);
                cy += secLh;
              });
            }
          }
        });
      } else if (id === 'details') {
        const text = (sec.text || '').trim();
        if (!text) return;
        const fontSize = Math.round(30 * scale);
        const font = '400 ' + fontSize + 'px ' + fontPair.body;
        ctx.font = font;
        const lines = wrapLines(ctx, text, maxW);
        const lh = Math.round(fontSize * 1.36);
        blocks.push({
          id,
          height: lines.length * lh,
          gapAfter: Math.round(gapBase * 0.8),
          draw: (y) => {
            ctx.font = font;
            ctx.fillStyle = state.colors.textSecondary;
            ctx.textAlign = align;
            ctx.textBaseline = 'top';
            const x = align === 'center' ? W / 2 : padX;
            lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lh));
          }
        });
      } else if (id === 'cta') {
        const text = (sec.text || '').trim();
        if (!text) return;
        const isPill = sec.style === 'pill';
        const fontSize = Math.round((isPill ? 28 : 34) * scale);
        const font = '600 ' + fontSize + 'px ' + fontPair.body;
        ctx.font = font;
        if (isPill) {
          const textW = Math.min(maxW - 44 * scale, ctx.measureText(text).width);
          const pillW = Math.round(textW + 46 * scale);
          const pillH = Math.round(fontSize * 1.95);
          blocks.push({
            id,
            height: pillH,
            gapAfter: Math.round(gapBase * 0.85),
            draw: (y) => {
              const px = align === 'center' ? (W - pillW) / 2 : padX;
              ctx.save();
              roundRectPath(ctx, px, y, pillW, pillH, pillH / 2);
              ctx.fillStyle = state.colors.accent;
              ctx.fill();
              ctx.font = font;
              ctx.fillStyle = isLightColor(state.colors.accent) ? '#111111' : '#ffffff';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(text, px + pillW / 2, y + pillH / 2 + 1);
              ctx.restore();
            }
          });
        } else {
          const lines = wrapLines(ctx, text, maxW);
          const lh = Math.round(fontSize * 1.32);
          blocks.push({
            id,
            height: lines.length * lh,
            gapAfter: Math.round(gapBase * 0.85),
            draw: (y) => {
              ctx.font = font;
              ctx.fillStyle = state.colors.textPrimary;
              ctx.textAlign = align;
              ctx.textBaseline = 'top';
              const x = align === 'center' ? W / 2 : padX;
              lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lh));
            }
          });
        }
      } else if (id === 'socials') {
        const items = [];
        if ((sec.instagram || '').trim()) items.push({ type: 'instagram', text: sec.instagram.trim() });
        if ((sec.whatsapp || '').trim()) items.push({ type: 'whatsapp', text: sec.whatsapp.trim() });
        if ((sec.tiktok || '').trim()) items.push({ type: 'tiktok', text: sec.tiktok.trim() });
        if ((sec.web || '').trim()) items.push({ type: 'web', text: sec.web.trim() });
        if (!items.length) return;

        const fontSize = Math.round(26 * scale);
        const iconSize = Math.round(25 * scale);
        const iconGap = Math.round(9 * scale);
        const itemGap = Math.round(26 * scale);
        const font = '500 ' + fontSize + 'px ' + fontPair.body;
        ctx.font = font;

        // Agrupar en filas si exceden maxW
        const rows = [];
        let row = [];
        let rowW = 0;
        items.forEach((item) => {
          const w = iconSize + iconGap + ctx.measureText(item.text).width;
          if (row.length > 0 && rowW + itemGap + w > maxW) {
            rows.push({ items: row, width: rowW });
            row = [Object.assign({}, item, { width: w })];
            rowW = w;
          } else {
            if (row.length > 0) rowW += itemGap;
            row.push(Object.assign({}, item, { width: w }));
            rowW += w;
          }
        });
        if (row.length) rows.push({ items: row, width: rowW });

        const rowH = Math.round(fontSize * 1.55);
        blocks.push({
          id,
          height: rows.length * rowH,
          gapAfter: Math.round(gapBase * 0.7),
          draw: (y) => {
            ctx.font = font;
            ctx.fillStyle = state.colors.textSecondary;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            rows.forEach((r, rIdx) => {
              const cy = y + rIdx * rowH + rowH / 2;
              let cx = align === 'center' ? (W - r.width) / 2 : padX;
              r.items.forEach((it) => {
                drawSocialIcon(ctx, it.type, cx + iconSize / 2, cy, iconSize, state.colors.accent);
                ctx.fillStyle = state.colors.textSecondary;
                ctx.fillText(it.text, cx + iconSize + iconGap, cy + 1);
                cx += it.width + itemGap;
              });
            });
          }
        });
      } else if (id === 'qr') {
        const qrImg = sec.src ? Flyeapp.store.getLoadedImage(sec.src) : null;
        const qrSize = Math.round(clamp(Number(sec.size) || 150, 80, 300) * scale);
        const useFrame = sec.frame !== false;
        const framePad = useFrame ? Math.round(qrSize * 0.085) : 0;
        const boxSize = qrSize + framePad * 2;
        const label = (sec.label || '').trim();
        const labelFontSize = Math.round(25 * scale);
        const labelFont = '500 ' + labelFontSize + 'px ' + fontPair.body;
        const labelLh = Math.round(labelFontSize * 1.32);

        ctx.font = labelFont;
        const sideBySide = align !== 'center' && label.length > 0 && (maxW - boxSize - Math.round(24 * scale)) > Math.round(140 * scale);
        const labelLines = label
          ? wrapLines(ctx, label, sideBySide ? (maxW - boxSize - Math.round(24 * scale)) : maxW)
          : [];
        const labelH = labelLines.length * labelLh;
        const totalH = sideBySide
          ? Math.max(boxSize, labelH)
          : boxSize + (labelLines.length ? Math.round(12 * scale) + labelH : 0);

        blocks.push({
          id,
          height: totalH,
          gapAfter: Math.round(gapBase * 0.75),
          draw: (y) => {
            const bx = align === 'center' ? Math.round((W - boxSize) / 2) : padX;
            const by = sideBySide ? y + Math.round((totalH - boxSize) / 2) : y;

            ctx.save();
            // Sin sombra de texto sobre el marco del QR para mantenerlo nítido
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;

            if (qrImg) {
              if (useFrame) {
                roundRectPath(ctx, bx, by, boxSize, boxSize, Math.round(14 * scale));
                ctx.fillStyle = '#ffffff';
                ctx.fill();
              }
              // Dibujar imagen QR centrada (contain) para no recortar esquinas del código
              const iw = qrImg.naturalWidth || qrImg.width;
              const ih = qrImg.naturalHeight || qrImg.height;
              const fit = Math.min(qrSize / iw, qrSize / ih);
              const dw = iw * fit;
              const dh = ih * fit;
              const dx = bx + framePad + (qrSize - dw) / 2;
              const dy = by + framePad + (qrSize - dh) / 2;
              ctx.drawImage(qrImg, dx, dy, dw, dh);
            } else {
              // Vista guía cuando la sección QR está activada sin imagen aún
              roundRectPath(ctx, bx, by, boxSize, boxSize, Math.round(12 * scale));
              ctx.fillStyle = rgba(state.colors.textPrimary, 0.08);
              ctx.fill();
              ctx.setLineDash([Math.round(8 * scale), Math.round(6 * scale)]);
              ctx.strokeStyle = rgba(state.colors.textPrimary, 0.45);
              ctx.lineWidth = Math.max(1.5, 2 * scale);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.font = '600 ' + Math.round(24 * scale) + 'px ' + fontPair.body;
              ctx.fillStyle = rgba(state.colors.textPrimary, 0.65);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('QR', bx + boxSize / 2, by + boxSize / 2);
            }
            ctx.restore();

            if (labelLines.length) {
              ctx.font = labelFont;
              ctx.fillStyle = state.colors.textSecondary;
              ctx.textBaseline = 'top';
              if (sideBySide) {
                ctx.textAlign = 'left';
                const lx = bx + boxSize + Math.round(22 * scale);
                const ly = y + Math.round((totalH - labelH) / 2);
                labelLines.forEach((ln, i) => ctx.fillText(ln, lx, ly + i * labelLh));
              } else {
                ctx.textAlign = align;
                const lx = align === 'center' ? W / 2 : padX;
                const ly = by + boxSize + Math.round(12 * scale);
                labelLines.forEach((ln, i) => ctx.fillText(ln, lx, ly + i * labelLh));
              }
            }
          }
        });
      }
    });

    return { blocks, padX, maxW, align, scale };
  }

  /**
   * Dibuja el pie (logos PNG y/o texto organizador) anclado en la parte inferior
   */
  function drawFooter(ctx, state, W, H, unit, padX, align) {
    const footer = state.sections.footer;
    if (!footer || !footer.enabled) return 0;

    const logos = (footer.logos || []).filter((l) => l && l.src).slice(0, 2);
    const text = (footer.text || '').trim();
    if (!logos.length && !text) return 0;

    const accentH = state.layout.accentBar ? Math.round((state.layout.accentBarHeight || 16) * unit) : 0;
    const bottomMargin = accentH + Math.round(40 * unit);
    const logoMaxH = Math.round(52 * unit);
    const logoMaxW = Math.round(180 * unit);
    const fontPair = Flyeapp.presets.FONT_PAIRS[state.typography.fontPair] || Flyeapp.presets.FONT_PAIRS.editorial;
    const fontSize = Math.round(22 * unit);
    const font = '600 ' + fontSize + 'px ' + fontPair.body;

    // Medir elementos del footer para alinearlos
    const drawnLogos = [];
    logos.forEach((l) => {
      const img = Flyeapp.store.getLoadedImage(l.src);
      if (!img) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      let dh = logoMaxH;
      let dw = dh * ratio;
      if (dw > logoMaxW) {
        dw = logoMaxW;
        dh = dw / ratio;
      }
      drawnLogos.push({ img, w: dw, h: dh });
    });

    ctx.save();
    ctx.font = font;
    const textW = text ? ctx.measureText(text).width : 0;
    const gap = Math.round(24 * unit);
    const totalW =
      drawnLogos.reduce((acc, l) => acc + l.w, 0) +
      Math.max(0, drawnLogos.length - 1) * gap +
      (drawnLogos.length && text ? gap : 0) +
      textW;

    const footerH = Math.max(drawnLogos.length ? logoMaxH : 0, text ? Math.round(fontSize * 1.4) : 0);
    const baseY = H - bottomMargin - footerH;
    let cx = align === 'center' ? (W - Math.min(totalW, W - padX * 2)) / 2 : padX;

    drawnLogos.forEach((item) => {
      const ly = baseY + (footerH - item.h) / 2;
      const src = footer.invertLogos ? getTintedLogoCanvas(item.img, state.colors.textPrimary) : item.img;
      ctx.drawImage(src, cx, ly, item.w, item.h);
      cx += item.w + gap;
    });

    if (text) {
      ctx.fillStyle = rgba(state.colors.textSecondary, 0.85);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, baseY + footerH / 2, W - padX - cx);
    }
    ctx.restore();

    return footerH + bottomMargin + Math.round(26 * unit);
  }

  /**
   * Renderizado maestro del flyer sobre cualquier canvas (preview o exportación)
   */
  function render(canvas, state, scaleMultiplier) {
    const fmt = Flyeapp.presets.FORMATS[state.format] || Flyeapp.presets.FORMATS['4:5'];
    const mult = scaleMultiplier || 1;
    const W = Math.round(fmt.width * mult);
    const H = Math.round(fmt.height * mult);

    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const ctx = canvas.getContext('2d');
    const unit = Math.min(W, H) / 1080;

    // 1. Fondo base
    drawBackground(ctx, state, W, H);

    // 2. Capa de imágenes + degradados + tinte + viñeta
    const metrics = getImageZoneMetrics(state, W, H);
    drawImagesLayer(ctx, state, W, H, metrics);

    // 3. Footer (se dibuja y reserva altura inferior)
    const padX = Math.round(W * clamp(Number(state.layout.paddingX) || 0.08, 0.04, 0.16));
    const align = state.layout.textAlign === 'center' ? 'center' : 'left';
    const footerReserved = drawFooter(ctx, state, W, H, unit, padX, align);

    // 4. Barra de acento inferior (estilo clean.png)
    const accentH = state.layout.accentBar ? Math.round((state.layout.accentBarHeight || 16) * unit) : 0;
    if (accentH > 0) {
      ctx.fillStyle = state.colors.accent;
      ctx.fillRect(0, H - accentH, W, accentH);
    }

    // 5. Bloque principal de secciones de texto
    const { blocks } = buildRenderBlocks(ctx, state, W, H, unit);
    if (blocks.length) {
      let totalContentH = 0;
      blocks.forEach((b, idx) => {
        totalContentH += b.height + (idx < blocks.length - 1 ? b.gapAfter : 0);
      });

      const bottomLimit = H - Math.max(footerReserved, accentH + Math.round(44 * unit));
      const topPadding = Math.round(64 * unit);
      let startY;

      if (metrics.bands.length === 0 || metrics.ratio >= 0.92) {
        // Sin fotos o fondo completo: centrado balanceado verticalmente
        startY = Math.round((bottomLimit - totalContentH) / 2);
      } else if (!metrics.isBottom) {
        // Imagen arriba: el título arranca abrazando la transición degradada (estilo clean.png)
        const fadeOverlap = state.layout.fadeEnabled
          ? Math.round(metrics.zoneH * clamp(state.layout.fadeHeight, 0, 0.5) * 0.72)
          : -Math.round(32 * unit);
        const idealStart = metrics.zoneBottom - Math.min(fadeOverlap, Math.round(H * 0.22));
        // Si el texto es más largo que el espacio restante, subir suavemente para que no pise el pie
        startY = Math.min(idealStart, bottomLimit - totalContentH);
      } else {
        // Imagen abajo: texto arriba limpio
        startY = topPadding;
      }

      // Desplazamiento manual fino del usuario
      const manualShift = Math.round((Number(state.layout.textOffsetY) || 0) * H);
      startY = clamp(startY + manualShift, Math.round(28 * unit), Math.max(Math.round(28 * unit), H - Math.round(90 * unit)));

      // Sombra sutil opcional para legibilidad sobre foto
      const shadowStr = clamp(Number(state.typography.textShadow) || 0, 0, 1);
      ctx.save();
      if (shadowStr > 0.02 && !isLightColor(state.colors.bg)) {
        ctx.shadowColor = 'rgba(0, 0, 0, ' + (0.65 * shadowStr) + ')';
        ctx.shadowBlur = Math.round(22 * unit * shadowStr);
        ctx.shadowOffsetY = Math.round(3 * unit);
      }

      let cursorY = startY;
      blocks.forEach((b) => {
        b.draw(cursorY);
        cursorY += b.height + b.gapAfter;
      });
      ctx.restore();
    }

    return { W, H, metrics };
  }

  Flyeapp.renderer = {
    render,
    getImageZoneMetrics
  };
})(window);
