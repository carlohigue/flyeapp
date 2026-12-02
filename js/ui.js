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

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readFileAsDataURL(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(reader.result, file.name);
    reader.readAsDataURL(file);
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('visible'), 2500);
  }

  /* ================== PANEL 1: IMÁGENES Y DEGRADADOS ================== */

  function renderImagesPanel() {
    const container = document.getElementById('panel-images');
    const state = Flyeapp.store.state;
    const rt = Flyeapp.store.runtime;
    const layout = state.layout;
    const ratioPct = Math.round(layout.imageRatio * 100);
    const activeIdx = Math.min(rt.activeImageIndex, Math.max(0, state.images.length - 1));
    rt.activeImageIndex = activeIdx;

    const presets = [
      { label: '1/3', val: 0.33 },
      { label: '1/2', val: 0.5 },
      { label: '2/3', val: 0.66 },
      { label: '100%', val: 1 }
    ];

    const isRatioNear = (target) => Math.abs(layout.imageRatio - target) < 0.025;

    let html = '';

    // 1. Proporción de imágenes
    html += `
      <div class="group-card">
        <div class="group-header">
          <h3 class="group-title">${esc(t('imgRatioTitle'))}</h3>
          <span class="value-badge" id="badge-img-ratio">${ratioPct}%</span>
        </div>

        <div class="segmented segmented-full" id="ratio-presets">
          ${presets.map((p) => `<button type="button" class="seg-btn ${isRatioNear(p.val) ? 'active' : ''}" data-ratio="${p.val}">${p.label}</button>`).join('')}
        </div>

        <div class="field">
          <input type="range" id="range-img-ratio" min="20" max="100" value="${ratioPct}">
        </div>

        <div class="field-row">
          <span class="field-label">${esc(t('imgPlacement'))}</span>
          <div class="segmented" id="img-pos-group">
            <button type="button" class="seg-btn ${layout.imagePosition !== 'bottom' ? 'active' : ''}" data-pos="top" ${ratioPct >= 99 ? 'disabled' : ''}>${esc(t('posTop'))}</button>
            <button type="button" class="seg-btn ${layout.imagePosition === 'bottom' ? 'active' : ''}" data-pos="bottom" ${ratioPct >= 99 ? 'disabled' : ''}>${esc(t('posBottom'))}</button>
          </div>
        </div>
      </div>
    `;

    // 2. Lista de imágenes (0 a 3)
    html += `<div class="group-card">
      <div class="group-header">
        <h3 class="group-title">${esc(t('photosTitle', { count: state.images.length }))}</h3>
        ${state.images.length < 3 ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-add-image">${esc(t('addPhoto'))}</button>` : ''}
      </div>`;

    if (state.images.length === 0) {
      html += `
        <label class="upload-zone" for="file-slot-empty">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          <span>${esc(t('noPhotosPrompt'))}</span>
        </label>
        <input type="file" id="file-slot-empty" accept="image/*" hidden>
      `;
    }

    state.images.forEach((slot, idx) => {
      const isOpen = idx === activeIdx;
      const previewSrc = slot.src || slot.placeholderSrc;
      const thumbHtml = previewSrc
        ? `<img src="${previewSrc}" alt="${esc(t('imageN', { n: idx + 1 }))}">`
        : `<div class="slot-thumb slot-thumb-demo" style="border:none;width:100%;height:100%">EJ.</div>`;
      const subtitle = slot.src
        ? (slot.name || t('imgLoaded'))
        : (slot.name ? slot.name + t('imgExampleSuffix') : t('imgExampleFallback'));

      html += `
        <div class="image-slot-card ${isOpen ? 'active-slot' : ''}" data-slot-idx="${idx}">
          <div class="image-slot-head" data-action="select-slot" data-idx="${idx}">
            <div class="slot-thumb">${thumbHtml}</div>
            <div class="slot-info">
              <div class="slot-title">${esc(t('imageN', { n: idx + 1 }))}</div>
              <div class="slot-sub">${esc(subtitle)}</div>
            </div>
            <div class="slot-actions">
              ${state.images.length > 1 ? `
                <button type="button" class="icon-btn" data-action="move-img-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="${esc(t('moveUp'))}">↑</button>
                <button type="button" class="icon-btn" data-action="move-img-down" data-idx="${idx}" ${idx === state.images.length - 1 ? 'disabled' : ''} title="${esc(t('moveDown'))}">↓</button>
              ` : ''}
              <button type="button" class="icon-btn btn-danger-ghost" data-action="remove-img" data-idx="${idx}" title="${esc(t('removeImageTitle'))}">✕</button>
            </div>
          </div>
          ${isOpen ? `
            <div class="image-slot-body">
              <div class="field-row">
                <label class="upload-zone" for="file-slot-${idx}" style="flex:1">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <span>${esc(slot.src ? t('changePhoto') : t('uploadPhoto'))}</span>
                </label>
                <button type="button" class="btn btn-ghost btn-sm" data-action="remove-img" data-idx="${idx}" title="${esc(t('removeThisImageTitle'))}">${esc(t('removeBtn'))}</button>
              </div>
              <input type="file" id="file-slot-${idx}" data-file-slot="${idx}" accept="image/*" hidden>

              <div class="field">
                <div class="field-row">
                  <label for="slot-zoom-${idx}">${esc(t('cropZoom'))}</label>
                  <span class="value-badge" id="val-zoom-${idx}">${Math.round(slot.zoom * 100)}%</span>
                </div>
                <input type="range" id="slot-zoom-${idx}" data-slot-prop="zoom" data-idx="${idx}" min="100" max="300" value="${Math.round(slot.zoom * 100)}">
              </div>

              <div class="field-grid-2">
                <div class="field">
                  <div class="field-row">
                    <label for="slot-panx-${idx}">${esc(t('panX'))}</label>
                    <span class="value-badge" id="val-panx-${idx}">${Math.round(slot.panX * 100)}%</span>
                  </div>
                  <input type="range" id="slot-panx-${idx}" data-slot-prop="panX" data-idx="${idx}" min="0" max="100" value="${Math.round(slot.panX * 100)}">
                </div>
                <div class="field">
                  <div class="field-row">
                    <label for="slot-pany-${idx}">${esc(t('panY'))}</label>
                    <span class="value-badge" id="val-pany-${idx}">${Math.round(slot.panY * 100)}%</span>
                  </div>
                  <input type="range" id="slot-pany-${idx}" data-slot-prop="panY" data-idx="${idx}" min="0" max="100" value="${Math.round(slot.panY * 100)}">
                </div>
              </div>

              <div class="field">
                <div class="field-row">
                  <label for="slot-bright-${idx}">${esc(t('brightness'))}</label>
                  <span class="value-badge" id="val-bright-${idx}">${slot.brightness > 0 ? '+' : ''}${slot.brightness}%</span>
                </div>
                <input type="range" id="slot-bright-${idx}" data-slot-prop="brightness" data-idx="${idx}" min="-70" max="50" value="${slot.brightness}">
              </div>

              <div class="field-grid-2">
                <div class="field">
                  <div class="field-row">
                    <label for="slot-contrast-${idx}">${esc(t('contrast'))}</label>
                    <span class="value-badge" id="val-contrast-${idx}">${slot.contrast}%</span>
                  </div>
                  <input type="range" id="slot-contrast-${idx}" data-slot-prop="contrast" data-idx="${idx}" min="50" max="160" value="${slot.contrast}">
                </div>
                <div class="field">
                  <div class="field-row">
                    <label for="slot-sat-${idx}">${esc(t('saturation'))}</label>
                    <span class="value-badge" id="val-sat-${idx}">${slot.saturation}%</span>
                  </div>
                  <input type="range" id="slot-sat-${idx}" data-slot-prop="saturation" data-idx="${idx}" min="0" max="150" value="${slot.saturation}">
                </div>
              </div>

              ${state.images.length > 1 ? `
                <div class="field">
                  <div class="field-row">
                    <label for="slot-weight-${idx}">${esc(t('relativeSpace'))}</label>
                    <span class="value-badge" id="val-weight-${idx}">${slot.weight}</span>
                  </div>
                  <input type="range" id="slot-weight-${idx}" data-slot-prop="weight" data-idx="${idx}" min="15" max="85" value="${slot.weight}">
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      `;
    });

    html += `</div>`;

    // 3. Degradados y tinte de fondo
    html += `
      <div class="group-card">
        <h3 class="group-title">${esc(t('transitionTitle'))}</h3>

        <div class="field-row">
          <label class="toggle">
            <input type="checkbox" id="chk-fade-bg" ${layout.fadeEnabled ? 'checked' : ''}>
            <span>${esc(ratioPct >= 99 ? t('fadeLegibility') : t('fadePhotoBg'))}</span>
          </label>
          <span class="value-badge" id="badge-fade-h">${Math.round(layout.fadeHeight * 100)}%</span>
        </div>
        <input type="range" id="range-fade-h" min="0" max="65" value="${Math.round(layout.fadeHeight * 100)}" ${layout.fadeEnabled ? '' : 'disabled'}>

        ${state.images.length > 1 ? `
          <div class="field-row" style="margin-top:4px">
            <label class="toggle">
              <input type="checkbox" id="chk-fade-between" ${layout.betweenFadeEnabled ? 'checked' : ''}>
              <span>${esc(t('fadeBetween'))}</span>
            </label>
            <span class="value-badge" id="badge-fade-between">${Math.round(layout.betweenFadeHeight * 100)}%</span>
          </div>
          <input type="range" id="range-fade-between" min="0" max="42" value="${Math.round(layout.betweenFadeHeight * 100)}" ${layout.betweenFadeEnabled ? '' : 'disabled'}>
        ` : ''}

        <div class="field" style="margin-top:4px">
          <div class="field-row">
            <label for="range-tint-op">${esc(t('tintLabel'))}</label>
            <span class="value-badge" id="badge-tint-op">${Math.round(layout.tintOpacity * 100)}%</span>
          </div>
          <div class="field-row">
            <input type="color" id="color-tint" value="${esc(layout.tintColor || state.colors.bg)}" style="width:34px;height:26px;border:none;background:none;cursor:pointer;padding:0">
            <input type="range" id="range-tint-op" min="0" max="85" value="${Math.round(layout.tintOpacity * 100)}">
          </div>
        </div>

        <div class="field">
          <div class="field-row">
            <label for="range-vignette">${esc(t('vignetteLabel'))}</label>
            <span class="value-badge" id="badge-vignette">${Math.round(layout.vignette * 100)}%</span>
          </div>
          <input type="range" id="range-vignette" min="0" max="80" value="${Math.round(layout.vignette * 100)}">
        </div>
      </div>
    `;

    container.innerHTML = html;
    bindImagesEvents(container);
  }

  function bindImagesEvents(container) {
    const store = Flyeapp.store;

    // Presets 1/3, 1/2, 2/3, 100%
    container.querySelectorAll('#ratio-presets .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = parseFloat(btn.dataset.ratio);
        store.update((s) => {
          s.layout.imageRatio = val;
        }, { rebuildUI: true });
      });
    });

    const ratioRange = container.querySelector('#range-img-ratio');
    if (ratioRange) {
      ratioRange.addEventListener('input', () => {
        const pct = parseInt(ratioRange.value, 10);
        const badge = container.querySelector('#badge-img-ratio');
        if (badge) badge.textContent = pct + '%';
        store.update((s) => {
          s.layout.imageRatio = pct / 100;
        }, { renderOnly: true });
      });
      ratioRange.addEventListener('change', () => renderImagesPanel());
    }

    container.querySelectorAll('#img-pos-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        store.update((s) => {
          s.layout.imagePosition = btn.dataset.pos;
        }, { rebuildUI: true });
      });
    });

    const btnAdd = container.querySelector('#btn-add-image');
    if (btnAdd) {
      btnAdd.addEventListener('click', () => {
        store.update((s) => {
          if (s.images.length >= 3) return;
          const demos = ['symphony', 'guitarWarm', 'stageWarm'];
          const nextDemo = demos[s.images.length % demos.length];
          const used = s.images.map((sl) => sl.placeholderSrc).filter(Boolean);
          s.images.push(Flyeapp.presets.makePlaceholderSlot({
            demoKind: nextDemo,
            weight: 50,
            brightness: -14
          }, used));
          Flyeapp.store.runtime.activeImageIndex = s.images.length - 1;
        }, { rebuildUI: true });
      });
    }

    // Selección / reordenar / quitar slot
    container.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = el.dataset.action;
        const idx = parseInt(el.dataset.idx, 10);
        if (action === 'select-slot') {
          Flyeapp.store.runtime.activeImageIndex = idx;
          renderImagesPanel();
        } else if (action === 'move-img-up' && idx > 0) {
          store.update((s) => {
            const tmp = s.images[idx - 1];
            s.images[idx - 1] = s.images[idx];
            s.images[idx] = tmp;
            Flyeapp.store.runtime.activeImageIndex = idx - 1;
          }, { rebuildUI: true });
        } else if (action === 'move-img-down' && idx < store.state.images.length - 1) {
          store.update((s) => {
            const tmp = s.images[idx + 1];
            s.images[idx + 1] = s.images[idx];
            s.images[idx] = tmp;
            Flyeapp.store.runtime.activeImageIndex = idx + 1;
          }, { rebuildUI: true });
        } else if (action === 'remove-img') {
          store.update((s) => {
            s.images.splice(idx, 1);
            Flyeapp.store.runtime.activeImageIndex = Math.max(0, Math.min(Flyeapp.store.runtime.activeImageIndex, s.images.length - 1));
          }, { rebuildUI: true });
          showToast(t('toastPhotoRemoved'));
        }
      });
    });

    // Subir foto cuando no hay ninguna
    const emptyInput = container.querySelector('#file-slot-empty');
    if (emptyInput) {
      emptyInput.addEventListener('change', () => {
        const file = emptyInput.files && emptyInput.files[0];
        if (!file) return;
        readFileAsDataURL(file, (dataUrl, fileName) => {
          store.update((s) => {
            s.images.push(Flyeapp.presets.makeImageSlot({
              src: dataUrl,
              name: fileName,
              demoKind: null,
              weight: 50
            }));
            Flyeapp.store.runtime.activeImageIndex = s.images.length - 1;
          }, { rebuildUI: true });
          showToast(t('toastPhotoLoaded', { name: fileName }));
        });
      });
    }

    // Subir foto en slot
    container.querySelectorAll('input[data-file-slot]').forEach((input) => {
      input.addEventListener('change', () => {
        const idx = parseInt(input.dataset.fileSlot, 10);
        const file = input.files && input.files[0];
        if (!file) return;
        readFileAsDataURL(file, (dataUrl, fileName) => {
          store.update((s) => {
            const slot = s.images[idx];
            if (!slot) return;
            slot.src = dataUrl;
            slot.placeholderSrc = null;
            slot.name = fileName;
            slot.demoKind = null;
            slot.zoom = 1;
            slot.panX = 0.5;
            slot.panY = 0.5;
          }, { rebuildUI: true });
          showToast(t('toastPhotoLoaded', { name: fileName }));
        });
      });
    });

    // Sliders por slot
    container.querySelectorAll('input[data-slot-prop]').forEach((input) => {
      input.addEventListener('input', () => {
        const idx = parseInt(input.dataset.idx, 10);
        const prop = input.dataset.slotProp;
        const raw = parseFloat(input.value);
        store.update((s) => {
          const slot = s.images[idx];
          if (!slot) return;
          if (prop === 'zoom') {
            slot.zoom = raw / 100;
            const b = container.querySelector('#val-zoom-' + idx);
            if (b) b.textContent = Math.round(raw) + '%';
          } else if (prop === 'panX') {
            slot.panX = raw / 100;
            const b = container.querySelector('#val-panx-' + idx);
            if (b) b.textContent = Math.round(raw) + '%';
          } else if (prop === 'panY') {
            slot.panY = raw / 100;
            const b = container.querySelector('#val-pany-' + idx);
            if (b) b.textContent = Math.round(raw) + '%';
          } else if (prop === 'brightness') {
            slot.brightness = Math.round(raw);
            const b = container.querySelector('#val-bright-' + idx);
            if (b) b.textContent = (raw > 0 ? '+' : '') + Math.round(raw) + '%';
          } else if (prop === 'contrast') {
            slot.contrast = Math.round(raw);
            const b = container.querySelector('#val-contrast-' + idx);
            if (b) b.textContent = Math.round(raw) + '%';
          } else if (prop === 'saturation') {
            slot.saturation = Math.round(raw);
            const b = container.querySelector('#val-sat-' + idx);
            if (b) b.textContent = Math.round(raw) + '%';
          } else if (prop === 'weight') {
            slot.weight = Math.round(raw);
            const b = container.querySelector('#val-weight-' + idx);
            if (b) b.textContent = Math.round(raw);
          }
        }, { renderOnly: true });
      });
    });

    // Degradados y tinte
    const chkFadeBg = container.querySelector('#chk-fade-bg');
    if (chkFadeBg) {
      chkFadeBg.addEventListener('change', () => {
        store.update((s) => {
          s.layout.fadeEnabled = chkFadeBg.checked;
        }, { rebuildUI: true });
      });
    }

    const rangeFadeH = container.querySelector('#range-fade-h');
    if (rangeFadeH) {
      rangeFadeH.addEventListener('input', () => {
        const pct = parseInt(rangeFadeH.value, 10);
        const b = container.querySelector('#badge-fade-h');
        if (b) b.textContent = pct + '%';
        store.update((s) => {
          s.layout.fadeHeight = pct / 100;
        }, { renderOnly: true });
      });
    }

    const chkFadeBetween = container.querySelector('#chk-fade-between');
    if (chkFadeBetween) {
      chkFadeBetween.addEventListener('change', () => {
        store.update((s) => {
          s.layout.betweenFadeEnabled = chkFadeBetween.checked;
        }, { rebuildUI: true });
      });
    }

    const rangeFadeBetween = container.querySelector('#range-fade-between');
    if (rangeFadeBetween) {
      rangeFadeBetween.addEventListener('input', () => {
        const pct = parseInt(rangeFadeBetween.value, 10);
        const b = container.querySelector('#badge-fade-between');
        if (b) b.textContent = pct + '%';
        store.update((s) => {
          s.layout.betweenFadeHeight = pct / 100;
        }, { renderOnly: true });
      });
    }

    const colorTint = container.querySelector('#color-tint');
    if (colorTint) {
      colorTint.addEventListener('input', () => {
        store.update((s) => {
          s.layout.tintColor = colorTint.value;
        }, { renderOnly: true });
      });
    }

    const rangeTint = container.querySelector('#range-tint-op');
    if (rangeTint) {
      rangeTint.addEventListener('input', () => {
        const pct = parseInt(rangeTint.value, 10);
        const b = container.querySelector('#badge-tint-op');
        if (b) b.textContent = pct + '%';
        store.update((s) => {
          s.layout.tintOpacity = pct / 100;
        }, { renderOnly: true });
      });
    }

    const rangeVig = container.querySelector('#range-vignette');
    if (rangeVig) {
      rangeVig.addEventListener('input', () => {
        const pct = parseInt(rangeVig.value, 10);
        const b = container.querySelector('#badge-vignette');
        if (b) b.textContent = pct + '%';
        store.update((s) => {
          s.layout.vignette = pct / 100;
        }, { renderOnly: true });
      });
    }
  }

  /* ================== PANEL 2: SECCIONES MODULARES ================== */

  function getSectionPreview(id, sec) {
    if (!sec) return '';
    if (id === 'divider') {
      const names = { line: t('divLine'), plus: t('divPlus'), accent: t('divAccent'), none: t('divHidden') };
      return names[sec.style] || '';
    }
    if (id === 'socials') {
      return [sec.instagram, sec.whatsapp, sec.tiktok, sec.web].filter(Boolean).join(' · ');
    }
    if (id === 'qr') {
      return sec.src ? (sec.label || sec.name || t('qrLoadedPreview')) : t('qrEmptyPreview');
    }
    if (id === 'footer') {
      const logosCount = (sec.logos || []).length;
      return (logosCount ? t('logosCount', { n: logosCount }) : '') + (sec.text || '');
    }
    return String(sec.text || '').replace(/\s+/g, ' ').trim();
  }

  function buildSectionFieldsHtml(id, sec) {
    if (id === 'title') {
      return `
        <div class="field">
          <label for="sec-title-text">${esc(t('titleFieldLabel'))}</label>
          <textarea id="sec-title-text" class="textarea" rows="3" data-sec="title" data-prop="text" placeholder="${esc(t('titlePlaceholder'))}">${esc(sec.text)}</textarea>
        </div>
      `;
    }

    if (id === 'datetime') {
      return `
        <div class="field">
          <label for="sec-datetime-text">${esc(t('datetimeFieldLabel'))}</label>
          <input type="text" id="sec-datetime-text" class="input" data-sec="datetime" data-prop="text" value="${esc(sec.text)}" placeholder="${esc(t('datetimePlaceholder'))}">
        </div>
        <div class="field-row">
          <span class="field-label">${esc(t('visualStyleLabel'))}</span>
          <div class="segmented" data-sec-seg="datetime" data-prop="style">
            <button type="button" class="seg-btn ${sec.style !== 'pill' ? 'active' : ''}" data-val="clean">${esc(t('styleText'))}</button>
            <button type="button" class="seg-btn ${sec.style === 'pill' ? 'active' : ''}" data-val="pill">${esc(t('stylePill'))}</button>
          </div>
        </div>
      `;
    }

    if (id === 'divider') {
      return `
        <div class="field">
          <span class="field-label">${esc(t('dividerTypeLabel'))}</span>
          <div class="segmented segmented-full" data-sec-seg="divider" data-prop="style">
            <button type="button" class="seg-btn ${sec.style === 'line' ? 'active' : ''}" data-val="line">${esc(t('divLine'))}</button>
            <button type="button" class="seg-btn ${sec.style === 'accent' ? 'active' : ''}" data-val="accent">${esc(t('divAccent'))}</button>
            <button type="button" class="seg-btn ${sec.style === 'plus' ? 'active' : ''}" data-val="plus">${esc(t('divPlus'))}</button>
          </div>
        </div>
      `;
    }

    if (id === 'subtitle') {
      return `
        <div class="field">
          <label for="sec-subtitle-text">${esc(t('subtitleFieldLabel'))}</label>
          <textarea id="sec-subtitle-text" class="textarea" rows="2" data-sec="subtitle" data-prop="text" placeholder="${esc(t('subtitlePlaceholder'))}">${esc(sec.text)}</textarea>
        </div>
        <div class="field-row">
          <label class="toggle">
            <input type="checkbox" data-sec-chk="subtitle" data-prop="italic" ${sec.italic ? 'checked' : ''}>
            <span>${esc(t('italicLabel'))}</span>
          </label>
          <label class="toggle">
            <input type="checkbox" data-sec-chk="subtitle" data-prop="uppercase" ${sec.uppercase ? 'checked' : ''}>
            <span>${esc(t('uppercaseLabel'))}</span>
          </label>
        </div>
      `;
    }

    if (id === 'lineup') {
      return `
        <div class="field">
          <label for="sec-lineup-text">${esc(t('lineupFieldLabel'))}</label>
          <textarea id="sec-lineup-text" class="textarea" rows="4" data-sec="lineup" data-prop="text" placeholder="${esc(t('lineupPlaceholder'))}">${esc(sec.text)}</textarea>
          <p class="hint">${t('lineupHintHtml')}</p>
        </div>
      `;
    }

    if (id === 'location') {
      return `
        <div class="field">
          <label for="sec-loc-text">${esc(t('locationFieldLabel'))}</label>
          <input type="text" id="sec-loc-text" class="input" data-sec="location" data-prop="text" value="${esc(sec.text)}" placeholder="${esc(t('locationPlaceholder'))}">
        </div>
        <div class="field">
          <label for="sec-loc-sec">${esc(t('locationSecLabel'))}</label>
          <input type="text" id="sec-loc-sec" class="input" data-sec="location" data-prop="secondary" value="${esc(sec.secondary)}" placeholder="${esc(t('locationSecPlaceholder'))}">
        </div>
        <label class="toggle">
          <input type="checkbox" data-sec-chk="location" data-prop="showPin" ${sec.showPin ? 'checked' : ''}>
          <span>${esc(t('showPinLabel'))}</span>
        </label>
      `;
    }

    if (id === 'details') {
      return `
        <div class="field">
          <label for="sec-details-text">${esc(t('detailsFieldLabel'))}</label>
          <textarea id="sec-details-text" class="textarea" rows="2" data-sec="details" data-prop="text" placeholder="${esc(t('detailsPlaceholder'))}">${esc(sec.text)}</textarea>
        </div>
      `;
    }

    if (id === 'cta') {
      return `
        <div class="field">
          <label for="sec-cta-text">${esc(t('ctaFieldLabel'))}</label>
          <input type="text" id="sec-cta-text" class="input" data-sec="cta" data-prop="text" value="${esc(sec.text)}" placeholder="${esc(t('ctaPlaceholder'))}">
        </div>
        <div class="field-row">
          <span class="field-label">${esc(t('styleLabel'))}</span>
          <div class="segmented" data-sec-seg="cta" data-prop="style">
            <button type="button" class="seg-btn ${sec.style !== 'pill' ? 'active' : ''}" data-val="text">${esc(t('styleText'))}</button>
            <button type="button" class="seg-btn ${sec.style === 'pill' ? 'active' : ''}" data-val="pill">${esc(t('styleCtaPill'))}</button>
          </div>
        </div>
      `;
    }

    if (id === 'socials') {
      return `
        <div class="field-grid-2">
          <div class="field">
            <label for="sec-soc-ig">Instagram</label>
            <input type="text" id="sec-soc-ig" class="input" data-sec="socials" data-prop="instagram" value="${esc(sec.instagram)}" placeholder="${esc(t('igPlaceholder'))}">
          </div>
          <div class="field">
            <label for="sec-soc-wa">WhatsApp</label>
            <input type="text" id="sec-soc-wa" class="input" data-sec="socials" data-prop="whatsapp" value="${esc(sec.whatsapp)}" placeholder="${esc(t('waPlaceholder'))}">
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label for="sec-soc-tt">TikTok</label>
            <input type="text" id="sec-soc-tt" class="input" data-sec="socials" data-prop="tiktok" value="${esc(sec.tiktok)}" placeholder="${esc(t('ttPlaceholder'))}">
          </div>
          <div class="field">
            <label for="sec-soc-web">${esc(t('webLinkLabel'))}</label>
            <input type="text" id="sec-soc-web" class="input" data-sec="socials" data-prop="web" value="${esc(sec.web)}" placeholder="${esc(t('webPlaceholder'))}">
          </div>
        </div>
      `;
    }

    if (id === 'qr') {
      const qrSize = Math.round(Number(sec.size) || 150);
      return `
        <div class="field">
          <span class="field-label">${esc(t('qrImageFieldLabel'))}</span>
          <div class="qr-preview-row">
            ${sec.src ? `<img class="qr-preview-thumb" src="${sec.src}" alt="QR">` : ''}
            <label class="upload-zone" for="input-qr-image" style="flex:1">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>${esc(sec.src ? t('qrChangeBtn') : t('qrUploadBtn'))}</span>
            </label>
            ${sec.src ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-remove-qr" title="${esc(t('removeBtn'))}">${esc(t('removeBtn'))}</button>` : ''}
          </div>
          <input type="file" id="input-qr-image" accept="image/*" hidden>
        </div>
        <div class="field">
          <label for="sec-qr-label">${esc(t('qrLabelField'))}</label>
          <input type="text" id="sec-qr-label" class="input" data-sec="qr" data-prop="label" value="${esc(sec.label)}" placeholder="${esc(t('qrLabelPlaceholder'))}">
        </div>
        <div class="field">
          <div class="field-row">
            <label for="range-qr-size">${esc(t('qrSizeLabel'))}</label>
            <span class="value-badge" id="badge-qr-size">${qrSize} px</span>
          </div>
          <input type="range" id="range-qr-size" min="90" max="280" value="${qrSize}">
        </div>
        <label class="toggle">
          <input type="checkbox" data-sec-chk="qr" data-prop="frame" ${sec.frame !== false ? 'checked' : ''}>
          <span>${esc(t('qrFrameToggle'))}</span>
        </label>
      `;
    }

    if (id === 'footer') {
      const logos = sec.logos || [];
      return `
        <div class="field">
          <label for="sec-footer-text">${esc(t('footerTextLabel'))}</label>
          <input type="text" id="sec-footer-text" class="input" data-sec="footer" data-prop="text" value="${esc(sec.text)}" placeholder="${esc(t('footerPlaceholder'))}">
        </div>
        <div class="field">
          <span class="field-label">${esc(t('footerLogosLabel'))}</span>
          <div class="logo-row" style="flex-wrap:wrap">
            ${logos.map((l, i) => `
              <div class="logo-chip">
                <img src="${l.src}" alt="Logo ${i + 1}">
                <button type="button" class="icon-btn btn-danger-ghost" data-remove-logo="${i}" title="${esc(t('removeLogoTitle'))}">✕</button>
              </div>
            `).join('')}
            ${logos.length < 2 ? `
              <label class="btn btn-ghost btn-sm" for="input-footer-logo">${esc(t('uploadLogoBtn'))}</label>
              <input type="file" id="input-footer-logo" accept="image/*" hidden>
            ` : ''}
          </div>
        </div>
        ${logos.length > 0 ? `
          <label class="toggle">
            <input type="checkbox" data-sec-chk="footer" data-prop="invertLogos" ${sec.invertLogos ? 'checked' : ''}>
            <span>${esc(t('adaptLogosToggle'))}</span>
          </label>
        ` : ''}
      `;
    }

    return '';
  }

  function renderContentPanel() {
    const container = document.getElementById('panel-content');
    const state = Flyeapp.store.state;
    const rt = Flyeapp.store.runtime;
    const order = state.sectionOrder;

    let html = `<p class="hint">${esc(t('sectionsIntro'))}</p>`;

    order.forEach((id, idx) => {
      const sec = state.sections[id];
      if (!sec) return;
      const isOpen = rt.openSectionId === id;
      const label = t('sec_' + id);
      const preview = getSectionPreview(id, sec);
      const isFooter = id === 'footer';

      html += `
        <div class="section-item ${isOpen ? 'is-open' : ''} ${sec.enabled ? '' : 'is-disabled'}" data-section-card="${id}">
          <div class="section-head">
            <label class="toggle" title="${esc(t('toggleSectionTitle', { label }))}">
              <input type="checkbox" data-toggle-section="${id}" ${sec.enabled ? 'checked' : ''}>
            </label>
            <button type="button" class="section-title-btn" data-open-section="${id}">
              <span>${esc(label)}</span>
              ${!isOpen && preview ? `<span class="section-preview">${esc(preview)}</span>` : ''}
            </button>
            ${!isFooter ? `
              <button type="button" class="icon-btn" data-move-sec="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="${esc(t('moveSecUp'))}">↑</button>
              <button type="button" class="icon-btn" data-move-sec="down" data-idx="${idx}" ${idx >= order.length - 1 || order[idx + 1] === 'footer' ? 'disabled' : ''} title="${esc(t('moveSecDown'))}">↓</button>
            ` : ''}
          </div>
          ${isOpen ? `<div class="section-body">${buildSectionFieldsHtml(id, sec)}</div>` : ''}
        </div>
      `;
    });

    container.innerHTML = html;
    bindContentEvents(container);
  }

  function bindContentEvents(container) {
    const store = Flyeapp.store;

    container.querySelectorAll('[data-toggle-section]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const id = chk.dataset.toggleSection;
        store.update((s) => {
          s.sections[id].enabled = chk.checked;
          if (chk.checked) store.runtime.openSectionId = id;
        }, { rebuildUI: true });
      });
    });

    container.querySelectorAll('[data-open-section]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.openSection;
        store.runtime.openSectionId = store.runtime.openSectionId === id ? null : id;
        renderContentPanel();
      });
    });

    container.querySelectorAll('[data-move-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.moveSec;
        const idx = parseInt(btn.dataset.idx, 10);
        store.update((s) => {
          const target = dir === 'up' ? idx - 1 : idx + 1;
          if (target < 0 || target >= s.sectionOrder.length) return;
          if (s.sectionOrder[target] === 'footer') return;
          const tmp = s.sectionOrder[target];
          s.sectionOrder[target] = s.sectionOrder[idx];
          s.sectionOrder[idx] = tmp;
        }, { rebuildUI: true });
      });
    });

    // Inputs de texto y textarea (renderOnly para no perder foco al escribir)
    container.querySelectorAll('[data-sec][data-prop]').forEach((input) => {
      input.addEventListener('input', () => {
        const secId = input.dataset.sec;
        const prop = input.dataset.prop;
        store.update((s) => {
          s.sections[secId][prop] = input.value;
        }, { renderOnly: true });
      });
    });

    container.querySelectorAll('[data-sec-chk]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const secId = chk.dataset.secChk;
        const prop = chk.dataset.prop;
        store.update((s) => {
          s.sections[secId][prop] = chk.checked;
        }, { renderOnly: true });
      });
    });

    container.querySelectorAll('[data-sec-seg]').forEach((group) => {
      const secId = group.dataset.secSeg;
      const prop = group.dataset.prop;
      group.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          store.update((s) => {
            s.sections[secId][prop] = btn.dataset.val;
          }, { rebuildUI: true });
        });
      });
    });

    const qrInput = container.querySelector('#input-qr-image');
    if (qrInput) {
      qrInput.addEventListener('change', () => {
        const file = qrInput.files && qrInput.files[0];
        if (!file) return;
        readFileAsDataURL(file, (dataUrl, name) => {
          store.update((s) => {
            s.sections.qr.src = dataUrl;
            s.sections.qr.name = name;
            s.sections.qr.enabled = true;
          }, { rebuildUI: true });
          showToast(t('toastQrLoaded'));
        });
      });
    }

    const qrRemove = container.querySelector('#btn-remove-qr');
    if (qrRemove) {
      qrRemove.addEventListener('click', () => {
        store.update((s) => {
          s.sections.qr.src = null;
          s.sections.qr.name = '';
        }, { rebuildUI: true });
        showToast(t('toastQrRemoved'));
      });
    }

    const qrSizeRange = container.querySelector('#range-qr-size');
    if (qrSizeRange) {
      qrSizeRange.addEventListener('input', () => {
        const px = parseInt(qrSizeRange.value, 10);
        const b = container.querySelector('#badge-qr-size');
        if (b) b.textContent = px + ' px';
        store.update((s) => {
          s.sections.qr.size = px;
        }, { renderOnly: true });
      });
    }

    const logoInput = container.querySelector('#input-footer-logo');
    if (logoInput) {
      logoInput.addEventListener('change', () => {
        const file = logoInput.files && logoInput.files[0];
        if (!file) return;
        readFileAsDataURL(file, (dataUrl, name) => {
          store.update((s) => {
            s.sections.footer.logos = s.sections.footer.logos || [];
            if (s.sections.footer.logos.length < 2) {
              s.sections.footer.logos.push({ src: dataUrl, name });
              s.sections.footer.enabled = true;
            }
          }, { rebuildUI: true });
        });
      });
    }

    container.querySelectorAll('[data-remove-logo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.removeLogo, 10);
        store.update((s) => {
          s.sections.footer.logos.splice(idx, 1);
        }, { rebuildUI: true });
      });
    });
  }

  /* ================== PANEL 3: COLORES, FUENTES Y COMPOSICIÓN ================== */

  function renderStylePanel() {
    const container = document.getElementById('panel-style');
    const state = Flyeapp.store.state;
    const { colors, typography, layout } = state;

    let html = `
      <div class="group-card">
        <h3 class="group-title">${esc(t('palettesTitle'))}</h3>
        <div class="palette-grid">
          ${Flyeapp.presets.PALETTES.map((pal) => `
            <button type="button" class="palette-chip ${colors.paletteId === pal.id ? 'active' : ''}" data-palette="${pal.id}">
              <span class="swatch-stack">
                <span class="swatch-dot" style="background:${pal.bg}"></span>
                <span class="swatch-dot" style="background:${pal.accent}"></span>
                <span class="swatch-dot" style="background:${pal.textPrimary}"></span>
              </span>
              <span>${esc(t('pal_' + pal.id))}</span>
            </button>
          `).join('')}
        </div>

        <div class="color-pickers-grid">
          <label class="color-field">
            <input type="color" data-color-key="bg" value="${esc(colors.bg)}">
            <div class="color-field-meta"><span>${esc(t('colorBg'))}</span><code>${esc(colors.bg)}</code></div>
          </label>
          <label class="color-field">
            <input type="color" data-color-key="accent" value="${esc(colors.accent)}">
            <div class="color-field-meta"><span>${esc(t('colorAccent'))}</span><code>${esc(colors.accent)}</code></div>
          </label>
          <label class="color-field">
            <input type="color" data-color-key="textPrimary" value="${esc(colors.textPrimary)}">
            <div class="color-field-meta"><span>${esc(t('colorPrimary'))}</span><code>${esc(colors.textPrimary)}</code></div>
          </label>
          <label class="color-field">
            <input type="color" data-color-key="textSecondary" value="${esc(colors.textSecondary)}">
            <div class="color-field-meta"><span>${esc(t('colorSecondary'))}</span><code>${esc(colors.textSecondary)}</code></div>
          </label>
        </div>

        <div class="field">
          <span class="field-label">${esc(t('bgFinishLabel'))}</span>
          <div class="segmented segmented-full" id="bg-pattern-group">
            <button type="button" class="seg-btn ${layout.bgPattern === 'solid' ? 'active' : ''}" data-pattern="solid">${esc(t('bgSolid'))}</button>
            <button type="button" class="seg-btn ${layout.bgPattern === 'gradient' ? 'active' : ''}" data-pattern="gradient">${esc(t('bgGradient'))}</button>
            <button type="button" class="seg-btn ${layout.bgPattern === 'vignette' ? 'active' : ''}" data-pattern="vignette">${esc(t('bgVignette'))}</button>
            <button type="button" class="seg-btn ${layout.bgPattern === 'grain' ? 'active' : ''}" data-pattern="grain">${esc(t('bgGrain'))}</button>
          </div>
        </div>

        <div class="field-row">
          <label class="toggle">
            <input type="checkbox" id="chk-accent-bar" ${layout.accentBar ? 'checked' : ''}>
            <span>${esc(t('accentBarToggle'))}</span>
          </label>
          <span class="value-badge" id="badge-bar-h">${layout.accentBarHeight || 16} px</span>
        </div>
        ${layout.accentBar ? `<input type="range" id="range-bar-h" min="6" max="36" value="${layout.accentBarHeight || 16}">` : ''}
      </div>

      <div class="group-card">
        <h3 class="group-title">${esc(t('typoAlignTitle'))}</h3>

        <div class="field">
          <label for="select-font-pair">${esc(t('fontFamilyLabel'))}</label>
          <select id="select-font-pair" class="select">
            ${Object.values(Flyeapp.presets.FONT_PAIRS).map((fp) => `
              <option value="${fp.id}" ${typography.fontPair === fp.id ? 'selected' : ''}>${esc(t('font_' + fp.id))}</option>
            `).join('')}
          </select>
        </div>

        <div class="field-row">
          <span class="field-label">${esc(t('textAlignLabel'))}</span>
          <div class="segmented" id="align-group">
            <button type="button" class="seg-btn ${layout.textAlign !== 'center' ? 'active' : ''}" data-align="left">${esc(t('alignLeft'))}</button>
            <button type="button" class="seg-btn ${layout.textAlign === 'center' ? 'active' : ''}" data-align="center">${esc(t('alignCenter'))}</button>
          </div>
        </div>

        <label class="toggle">
          <input type="checkbox" id="chk-title-upper" ${typography.titleUppercase ? 'checked' : ''}>
          <span>${esc(t('titleUpperToggle'))}</span>
        </label>

        <div class="field">
          <div class="field-row">
            <label for="range-title-size">${esc(t('titleSizeLabel'))}</label>
            <span class="value-badge" id="badge-title-size">${Math.round(typography.titleSize * 100)}%</span>
          </div>
          <input type="range" id="range-title-size" min="65" max="150" value="${Math.round(typography.titleSize * 100)}">
        </div>

        <div class="field">
          <div class="field-row">
            <label for="range-text-scale">${esc(t('textScaleLabel'))}</label>
            <span class="value-badge" id="badge-text-scale">${Math.round(layout.textScale * 100)}%</span>
          </div>
          <input type="range" id="range-text-scale" min="75" max="130" value="${Math.round(layout.textScale * 100)}">
        </div>

        <div class="field">
          <div class="field-row">
            <label for="range-text-offset">${esc(t('textOffsetLabel'))}</label>
            <span class="value-badge" id="badge-text-offset">${Math.round(layout.textOffsetY * 100)}%</span>
          </div>
          <input type="range" id="range-text-offset" min="-28" max="28" value="${Math.round(layout.textOffsetY * 100)}">
        </div>

        <div class="field">
          <div class="field-row">
            <label for="range-sec-gap">${esc(t('sectionGapLabel'))}</label>
            <span class="value-badge" id="badge-sec-gap">${Math.round(layout.sectionGap * 100)}%</span>
          </div>
          <input type="range" id="range-sec-gap" min="55" max="160" value="${Math.round(layout.sectionGap * 100)}">
        </div>

        <div class="field">
          <div class="field-row">
            <label for="range-text-shadow">${esc(t('textShadowLabel'))}</label>
            <span class="value-badge" id="badge-text-shadow">${Math.round(typography.textShadow * 100)}%</span>
          </div>
          <input type="range" id="range-text-shadow" min="0" max="100" value="${Math.round(typography.textShadow * 100)}">
        </div>
      </div>
    `;

    container.innerHTML = html;
    bindStyleEvents(container);
  }

  function bindStyleEvents(container) {
    const store = Flyeapp.store;

    container.querySelectorAll('[data-palette]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.applyPalette(btn.dataset.palette);
      });
    });

    container.querySelectorAll('input[data-color-key]').forEach((input) => {
      input.addEventListener('input', () => {
        const key = input.dataset.colorKey;
        const codeEl = input.parentElement.querySelector('code');
        if (codeEl) codeEl.textContent = input.value;
        store.update((s) => {
          s.colors[key] = input.value;
          s.colors.paletteId = 'custom';
          if (key === 'bg') {
            s.colors.bgSecondary = input.value;
          }
        }, { renderOnly: true });
      });
    });

    container.querySelectorAll('#bg-pattern-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.update((s) => {
          s.layout.bgPattern = btn.dataset.pattern;
        }, { rebuildUI: true });
      });
    });

    const chkBar = container.querySelector('#chk-accent-bar');
    if (chkBar) {
      chkBar.addEventListener('change', () => {
        store.update((s) => {
          s.layout.accentBar = chkBar.checked;
        }, { rebuildUI: true });
      });
    }

    const rangeBar = container.querySelector('#range-bar-h');
    if (rangeBar) {
      rangeBar.addEventListener('input', () => {
        const px = parseInt(rangeBar.value, 10);
        const b = container.querySelector('#badge-bar-h');
        if (b) b.textContent = px + ' px';
        store.update((s) => {
          s.layout.accentBarHeight = px;
        }, { renderOnly: true });
      });
    }

    const fontSel = container.querySelector('#select-font-pair');
    if (fontSel) {
      fontSel.addEventListener('change', () => {
        store.update((s) => {
          s.typography.fontPair = fontSel.value;
        }, { renderOnly: true });
      });
    }

    container.querySelectorAll('#align-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.update((s) => {
          s.layout.textAlign = btn.dataset.align;
        }, { rebuildUI: true });
      });
    });

    const chkUpper = container.querySelector('#chk-title-upper');
    if (chkUpper) {
      chkUpper.addEventListener('change', () => {
        store.update((s) => {
          s.typography.titleUppercase = chkUpper.checked;
        }, { renderOnly: true });
      });
    }

    const bindSlider = (sel, badgeSel, setter, suffix) => {
      const el = container.querySelector(sel);
      if (!el) return;
      el.addEventListener('input', () => {
        const v = parseInt(el.value, 10);
        const b = container.querySelector(badgeSel);
        if (b) b.textContent = v + (suffix || '%');
        store.update((s) => setter(s, v), { renderOnly: true });
      });
    };

    bindSlider('#range-title-size', '#badge-title-size', (s, v) => { s.typography.titleSize = v / 100; });
    bindSlider('#range-text-scale', '#badge-text-scale', (s, v) => { s.layout.textScale = v / 100; });
    bindSlider('#range-text-offset', '#badge-text-offset', (s, v) => { s.layout.textOffsetY = v / 100; });
    bindSlider('#range-sec-gap', '#badge-sec-gap', (s, v) => { s.layout.sectionGap = v / 100; });
    bindSlider('#range-text-shadow', '#badge-text-shadow', (s, v) => { s.typography.textShadow = v / 100; });
  }

  /* ================== LISTA DE ESTILOS GUARDADOS ================== */

  function renderSavedStylesList() {
    const list = document.getElementById('saved-styles-list');
    if (!list) return;
    const styles = Flyeapp.store.runtime.savedStyles;
    if (!styles.length) {
      list.innerHTML = `<p class="hint">${esc(t('noSavedStyles'))}</p>`;
      return;
    }
    list.innerHTML = styles.map((st) => `
      <div class="saved-style-row">
        <div class="saved-style-meta">
          <span class="swatch-stack">
            <span class="swatch-dot" style="background:${esc(st.colors.bg)}"></span>
            <span class="swatch-dot" style="background:${esc(st.colors.accent)}"></span>
            <span class="swatch-dot" style="background:${esc(st.colors.textPrimary)}"></span>
          </span>
          <span class="saved-style-name">${esc(st.name)}</span>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-ghost btn-sm" data-apply-style="${esc(st.id)}">${esc(t('applyBtn'))}</button>
          <button type="button" class="icon-btn btn-danger-ghost" data-delete-style="${esc(st.id)}" title="${esc(t('deleteTitle'))}">✕</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('[data-apply-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Flyeapp.store.applySavedStyle(btn.dataset.applyStyle);
        showToast(t('toastStyleApplied'));
        document.getElementById('styles-dialog').close();
      });
    });

    list.querySelectorAll('[data-delete-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Flyeapp.store.deleteSavedStyle(btn.dataset.deleteStyle);
        renderSavedStylesList();
      });
    });
  }

  function syncTopbar() {
    const state = Flyeapp.store.state;
    const tplSel = document.getElementById('template-select');
    if (tplSel && state.templateId) {
      tplSel.value = state.templateId;
    }
    document.querySelectorAll('#format-segmented .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.format === state.format);
    });
    const fmt = Flyeapp.presets.FORMATS[state.format] || Flyeapp.presets.FORMATS['4:5'];
    const meta = document.getElementById('stage-meta');
    if (meta) {
      meta.textContent = `${fmt.width} × ${fmt.height} px · ${formatName(fmt.id)}`;
    }
  }

  function renderAllPanels() {
    syncTopbar();
    renderImagesPanel();
    renderContentPanel();
    renderStylePanel();
  }

  Flyeapp.ui = {
    renderAllPanels,
    renderImagesPanel,
    renderContentPanel,
    renderStylePanel,
    renderSavedStylesList,
    syncTopbar,
    showToast
  };
})(window);
