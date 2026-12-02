(function (global) {
  'use strict';

  const Flyeapp = (global.Flyeapp = global.Flyeapp || {});

  const STORAGE_KEY_STYLES = 'flyeapp_saved_styles_v1';
  const STORAGE_KEY_DRAFT = 'flyeapp_last_draft_v1';

  const listeners = new Set();
  const imageCache = new Map(); // src -> HTMLImageElement

  const runtime = {
    state: Flyeapp.presets.makeTemplate('editorial'),
    activeImageIndex: 0,
    openSectionId: 'title',
    activeTab: 'images',
    savedStyles: []
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadSavedStyles() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STYLES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) runtime.savedStyles = parsed;
      }
    } catch (_) {
      runtime.savedStyles = [];
    }
  }

  function persistSavedStyles() {
    try {
      localStorage.setItem(STORAGE_KEY_STYLES, JSON.stringify(runtime.savedStyles));
    } catch (_) {
      // Silencioso si localStorage está bloqueado
    }
  }

  function persistDraft() {
    try {
      // Guardamos todo menos imágenes muy pesadas (> 1.2 MB) para no llenar la cuota de localStorage
      const snapshot = deepClone(runtime.state);
      snapshot.images = snapshot.images.map((img) => {
        if (img.src && img.src.length > 1200000) {
          return Object.assign({}, img, { src: null, name: img.name ? img.name + ' (vuelve a subir)' : '' });
        }
        return img;
      });
      if (snapshot.sections && snapshot.sections.qr && snapshot.sections.qr.src && snapshot.sections.qr.src.length > 600000) {
        snapshot.sections.qr = Object.assign({}, snapshot.sections.qr, { src: null });
      }
      localStorage.setItem(STORAGE_KEY_DRAFT, JSON.stringify(snapshot));
    } catch (_) {
      // Silencioso si se supera cuota
    }
  }

  function restoreDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DRAFT);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.layout && parsed.colors && parsed.sections && Array.isArray(parsed.images)) {
        runtime.state = mergeWithDefaults(parsed);
        preloadAllImages();
        return true;
      }
    } catch (_) {
      return false;
    }
    return false;
  }

  function mergeWithDefaults(candidate) {
    const base = Flyeapp.presets.makeTemplate(candidate.templateId || 'editorial');
    const merged = deepClone(base);
    merged.templateId = candidate.templateId || base.templateId;
    merged.format = Flyeapp.presets.FORMATS[candidate.format] ? candidate.format : base.format;
    merged.layout = Object.assign(merged.layout, candidate.layout || {});
    merged.colors = Object.assign(merged.colors, candidate.colors || {});
    merged.typography = Object.assign(merged.typography, candidate.typography || {});
    if (Array.isArray(candidate.images)) {
      const usedPlaceholders = [];
      merged.images = candidate.images.slice(0, 3).map((slot) => {
        const normalized = Flyeapp.presets.makeImageSlot(slot);
        if (!normalized.src && !normalized.placeholderSrc && normalized.demoKind) {
          const ph = Flyeapp.presets.pickRandomPlaceholder(usedPlaceholders);
          normalized.placeholderSrc = ph.src;
          normalized.name = ph.name;
          usedPlaceholders.push(ph.src);
        }
        return normalized;
      });
    }
    if (Array.isArray(candidate.sectionOrder)) {
      const known = Object.keys(Flyeapp.presets.SECTION_LABELS);
      const filtered = candidate.sectionOrder.filter((id) => known.includes(id));
      known.forEach((id) => {
        if (!filtered.includes(id)) {
          const footerIdx = filtered.indexOf('footer');
          if (footerIdx >= 0 && id !== 'footer') {
            filtered.splice(footerIdx, 0, id);
          } else {
            filtered.push(id);
          }
        }
      });
      merged.sectionOrder = filtered;
    }
    if (candidate.sections) {
      Object.keys(merged.sections).forEach((key) => {
        if (candidate.sections[key]) {
          merged.sections[key] = Object.assign(merged.sections[key], candidate.sections[key]);
        }
      });
    }
    return merged;
  }

  function preloadImage(src) {
    if (!src) return;
    if (imageCache.has(src)) return;
    const img = new Image();
    img.onload = () => {
      imageCache.set(src, img);
      notify({ renderOnly: true });
    };
    img.onerror = () => {
      imageCache.delete(src);
    };
    img.src = src;
  }

  function preloadAllImages() {
    runtime.state.images.forEach((slot) => {
      if (slot.src) preloadImage(slot.src);
      else if (slot.placeholderSrc) preloadImage(slot.placeholderSrc);
    });
    const logos = runtime.state.sections.footer && runtime.state.sections.footer.logos;
    if (Array.isArray(logos)) {
      logos.forEach((logo) => {
        if (logo && logo.src) preloadImage(logo.src);
      });
    }
    if (runtime.state.sections.qr && runtime.state.sections.qr.src) {
      preloadImage(runtime.state.sections.qr.src);
    }
  }

  function getLoadedImage(src) {
    if (!src) return null;
    const cached = imageCache.get(src);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      return cached;
    }
    preloadImage(src);
    return null;
  }

  let draftTimer = null;
  function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(persistDraft, 450);
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function notify(meta) {
    const info = meta || {};
    listeners.forEach((fn) => fn(runtime.state, info));
    if (!info.skipSave) {
      scheduleDraftSave();
    }
  }

  function update(mutator, meta) {
    mutator(runtime.state);
    preloadAllImages();
    notify(meta);
  }

  function applyTemplate(templateId) {
    runtime.state = Flyeapp.presets.makeTemplate(templateId);
    runtime.activeImageIndex = 0;
    preloadAllImages();
    notify({ rebuildUI: true });
  }

  function replaceState(nextState) {
    runtime.state = mergeWithDefaults(nextState);
    runtime.activeImageIndex = 0;
    preloadAllImages();
    notify({ rebuildUI: true });
  }

  function applyPalette(paletteId) {
    const pal = Flyeapp.presets.PALETTES.find((p) => p.id === paletteId);
    if (!pal) return;
    update((s) => {
      s.colors.paletteId = pal.id;
      s.colors.bg = pal.bg;
      s.colors.bgSecondary = pal.bgSecondary;
      s.colors.textPrimary = pal.textPrimary;
      s.colors.textSecondary = pal.textSecondary;
      s.colors.accent = pal.accent;
      s.layout.tintColor = pal.tint;
    }, { rebuildUI: true });
  }

  function saveCurrentStyle(name) {
    const cleanName = (name || '').trim() || 'Mi estilo';
    const s = runtime.state;
    const styleObj = {
      id: 'style_' + Date.now(),
      name: cleanName,
      createdAt: Date.now(),
      format: s.format,
      layout: deepClone(s.layout),
      colors: deepClone(s.colors),
      typography: deepClone(s.typography),
      sectionOrder: deepClone(s.sectionOrder),
      sectionStyles: {
        datetimeStyle: s.sections.datetime.style,
        dividerStyle: s.sections.divider.style,
        subtitleItalic: s.sections.subtitle.italic,
        subtitleUppercase: s.sections.subtitle.uppercase,
        locationPin: s.sections.location.showPin,
        ctaStyle: s.sections.cta.style,
        footerInvert: s.sections.footer.invertLogos
      }
    };
    runtime.savedStyles.unshift(styleObj);
    persistSavedStyles();
    return styleObj;
  }

  function applySavedStyle(styleId) {
    const found = runtime.savedStyles.find((st) => st.id === styleId);
    if (!found) return false;
    update((s) => {
      if (found.format && Flyeapp.presets.FORMATS[found.format]) {
        s.format = found.format;
      }
      s.layout = Object.assign(s.layout, deepClone(found.layout));
      s.colors = Object.assign(s.colors, deepClone(found.colors));
      s.typography = Object.assign(s.typography, deepClone(found.typography));
      if (Array.isArray(found.sectionOrder)) {
        s.sectionOrder = deepClone(found.sectionOrder);
      }
      if (found.sectionStyles) {
        s.sections.datetime.style = found.sectionStyles.datetimeStyle || s.sections.datetime.style;
        s.sections.divider.style = found.sectionStyles.dividerStyle || s.sections.divider.style;
        s.sections.subtitle.italic = Boolean(found.sectionStyles.subtitleItalic);
        s.sections.subtitle.uppercase = Boolean(found.sectionStyles.subtitleUppercase);
        s.sections.location.showPin = Boolean(found.sectionStyles.locationPin);
        s.sections.cta.style = found.sectionStyles.ctaStyle || s.sections.cta.style;
        s.sections.footer.invertLogos = Boolean(found.sectionStyles.footerInvert);
      }
    }, { rebuildUI: true });
    return true;
  }

  function deleteSavedStyle(styleId) {
    runtime.savedStyles = runtime.savedStyles.filter((st) => st.id !== styleId);
    persistSavedStyles();
  }

  function importProjectJson(text) {
    const parsed = JSON.parse(text);
    runtime.state = mergeWithDefaults(parsed);
    runtime.activeImageIndex = 0;
    preloadAllImages();
    notify({ rebuildUI: true });
  }

  function exportProjectJson() {
    return JSON.stringify(runtime.state, null, 2);
  }

  loadSavedStyles();

  Flyeapp.store = {
    get state() {
      return runtime.state;
    },
    runtime,
    subscribe,
    notify,
    update,
    applyTemplate,
    replaceState,
    applyPalette,
    getLoadedImage,
    preloadImage,
    preloadAllImages,
    restoreDraft,
    saveCurrentStyle,
    applySavedStyle,
    deleteSavedStyle,
    importProjectJson,
    exportProjectJson
  };
})(window);
