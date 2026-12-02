(function (global) {
  'use strict';

  const Flyeapp = (global.Flyeapp = global.Flyeapp || {});

  let canvas;
  let lastRenderMetrics = null;
  let rafPending = false;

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
      const res = Flyeapp.renderer.render(canvas, Flyeapp.store.state, 1);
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

  function initTopbar() {
    const tplSel = document.getElementById('template-select');
    if (tplSel) {
      tplSel.addEventListener('change', () => {
        Flyeapp.store.applyTemplate(tplSel.value);
        Flyeapp.ui.showToast('Plantilla cargada');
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
        Flyeapp.ui.showToast('Encuadre de fotos restablecido');
      });
    }

    const reportBtn = document.getElementById('btn-report-issue');
    if (reportBtn) {
      reportBtn.addEventListener('click', (ev) => {
        const href = (reportBtn.getAttribute('href') || '').trim();
        if (!href || href === '#') {
          ev.preventDefault();
          Flyeapp.ui.showToast('Agrega la URL de tu formulario de Google en index.html (#btn-report-issue)');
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
          Flyeapp.ui.showToast('Foto agregada: ' + file.name);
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
    if (hint) hint.textContent = `Salida: ${w} × ${h} px (${fmt.name})`;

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
        Flyeapp.ui.showToast('Descargado: ' + baseName + '.' + ext);
      } catch (err) {
        Flyeapp.ui.showToast('No se pudo exportar la imagen: ' + err.message);
      }
    });

    document.getElementById('btn-copy-clipboard').addEventListener('click', async () => {
      if (!navigator.clipboard || !window.ClipboardItem) {
        Flyeapp.ui.showToast('Tu navegador no permite copiar imágenes directo; usa Descargar.');
        return;
      }
      try {
        const out = renderExportCanvas();
        const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        dialog.close();
        Flyeapp.ui.showToast('Flyer copiado al portapapeles (listo para pegar en WhatsApp)');
      } catch (_) {
        Flyeapp.ui.showToast('No se pudo copiar al portapapeles en este modo; usa Descargar.');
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
      Flyeapp.ui.showToast('Estilo guardado: ' + saved.name);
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
      Flyeapp.ui.showToast('Proyecto exportado en .json');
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
          Flyeapp.ui.showToast('Proyecto importado correctamente');
        } catch (_) {
          Flyeapp.ui.showToast('El archivo JSON no es válido');
        }
      };
      reader.readAsText(file);
      importInput.value = '';
    });
  }

  /* ================== Arranque ================== */

  function init() {
    canvas = document.getElementById('flyer-canvas');
    Flyeapp.store.restoreDraft();
    Flyeapp.store.preloadAllImages();

    initTabs();
    initTopbar();
    initCanvasInteractions();
    initExportModal();
    initStylesModal();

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
