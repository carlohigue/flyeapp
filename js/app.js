(function (global) {
  'use strict';

  const Flyeapp = (global.Flyeapp = global.Flyeapp || {});

  function t(key, vars) {
    return (Flyeapp.i18n && Flyeapp.i18n.t) ? Flyeapp.i18n.t(key, vars) : key;
  }

  function formatName(fmtId) {
    const map = { '4:5': 'fmt45Name', '9:16': 'fmt916Name', '1:1': 'fmt11Name', '16:9': 'fmt169Name' };
    return t(map[fmtId] || 'fmt45Name');
  }

  let canvas;
  let lastRenderMetrics = null;
  let rafPending = false;
  let activeExpressPreview = null;

  const exportOpts = {
    mime: 'image/png',
    quality: 0.92,
    scale: 1
  };

  function scheduleRender() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      if (!canvas) return;
      const stateToRender = activeExpressPreview || Flyeapp.store.state;
      const res = Flyeapp.renderer.render(canvas, stateToRender, 1);
      lastRenderMetrics = res.metrics;
    });
  }

  function slugifyFilename(text) {
    const clean = String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return clean || 'flyer-evento';
  }

  /* ================== Tabs y barra superior ================== */

  function initTabs() {
    const btns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.tab-panel');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        Flyeapp.store.runtime.activeTab = target;
        btns.forEach((b) => {
          const active = b.dataset.tab === target;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        panels.forEach((p) => {
          p.classList.toggle('active', p.id === 'panel-' + target);
        });
      });
    });
  }

  function initLangSwitcher() {
    const switcher = document.getElementById('lang-switcher');
    const toggleBtn = document.getElementById('btn-lang-toggle');
    const menu = document.getElementById('lang-menu');
    if (!switcher || !toggleBtn || !menu) return;

    function closeMenu() {
      menu.hidden = true;
      toggleBtn.setAttribute('aria-expanded', 'false');
    }

    toggleBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      toggleBtn.setAttribute('aria-expanded', String(willOpen));
    });

    menu.querySelectorAll('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.setLang;
        closeMenu();
        if (Flyeapp.i18n && lang !== Flyeapp.i18n.lang) {
          Flyeapp.i18n.setLang(lang);
          Flyeapp.ui.showToast(t('toastLangChanged'));
        }
      });
    });

    document.addEventListener('click', (ev) => {
      if (!menu.hidden && !switcher.contains(ev.target)) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !menu.hidden) {
        closeMenu();
      }
    });
  }

  function initTopbar() {
    const tplSel = document.getElementById('template-select');
    if (tplSel) {
      tplSel.addEventListener('change', () => {
        Flyeapp.store.applyTemplate(tplSel.value);
        Flyeapp.ui.showToast(t('toastTemplateLoaded'));
      });
    }

    document.querySelectorAll('#format-segmented .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fmt = btn.dataset.format;
        Flyeapp.store.update((s) => {
          s.format = fmt;
        }, { rebuildUI: false });
        Flyeapp.ui.syncTopbar();
      });
    });

    const resetBtn = document.getElementById('btn-reset-framing');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        Flyeapp.store.update((s) => {
          s.images.forEach((img) => {
            img.zoom = 1;
            img.panX = 0.5;
            img.panY = 0.5;
          });
        }, { rebuildUI: true });
        Flyeapp.ui.showToast(t('toastFramingReset'));
      });
    }

    const reportBtn = document.getElementById('btn-report-issue');
    if (reportBtn) {
      reportBtn.addEventListener('click', (ev) => {
        const href = (reportBtn.getAttribute('href') || '').trim();
        if (!href || href === '#') {
          ev.preventDefault();
          Flyeapp.ui.showToast(t('toastReportConfig'));
        }
      });
    }
  }

  /* ================== Interacción directa en el Canvas ================== */

  function getCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (ev.clientX - rect.left) * scaleX,
      y: (ev.clientY - rect.top) * scaleY,
      scaleX,
      scaleY
    };
  }

  function findBandAtY(y) {
    if (!lastRenderMetrics || !lastRenderMetrics.bands) return -1;
    for (let i = 0; i < lastRenderMetrics.bands.length; i++) {
      const b = lastRenderMetrics.bands[i];
      if (y >= b.top && y <= b.bottom) return b.index;
    }
    return -1;
  }

  function initCanvasInteractions() {
    let dragging = null;

    canvas.addEventListener('pointerdown', (ev) => {
      const pos = getCanvasCoords(ev);
      const bandIdx = findBandAtY(pos.y);
      if (bandIdx < 0) return;

      const slot = Flyeapp.store.state.images[bandIdx];
      if (!slot) return;

      Flyeapp.store.runtime.activeImageIndex = bandIdx;
      dragging = {
        idx: bandIdx,
        pointerId: ev.pointerId,
        startX: pos.x,
        startY: pos.y,
        origPanX: slot.panX,
        origPanY: slot.panY
      };
      canvas.classList.add('is-dragging');
      canvas.setPointerCapture(ev.pointerId);
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const pos = getCanvasCoords(ev);
      const dx = pos.x - dragging.startX;
      const dy = pos.y - dragging.startY;
      const sensitivity = 1 / (canvas.width * 0.65);

      Flyeapp.store.update((s) => {
        const slot = s.images[dragging.idx];
        if (!slot) return;
        // Arrastrar hacia la derecha mueve la foto a la derecha (disminuye panX)
        slot.panX = Math.max(0, Math.min(1, dragging.origPanX - dx * sensitivity));
        slot.panY = Math.max(0, Math.min(1, dragging.origPanY - dy * sensitivity));
      }, { renderOnly: true });
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = null;
      canvas.classList.remove('is-dragging');
      if (Flyeapp.store.runtime.activeTab === 'images') {
        Flyeapp.ui.renderImagesPanel();
      }
    };

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Rueda del mouse sobre una foto para hacer zoom rápido
    canvas.addEventListener('wheel', (ev) => {
      const pos = getCanvasCoords(ev);
      const bandIdx = findBandAtY(pos.y);
      if (bandIdx < 0) return;
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 0.08 : -0.08;
      Flyeapp.store.runtime.activeImageIndex = bandIdx;
      Flyeapp.store.update((s) => {
        const slot = s.images[bandIdx];
        if (!slot) return;
        slot.zoom = Math.max(1, Math.min(3, Math.round((slot.zoom + delta) * 100) / 100));
      }, { renderOnly: true });

      const zInput = document.getElementById('slot-zoom-' + bandIdx);
      const zBadge = document.getElementById('val-zoom-' + bandIdx);
      const curZoom = Math.round(Flyeapp.store.state.images[bandIdx].zoom * 100);
      if (zInput) zInput.value = curZoom;
      if (zBadge) zBadge.textContent = curZoom + '%';
    }, { passive: false });

    // Arrastrar archivos de imagen desde el escritorio al lienzo
    const frame = document.getElementById('canvas-frame');
    let dragDepth = 0;

    frame.addEventListener('dragenter', (ev) => {
      if (!ev.dataTransfer || !ev.dataTransfer.types.includes('Files')) return;
      ev.preventDefault();
      dragDepth++;
      frame.classList.add('drag-over');
    });

    frame.addEventListener('dragover', (ev) => {
      if (!ev.dataTransfer || !ev.dataTransfer.types.includes('Files')) return;
      ev.preventDefault();
    });

    frame.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) frame.classList.remove('drag-over');
    });

    frame.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dragDepth = 0;
      frame.classList.remove('drag-over');
      const files = Array.from(ev.dataTransfer.files || []).filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;

      files.slice(0, 3).forEach((file, i) => {
        const reader = new FileReader();
        reader.onload = () => {
          Flyeapp.store.update((s) => {
            // Reemplazar un slot de ejemplo si existe, o usar el activo / agregar nuevo
            let targetIdx = s.images.findIndex((sl) => !sl.src);
            if (s.images.length === 0) {
              s.images.push(Flyeapp.presets.makeImageSlot({ weight: 50 }));
              targetIdx = 0;
            } else if (targetIdx === -1) {
              if (files.length === 1) {
                targetIdx = Math.min(Flyeapp.store.runtime.activeImageIndex, s.images.length - 1);
              } else if (s.images.length < 3) {
                s.images.push(Flyeapp.presets.makeImageSlot({ weight: 50 }));
                targetIdx = s.images.length - 1;
              } else {
                targetIdx = i % s.images.length;
              }
            }
            const slot = s.images[targetIdx];
            slot.src = reader.result;
            slot.placeholderSrc = null;
            slot.name = file.name;
            slot.demoKind = null;
            slot.zoom = 1;
            slot.panX = 0.5;
            slot.panY = 0.5;
            Flyeapp.store.runtime.activeImageIndex = targetIdx;
          }, { rebuildUI: true });
          Flyeapp.ui.showToast(t('toastPhotoAdded', { name: file.name }));
        };
        reader.readAsDataURL(file);
      });
    });
  }

  /* ================== Exportación PNG / JPG / WebP ================== */

  function updateExportDialogInfo() {
    const fmt = Flyeapp.presets.FORMATS[Flyeapp.store.state.format] || Flyeapp.presets.FORMATS['4:5'];
    const w = Math.round(fmt.width * exportOpts.scale);
    const h = Math.round(fmt.height * exportOpts.scale);
    const hint = document.getElementById('export-dims-hint');
    if (hint) hint.textContent = t('exportDimsHint', { w, h, name: formatName(fmt.id) });

    const qRow = document.getElementById('export-quality-row');
    if (qRow) qRow.hidden = exportOpts.mime === 'image/png';
  }

  function renderExportCanvas() {
    const outCanvas = document.createElement('canvas');
    Flyeapp.renderer.render(outCanvas, Flyeapp.store.state, exportOpts.scale);
    return outCanvas;
  }

  function initExportModal() {
    const dialog = document.getElementById('export-dialog');
    const openBtn = document.getElementById('btn-export-modal');
    const filenameInput = document.getElementById('export-filename');
    const qualityRange = document.getElementById('export-quality');
    const qualityVal = document.getElementById('export-quality-val');

    openBtn.addEventListener('click', () => {
      const title = Flyeapp.store.state.sections.title.text || 'flyer';
      filenameInput.value = slugifyFilename(title) + '-' + Flyeapp.store.state.format.replace(':', 'x');
      updateExportDialogInfo();
      dialog.showModal();
    });

    // Cerrar al hacer clic en el backdrop
    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) dialog.close();
    });

    document.querySelectorAll('#export-mime-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        exportOpts.mime = btn.dataset.mime;
        document.querySelectorAll('#export-mime-group .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        updateExportDialogInfo();
      });
    });

    document.querySelectorAll('#export-scale-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        exportOpts.scale = parseFloat(btn.dataset.scale) || 1;
        document.querySelectorAll('#export-scale-group .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        updateExportDialogInfo();
      });
    });

    qualityRange.addEventListener('input', () => {
      exportOpts.quality = parseInt(qualityRange.value, 10) / 100;
      qualityVal.textContent = qualityRange.value + '%';
    });

    document.getElementById('btn-do-export').addEventListener('click', () => {
      try {
        const out = renderExportCanvas();
        const ext = exportOpts.mime === 'image/jpeg' ? 'jpg' : exportOpts.mime === 'image/webp' ? 'webp' : 'png';
        const baseName = slugifyFilename(filenameInput.value || 'flyer');
        const dataUrl = out.toDataURL(exportOpts.mime, exportOpts.quality);
        const link = document.createElement('a');
        link.download = baseName + '.' + ext;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        link.remove();
        dialog.close();
        Flyeapp.ui.showToast(t('toastDownloaded', { file: baseName + '.' + ext }));
      } catch (err) {
        Flyeapp.ui.showToast(t('toastExportError', { err: err.message }));
      }
    });

    document.getElementById('btn-copy-clipboard').addEventListener('click', async () => {
      if (!navigator.clipboard || !window.ClipboardItem) {
        Flyeapp.ui.showToast(t('toastClipboardUnsupported'));
        return;
      }
      try {
        const out = renderExportCanvas();
        const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        dialog.close();
        Flyeapp.ui.showToast(t('toastClipboardCopied'));
      } catch (_) {
        Flyeapp.ui.showToast(t('toastClipboardFailed'));
      }
    });
  }

  /* ================== Modal de Mis Estilos y JSON ================== */

  function initStylesModal() {
    const dialog = document.getElementById('styles-dialog');
    const openBtn = document.getElementById('btn-styles-modal');
    const nameInput = document.getElementById('new-style-name');

    openBtn.addEventListener('click', () => {
      Flyeapp.ui.renderSavedStylesList();
      dialog.showModal();
    });

    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) dialog.close();
    });

    document.getElementById('btn-save-style').addEventListener('click', () => {
      const saved = Flyeapp.store.saveCurrentStyle(nameInput.value);
      nameInput.value = '';
      Flyeapp.ui.renderSavedStylesList();
      Flyeapp.ui.showToast(t('toastStyleSaved', { name: saved.name }));
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const json = Flyeapp.store.exportProjectJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = slugifyFilename(Flyeapp.store.state.sections.title.text) + '.flyeapp.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      Flyeapp.ui.showToast(t('toastJsonExported'));
    });

    const importInput = document.getElementById('input-import-json');
    importInput.addEventListener('change', () => {
      const file = importInput.files && importInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Flyeapp.store.importProjectJson(reader.result);
          dialog.close();
          Flyeapp.ui.showToast(t('toastJsonImported'));
        } catch (_) {
          Flyeapp.ui.showToast(t('toastJsonInvalid'));
        }
      };
      reader.readAsText(file);
      importInput.value = '';
    });
  }

  /* ================== Modal de Confirmación reutilizable ================== */

  let confirmCallback = null;

  function initConfirmModal() {
    const dialog = document.getElementById('confirm-dialog');
    const okBtn = document.getElementById('btn-confirm-ok');
    if (!dialog || !okBtn) return;

    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) dialog.close();
    });

    dialog.addEventListener('close', () => {
      confirmCallback = null;
    });

    okBtn.addEventListener('click', () => {
      const fn = confirmCallback;
      confirmCallback = null;
      dialog.close();
      if (typeof fn === 'function') fn();
    });
  }

  function showConfirmModal(opts) {
    const dialog = document.getElementById('confirm-dialog');
    const titleEl = document.getElementById('confirm-title');
    const msgEl = document.getElementById('confirm-message');
    const okBtn = document.getElementById('btn-confirm-ok');
    if (!dialog || !titleEl || !msgEl || !okBtn) {
      if (opts && typeof opts.onConfirm === 'function') opts.onConfirm();
      return;
    }

    titleEl.textContent = opts.title || 'Confirmar acción';
    msgEl.textContent = opts.message || '';
    okBtn.textContent = opts.confirmLabel || 'Confirmar';
    okBtn.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');
    confirmCallback = opts.onConfirm || null;
    dialog.showModal();
  }

  /* ================== Modal de Modo Express ================== */

  function initExpressModal() {
    const dialog = document.getElementById('express-dialog');
    const openBtn = document.getElementById('btn-express-modal');
    const tplGrid = document.getElementById('express-template-grid');
    const palGrid = document.getElementById('express-palette-grid');
    const thumbsEl = document.getElementById('express-images-thumbs');
    const fileInput = document.getElementById('express-file-input');
    const uploadLabel = document.getElementById('express-upload-label');

    if (!dialog || !openBtn) return;

    const fields = {
      title: document.getElementById('exp-title'),
      subtitle: document.getElementById('exp-subtitle'),
      datetime: document.getElementById('exp-datetime'),
      location: document.getElementById('exp-location'),
      lineup: document.getElementById('exp-lineup'),
      details: document.getElementById('exp-details'),
      cta: document.getElementById('exp-cta'),
      ig: document.getElementById('exp-ig'),
      wa: document.getElementById('exp-wa')
    };

    const expressDraft = {
      templateId: 'editorial',
      paletteId: 'burdeos',
      images: [] // Array<{ src, name }>
    };

    const desktopMedia = window.matchMedia('(min-width: 961px)');

    function buildExpressState() {
      const next = Flyeapp.presets.makeTemplate(expressDraft.templateId);
      const baseImgDefaults = next.images[0] || Flyeapp.presets.makeImageSlot();

      // Aplicar paleta elegida
      const pal = Flyeapp.presets.PALETTES.find((p) => p.id === expressDraft.paletteId);
      if (pal) {
        next.colors.paletteId = pal.id;
        next.colors.bg = pal.bg;
        next.colors.bgSecondary = pal.bgSecondary;
        next.colors.textPrimary = pal.textPrimary;
        next.colors.textSecondary = pal.textSecondary;
        next.colors.accent = pal.accent;
        next.layout.tintColor = pal.tint;
      }

      // Si se subieron imágenes, usarlas centradas; si no se subió ninguna, generar flyer sin imagen
      if (expressDraft.images.length > 0) {
        const weight = Math.round(100 / expressDraft.images.length);
        next.images = expressDraft.images.map((img) => Flyeapp.presets.makeImageSlot({
          src: img.src,
          placeholderSrc: null,
          name: img.name,
          demoKind: null,
          weight,
          zoom: 1,
          panX: 0.5,
          panY: 0.5,
          brightness: baseImgDefaults.brightness,
          contrast: baseImgDefaults.contrast,
          saturation: baseImgDefaults.saturation
        }));
      } else {
        next.images = [];
      }

      // Aplicar datos del evento (desactivando secciones vacías para un resultado limpio)
      const titleVal = fields.title.value.trim();
      const subtitleVal = fields.subtitle.value.trim();
      const datetimeVal = fields.datetime.value.trim();
      const locationVal = fields.location.value.trim();
      const lineupVal = fields.lineup.value.trim();
      const detailsVal = fields.details.value.trim();
      const ctaVal = fields.cta.value.trim();
      const igVal = fields.ig.value.trim();
      const waOrWebVal = fields.wa.value.trim();
      const looksLikeWeb = /[a-z0-9-]+\.[a-z]{2,}/i.test(waOrWebVal) || waOrWebVal.startsWith('http');

      next.sections.title.text = titleVal;
      next.sections.title.enabled = Boolean(titleVal);

      next.sections.subtitle.text = subtitleVal;
      next.sections.subtitle.enabled = Boolean(subtitleVal);

      next.sections.divider.enabled = Boolean(titleVal && (subtitleVal || lineupVal));

      next.sections.datetime.text = datetimeVal;
      next.sections.datetime.enabled = Boolean(datetimeVal);

      next.sections.location.text = locationVal;
      next.sections.location.secondary = '';
      next.sections.location.enabled = Boolean(locationVal);

      next.sections.lineup.text = lineupVal;
      next.sections.lineup.enabled = Boolean(lineupVal);

      next.sections.details.text = detailsVal;
      next.sections.details.enabled = Boolean(detailsVal);

      next.sections.cta.text = ctaVal;
      next.sections.cta.enabled = Boolean(ctaVal);

      next.sections.socials.instagram = igVal;
      next.sections.socials.whatsapp = looksLikeWeb ? '' : waOrWebVal;
      next.sections.socials.web = looksLikeWeb ? waOrWebVal : '';
      next.sections.socials.tiktok = '';
      next.sections.socials.enabled = Boolean(igVal || waOrWebVal);

      // Mantener logos del usuario si ya había subido alguno, pero ocultar texto de ejemplo del pie
      const prevFooter = Flyeapp.store.state.sections.footer;
      const hasUserLogos = prevFooter && Array.isArray(prevFooter.logos) && prevFooter.logos.length > 0;
      next.sections.footer.logos = hasUserLogos ? prevFooter.logos.slice() : [];
      next.sections.footer.text = '';
      next.sections.footer.enabled = Boolean(hasUserLogos);

      // Mantener QR del usuario si estaba cargado
      const prevQr = Flyeapp.store.state.sections.qr;
      if (prevQr && prevQr.src && prevQr.enabled) {
        next.sections.qr = Object.assign({}, next.sections.qr, prevQr);
      }

      return next;
    }

    function updateLivePreview() {
      if (!dialog.open || !desktopMedia.matches) return;
      const previewState = buildExpressState();
      previewState.images.forEach((sl) => {
        if (sl.src) Flyeapp.store.preloadImage(sl.src);
      });
      activeExpressPreview = previewState;
      scheduleRender();
    }

    function renderPalettes() {
      palGrid.innerHTML = Flyeapp.presets.PALETTES.map((pal) => {
        const palName = t('pal_' + pal.id);
        return `
        <button type="button" class="palette-chip ${expressDraft.paletteId === pal.id ? 'active' : ''}" data-exp-pal="${pal.id}" title="${palName}" aria-label="${palName}">
          <span class="swatch-stack">
            <span class="swatch-dot" style="background:${pal.bg}"></span>
            <span class="swatch-dot" style="background:${pal.accent}"></span>
            <span class="swatch-dot" style="background:${pal.textPrimary}"></span>
          </span>
        </button>
      `;
      }).join('');

      palGrid.querySelectorAll('[data-exp-pal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          expressDraft.paletteId = btn.dataset.expPal;
          renderPalettes();
          updateLivePreview();
        });
      });
    }

    function syncTemplateButtons() {
      tplGrid.querySelectorAll('[data-tpl]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tpl === expressDraft.templateId);
      });
    }

    function renderThumbs() {
      thumbsEl.innerHTML = expressDraft.images.map((img, idx) => `
        <div class="express-thumb-card">
          <img src="${img.src}" alt="${t('imageN', { n: idx + 1 })}">
          <button type="button" class="express-thumb-remove" data-exp-rm="${idx}" aria-label="${t('removeImageTitle')}" title="${t('removeBtn')}">✕</button>
        </div>
      `).join('');

      thumbsEl.querySelectorAll('[data-exp-rm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.expRm, 10);
          expressDraft.images.splice(idx, 1);
          renderThumbs();
          updateLivePreview();
        });
      });

      const remaining = 3 - expressDraft.images.length;
      uploadLabel.style.display = remaining > 0 ? '' : 'none';
      const span = uploadLabel.querySelector('span');
      if (span) {
        span.textContent = expressDraft.images.length === 0
          ? t('expUploadPrompt')
          : t('expAddAnotherPhoto', { count: expressDraft.images.length });
      }
    }

    function populateFromCurrentState() {
      const s = Flyeapp.store.state;
      expressDraft.templateId = s.templateId || 'editorial';
      expressDraft.paletteId = (s.colors && s.colors.paletteId && s.colors.paletteId !== 'custom')
        ? s.colors.paletteId
        : 'burdeos';
      expressDraft.images = (s.images || [])
        .filter((sl) => Boolean(sl.src))
        .slice(0, 3)
        .map((sl) => ({ src: sl.src, name: sl.name || 'Imagen' }));

      fields.title.value = s.sections.title.enabled ? (s.sections.title.text || '') : '';
      fields.subtitle.value = s.sections.subtitle.enabled ? (s.sections.subtitle.text || '') : '';
      fields.datetime.value = s.sections.datetime.enabled ? (s.sections.datetime.text || '') : '';
      const locMain = s.sections.location.enabled ? (s.sections.location.text || '') : '';
      const locSec = s.sections.location.enabled ? (s.sections.location.secondary || '') : '';
      fields.location.value = locSec ? (locMain + (locMain ? ' · ' : '') + locSec) : locMain;
      fields.lineup.value = s.sections.lineup.enabled ? (s.sections.lineup.text || '') : '';
      fields.details.value = s.sections.details.enabled ? (s.sections.details.text || '') : '';
      fields.cta.value = s.sections.cta.enabled ? (s.sections.cta.text || '') : '';
      fields.ig.value = s.sections.socials.enabled ? (s.sections.socials.instagram || '') : '';
      fields.wa.value = s.sections.socials.enabled
        ? (s.sections.socials.whatsapp || s.sections.socials.web || '')
        : '';

      syncTemplateButtons();
      renderPalettes();
      renderThumbs();
    }

    openBtn.addEventListener('click', () => {
      populateFromCurrentState();
      dialog.showModal();
      updateLivePreview();
    });

    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) dialog.close();
    });

    dialog.addEventListener('close', () => {
      if (activeExpressPreview) {
        activeExpressPreview = null;
        scheduleRender();
      }
    });

    // Vista previa en tiempo real al escribir (solo escritorio)
    Object.values(fields).forEach((el) => {
      el.addEventListener('input', updateLivePreview);
    });

    tplGrid.querySelectorAll('[data-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        expressDraft.templateId = btn.dataset.tpl;
        const tplPreview = Flyeapp.presets.makeTemplate(expressDraft.templateId);
        if (tplPreview.colors && tplPreview.colors.paletteId) {
          expressDraft.paletteId = tplPreview.colors.paletteId;
        }
        syncTemplateButtons();
        renderPalettes();
        updateLivePreview();
      });
    });

    fileInput.addEventListener('change', () => {
      const files = Array.from(fileInput.files || []).filter((f) => f.type.startsWith('image/'));
      const slotsLeft = 3 - expressDraft.images.length;
      files.slice(0, slotsLeft).forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (expressDraft.images.length < 3) {
            expressDraft.images.push({ src: reader.result, name: file.name });
            renderThumbs();
            updateLivePreview();
          }
        };
        reader.readAsDataURL(file);
      });
      fileInput.value = '';
    });

    function hasAnyTextContent() {
      return Object.values(fields).some((el) => el.value.trim().length > 0);
    }

    function applyClearExpress() {
      Object.values(fields).forEach((el) => { el.value = ''; });
      expressDraft.images = [];
      renderThumbs();
      updateLivePreview();
      fields.title.focus();
    }

    function applySampleExpress() {
      const sample = Flyeapp.presets.makeTemplate('editorial').sections;
      fields.title.value = sample.title.text;
      fields.subtitle.value = sample.subtitle.text;
      fields.datetime.value = sample.datetime.text;
      fields.location.value = sample.location.secondary
        ? sample.location.text + ' · ' + sample.location.secondary
        : sample.location.text;
      fields.lineup.value = sample.lineup.text;
      fields.details.value = sample.details.text;
      fields.cta.value = sample.cta.text;
      fields.ig.value = sample.socials.instagram;
      fields.wa.value = sample.socials.whatsapp || sample.socials.web;
      updateLivePreview();
    }

    document.getElementById('btn-express-clear').addEventListener('click', () => {
      if (!hasAnyTextContent() && expressDraft.images.length === 0) {
        fields.title.focus();
        return;
      }
      showConfirmModal({
        title: t('confirmClearTitle'),
        message: t('confirmClearMsg'),
        confirmLabel: t('confirmClearOk'),
        danger: true,
        onConfirm: applyClearExpress
      });
    });

    document.getElementById('btn-express-sample').addEventListener('click', () => {
      if (!hasAnyTextContent()) {
        applySampleExpress();
        return;
      }
      showConfirmModal({
        title: t('confirmSampleTitle'),
        message: t('confirmSampleMsg'),
        confirmLabel: t('confirmSampleOk'),
        danger: false,
        onConfirm: applySampleExpress
      });
    });

    document.getElementById('btn-express-apply').addEventListener('click', () => {
      const next = buildExpressState();
      activeExpressPreview = null;
      Flyeapp.store.replaceState(next);
      dialog.close();
      Flyeapp.ui.showToast(t('toastExpressGenerated'));
    });
  }

  /* ================== Arranque ================== */

  function init() {
    canvas = document.getElementById('flyer-canvas');
    Flyeapp.store.restoreDraft();
    Flyeapp.store.preloadAllImages();

    if (Flyeapp.i18n) {
      Flyeapp.i18n.applyStaticDom();
      Flyeapp.i18n.onChange(() => {
        Flyeapp.ui.renderAllPanels();
        Flyeapp.ui.renderSavedStylesList();
      });
    }

    initTabs();
    initLangSwitcher();
    initTopbar();
    initCanvasInteractions();
    initExportModal();
    initStylesModal();
    initConfirmModal();
    initExpressModal();

    Flyeapp.store.subscribe((_state, meta) => {
      if (meta && meta.rebuildUI) {
        Flyeapp.ui.renderAllPanels();
      }
      scheduleRender();
    });

    Flyeapp.ui.renderAllPanels();
    scheduleRender();

    // Re-renderizar cuando las Google Fonts terminen de cargar
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => scheduleRender());
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
