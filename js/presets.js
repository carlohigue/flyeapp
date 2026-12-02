(function (global) {
  'use strict';

  const Flyeapp = (global.Flyeapp = global.Flyeapp || {});

  const FORMATS = {
    '4:5': { id: '4:5', name: 'Instagram Post (4:5)', width: 1080, height: 1350 },
    '9:16': { id: '9:16', name: 'Historia / WhatsApp (9:16)', width: 1080, height: 1920 },
    '1:1': { id: '1:1', name: 'Cuadrado / WhatsApp (1:1)', width: 1080, height: 1080 },
    '16:9': { id: '16:9', name: 'Banner Horizontal (16:9)', width: 1920, height: 1080 }
  };

  const PALETTES = [
    {
      id: 'burdeos',
      name: 'Burdeos Sinfónico',
      bg: '#1c010d',
      bgSecondary: '#2d0418',
      textPrimary: '#ffffff',
      textSecondary: '#ebd9e0',
      accent: '#c81e5a',
      tint: '#240210'
    },
    {
      id: 'criolla',
      name: 'Noche Criolla',
      bg: '#140805',
      bgSecondary: '#29120b',
      textPrimary: '#fffaf2',
      textSecondary: '#f2dfd0',
      accent: '#d98a4e',
      tint: '#1e0a05'
    },
    {
      id: 'escenario',
      name: 'Azul Escenario',
      bg: '#081122',
      bgSecondary: '#112240',
      textPrimary: '#f8fafc',
      textSecondary: '#cbd5e1',
      accent: '#3b82f6',
      tint: '#09152b'
    },
    {
      id: 'acustico',
      name: 'Bosque Acústico',
      bg: '#071913',
      bgSecondary: '#0f2f24',
      textPrimary: '#f5fbf8',
      textSecondary: '#cce0d6',
      accent: '#2dd4bf',
      tint: '#071d16'
    },
    {
      id: 'jazz',
      name: 'Púrpura Jazz',
      bg: '#140a24',
      bgSecondary: '#251242',
      textPrimary: '#ffffff',
      textSecondary: '#e2d7f5',
      accent: '#c084fc',
      tint: '#180c2b'
    },
    {
      id: 'danza',
      name: 'Monocromo Danza',
      bg: '#0c0c0f',
      bgSecondary: '#1a1a21',
      textPrimary: '#ffffff',
      textSecondary: '#d4d4dc',
      accent: '#f43f5e',
      tint: '#0a0a0d'
    },
    {
      id: 'terracota',
      name: 'Terracota Folk',
      bg: '#23100a',
      bgSecondary: '#3b1c12',
      textPrimary: '#fff7ed',
      textSecondary: '#f7d8bf',
      accent: '#f97316',
      tint: '#2a120a'
    },
    {
      id: 'marfil',
      name: 'Marfil Claro',
      bg: '#f4efe7',
      bgSecondary: '#e8dfd1',
      textPrimary: '#1a1614',
      textSecondary: '#4a433d',
      accent: '#b45309',
      tint: '#f4efe7'
    }
  ];

  const FONT_PAIRS = {
    editorial: {
      id: 'editorial',
      name: 'Editorial Sans (Contundente)',
      heading: '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      headingWeight: 800,
      body: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      subtitleItalic: true
    },
    serif: {
      id: 'serif',
      name: 'Escenario Serif (Elegante)',
      heading: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
      headingWeight: 600,
      body: '"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif',
      subtitleItalic: false
    },
    display: {
      id: 'display',
      name: 'Impacto Display (Show / Danza)',
      heading: '"Oswald", "Arial Narrow", sans-serif',
      headingWeight: 700,
      body: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      subtitleItalic: false
    },
    classic: {
      id: 'classic',
      name: 'Clásica Moderna (Lírica / Jazz)',
      heading: '"Playfair Display", Georgia, serif',
      headingWeight: 700,
      body: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      subtitleItalic: true
    },
    garamond: {
      id: 'garamond',
      name: 'Garamond (Clásica / Literaria)',
      heading: '"EB Garamond", "Garamond", Georgia, "Times New Roman", serif',
      headingWeight: 600,
      body: '"EB Garamond", "Garamond", Georgia, serif',
      subtitleItalic: true
    }
  };

  const SECTION_LABELS = {
    datetime: 'Fecha y hora',
    title: 'Nombre del evento',
    divider: 'Separador visual',
    subtitle: 'Subtítulo / Temática',
    lineup: 'Artistas / Lineup',
    location: 'Ubicación del evento',
    details: 'Detalles adicionales',
    cta: 'Entradas / Llamado a la acción',
    socials: 'Redes sociales',
    qr: 'Código QR',
    footer: 'Pie / Organizadores y logos'
  };

  function tr(key, fallback) {
    return (Flyeapp.i18n && Flyeapp.i18n.t) ? Flyeapp.i18n.t(key) : fallback;
  }

  function isEnglish() {
    return Boolean(Flyeapp.i18n && Flyeapp.i18n.lang === 'en');
  }

  const PLACEHOLDER_IMAGES = [
    { id: 'orquesta', src: 'assets/placeholders/orquesta.jpg', nameKey: 'phOrquesta', name: 'Ejemplo: Orquesta y Tango' },
    { id: 'ballet', src: 'assets/placeholders/ballet.jpg', nameKey: 'phBallet', name: 'Ejemplo: Ballet Clásico' },
    { id: 'opera', src: 'assets/placeholders/opera.jpg', nameKey: 'phOpera', name: 'Ejemplo: Ópera en Teatro' }
  ];

  function pickRandomPlaceholder(excludeSrcs) {
    const excluded = new Set(excludeSrcs || []);
    const pool = PLACEHOLDER_IMAGES.filter((p) => !excluded.has(p.src));
    const list = pool.length ? pool : PLACEHOLDER_IMAGES;
    const chosen = list[Math.floor(Math.random() * list.length)];
    return {
      id: chosen.id,
      src: chosen.src,
      name: tr(chosen.nameKey, chosen.name)
    };
  }

  function makeImageSlot(overrides) {
    return Object.assign(
      {
        src: null,
        placeholderSrc: null,
        name: '',
        demoKind: null, // fallback procedural mientras carga
        weight: 50,
        zoom: 1,
        panX: 0.5,
        panY: 0.5,
        brightness: 0, // -70 .. +50
        contrast: 100, // 50 .. 160
        saturation: 100 // 0 .. 150
      },
      overrides || {}
    );
  }

  function makePlaceholderSlot(overrides, excludeSrcs) {
    const ph = pickRandomPlaceholder(excludeSrcs);
    return makeImageSlot(
      Object.assign(
        {
          placeholderSrc: ph.src,
          name: ph.name,
          panX: 0.5,
          panY: 0.5
        },
        overrides || {}
      )
    );
  }

  function makeTemplate(templateId) {
    const en = isEnglish();
    if (templateId === 'noche') {
      const ph1 = pickRandomPlaceholder();
      const ph2 = pickRandomPlaceholder([ph1.src]);
      return {
        templateId: 'noche',
        format: '9:16',
        layout: {
          imageRatio: 1, // 100% fondo completo
          imagePosition: 'top',
          fadeEnabled: true,
          fadeHeight: 0.25,
          betweenFadeEnabled: true,
          betweenFadeHeight: 0.24,
          tintColor: '#1e0a05',
          tintOpacity: 0.42,
          vignette: 0.45,
          textAlign: 'center',
          textOffsetY: -0.02,
          textScale: 1,
          sectionGap: 1.05,
          paddingX: 0.085,
          accentBar: false,
          accentBarHeight: 16,
          bgPattern: 'vignette'
        },
        colors: {
          paletteId: 'criolla',
          bg: '#140805',
          bgSecondary: '#29120b',
          textPrimary: '#fffaf2',
          textSecondary: '#f2dfd0',
          accent: '#d98a4e'
        },
        typography: {
          fontPair: 'serif',
          titleUppercase: true,
          titleSize: 1.12,
          textShadow: 0.45
        },
        images: [
          makeImageSlot({ placeholderSrc: ph1.src, demoKind: 'stageWarm', name: ph1.name, weight: 50, panX: 0.5, panY: 0.5, brightness: -18, contrast: 108 }),
          makeImageSlot({ placeholderSrc: ph2.src, demoKind: 'guitarWarm', name: ph2.name, weight: 50, panX: 0.5, panY: 0.5, brightness: -22, contrast: 108 })
        ],
        sectionOrder: ['datetime', 'title', 'divider', 'subtitle', 'location', 'details', 'cta', 'socials', 'lineup', 'qr', 'footer'],
        sections: {
          datetime: { enabled: true, text: en ? 'SAT · DEC 5' : 'SÁB 5 · DIC', style: 'pill' },
          title: { enabled: true, text: en ? 'ACOUSTIC\nLATE NIGHT' : 'TRASNOCHE\nCRIOLLA' },
          divider: { enabled: true, style: 'plus' },
          subtitle: { enabled: true, text: en ? 'OPEN MIC\n& LIVE JAM SESSION' : 'MICRÓFONO ABIERTO\nY GUITARREADA', italic: false, uppercase: true, size: 1.05 },
          lineup: { enabled: false, text: '' },
          location: { enabled: true, text: en ? '2085 ARTS AVENUE' : 'AV. DE LAS ARTES 2085', secondary: '', showPin: true },
          details: { enabled: true, text: en ? '[ Doors open at 8 PM ]' : '[ Apertura de puertas: 20 hs ]' },
          cta: { enabled: true, text: en ? 'Reserve your seat' : 'Reservá tu lugar', style: 'text' },
          socials: { enabled: true, instagram: en ? '@acousticnight' : '@trasnochecriolla', whatsapp: '', tiktok: '', web: '' },
          qr: { enabled: false, src: null, name: '', label: en ? 'Scan for tickets' : 'Escaneá para entradas', size: 150, frame: true },
          footer: { enabled: false, text: '', logos: [], invertLogos: true }
        }
      };
    }

    if (templateId === 'show') {
      return {
        templateId: 'show',
        format: '1:1',
        layout: {
          imageRatio: 0.66, // 2/3 imagen
          imagePosition: 'top',
          fadeEnabled: true,
          fadeHeight: 0.34,
          betweenFadeEnabled: true,
          betweenFadeHeight: 0.22,
          tintColor: '#09152b',
          tintOpacity: 0.22,
          vignette: 0.25,
          textAlign: 'left',
          textOffsetY: 0,
          textScale: 0.96,
          sectionGap: 0.92,
          paddingX: 0.08,
          accentBar: true,
          accentBarHeight: 14,
          bgPattern: 'gradient'
        },
        colors: {
          paletteId: 'escenario',
          bg: '#081122',
          bgSecondary: '#112240',
          textPrimary: '#f8fafc',
          textSecondary: '#cbd5e1',
          accent: '#3b82f6'
        },
        typography: {
          fontPair: 'display',
          titleUppercase: true,
          titleSize: 1.18,
          textShadow: 0.3
        },
        images: [
          makePlaceholderSlot({ demoKind: 'danceBlue', weight: 100, brightness: -10, contrast: 112 })
        ],
        sectionOrder: ['datetime', 'title', 'divider', 'subtitle', 'lineup', 'location', 'details', 'cta', 'socials', 'qr', 'footer'],
        sections: {
          datetime: { enabled: true, text: en ? 'FRIDAY, DECEMBER 18 · 9:30 PM' : 'VIERNES 18 DE DICIEMBRE · 21:30 H', style: 'pill' },
          title: { enabled: true, text: en ? 'LIVE DANCE\n& RHYTHM SESSION' : 'SESIÓN DE DANZA\n& RITMO EN VIVO' },
          divider: { enabled: true, style: 'accent' },
          subtitle: { enabled: true, text: en ? 'An evening of improvisation, percussion & movement' : 'Noche de improvisación, percusión y movimiento', italic: false, uppercase: false, size: 0.95 },
          lineup: { enabled: true, text: en ? 'Live music: Southern Percussion Trio\nGuests: Free Movement Dance Company' : 'Música en vivo: Trío Percusión Sur\nInvitados: Compañía Movimiento Libre' },
          location: { enabled: true, text: en ? 'The Loft Cultural Center' : 'Centro Cultural El Galpón', secondary: en ? 'Main Hall · 4500 Central Ave' : 'Sala Principal · Av. Central 4500', showPin: true },
          details: { enabled: false, text: '' },
          cta: { enabled: true, text: en ? 'Tickets at the door · Limited capacity' : 'Entradas en puerta · Capacidad limitada', style: 'pill' },
          socials: { enabled: true, instagram: en ? '@theloft.live' : '@elgalpon.vivo', whatsapp: en ? '+1 555 019 2834' : '1123456789', tiktok: '', web: '' },
          qr: { enabled: false, src: null, name: '', label: en ? 'Scan for tickets' : 'Escaneá para entradas', size: 150, frame: true },
          footer: { enabled: false, text: '', logos: [], invertLogos: true }
        }
      };
    }

    if (templateId === 'claro') {
      return {
        templateId: 'claro',
        format: '4:5',
        layout: {
          imageRatio: 0.36, // ~1/3 imagen
          imagePosition: 'top',
          fadeEnabled: true,
          fadeHeight: 0.36,
          betweenFadeEnabled: true,
          betweenFadeHeight: 0.2,
          tintColor: '#f4efe7',
          tintOpacity: 0.14,
          vignette: 0,
          textAlign: 'left',
          textOffsetY: 0,
          textScale: 1,
          sectionGap: 1.0,
          paddingX: 0.085,
          accentBar: true,
          accentBarHeight: 16,
          bgPattern: 'solid'
        },
        colors: {
          paletteId: 'marfil',
          bg: '#f4efe7',
          bgSecondary: '#e8dfd1',
          textPrimary: '#1a1614',
          textSecondary: '#4a433d',
          accent: '#b45309'
        },
        typography: {
          fontPair: 'classic',
          titleUppercase: false,
          titleSize: 1.02,
          textShadow: 0
        },
        images: [
          makePlaceholderSlot({ demoKind: 'acousticLight', weight: 100, brightness: 12, contrast: 102, saturation: 85 })
        ],
        sectionOrder: ['title', 'divider', 'subtitle', 'lineup', 'datetime', 'location', 'details', 'cta', 'socials', 'qr', 'footer'],
        sections: {
          title: { enabled: true, text: en ? 'Chamber Vocal\nRecital Series' : 'Ciclo de Canto\nde Cámara' },
          divider: { enabled: true, style: 'accent' },
          subtitle: { enabled: true, text: en ? 'Classical arias and art songs for voice & piano' : 'Arias y canciones clásicas para voz y piano', italic: true, uppercase: false, size: 1.0 },
          lineup: { enabled: true, text: en ? 'Soprano: Maria Callas\nPiano: Frédéric Chopin\nSpecial guest: Fantasia String Quartet' : 'Soprano: Maria Callas\nPiano: Frédéric Chopin\nInvitado especial: Cuarteto de Cuerdas Fantasía' },
          datetime: { enabled: true, text: en ? 'Saturday, December 12 · 6:30 PM' : 'Sábado 12 de diciembre, 18:30 h', style: 'clean' },
          location: { enabled: true, text: en ? 'Golden Hall · House of Music' : 'Salón Dorado · Casa de la Música', secondary: en ? 'General Hall' : 'Sala General', showPin: false },
          details: { enabled: true, text: en ? 'Free admission — first come, first served' : 'Entrada libre y gratuita por orden de llegada' },
          cta: { enabled: false, text: '', style: 'text' },
          socials: { enabled: true, instagram: en ? '@chamberseries' : '@ciclodecamara', whatsapp: '', tiktok: '', web: en ? 'website.com/event' : 'pagina.com/evento' },
          qr: { enabled: false, src: null, name: '', label: en ? 'Scan for more info' : 'Escaneá para más info', size: 150, frame: true },
          footer: { enabled: true, text: en ? 'GRAND AUDITORIUM  ·  Cultural Series' : 'GRAN AUDITORIO  ·  Ciclo Cultural', logos: [], invertLogos: false }
        }
      };
    }

    // Default: 'editorial'
    return {
      templateId: 'editorial',
      format: '4:5',
      layout: {
        imageRatio: 0.5, // 1/2 imagen superior
        imagePosition: 'top',
        fadeEnabled: true,
        fadeHeight: 0.34,
        betweenFadeEnabled: true,
        betweenFadeHeight: 0.22,
        tintColor: '#240210',
        tintOpacity: 0.14,
        vignette: 0.18,
        textAlign: 'left',
        textOffsetY: 0,
        textScale: 1,
        sectionGap: 0.96,
        paddingX: 0.075,
        accentBar: true,
        accentBarHeight: 20,
        bgPattern: 'gradient'
      },
      colors: {
        paletteId: 'burdeos',
        bg: '#1c010d',
        bgSecondary: '#2d0418',
        textPrimary: '#ffffff',
        textSecondary: '#ebd9e0',
        accent: '#c81e5a'
      },
      typography: {
        fontPair: 'editorial',
        titleUppercase: true,
        titleSize: 1.0,
        textShadow: 0.28
      },
      images: [
        makePlaceholderSlot({ demoKind: 'symphony', weight: 100, brightness: -8, contrast: 106 })
      ],
      sectionOrder: ['title', 'divider', 'subtitle', 'lineup', 'datetime', 'location', 'details', 'cta', 'socials', 'qr', 'footer'],
      sections: {
        title: { enabled: true, text: en ? 'EVENT FLYER' : 'FLYER PARA EVENTO' },
        divider: { enabled: true, style: 'line' },
        subtitle: { enabled: true, text: en ? 'Music, singing & arts event' : 'Evento de música, canto y arte', italic: true, uppercase: false, size: 1.0 },
        lineup: {
          enabled: true,
          text: en
            ? 'Guests: Vienna Philharmonic Orchestra, Royal Chamber Choir.\nSoloists: Luciano Pavarotti, Maria Callas.\nConducted by: Wolfgang A. Mozart'
            : 'Invitados: Orquesta Filarmónica de Viena, Coro Real de Cámara.\nSolistas: Luciano Pavarotti, Maria Callas.\nDirección: Wolfgang A. Mozart'
        },
        datetime: { enabled: true, text: en ? 'Sunday, December 11 | 7 PM' : 'Domingo, 11 de diciembre | 19hs', style: 'clean' },
        location: { enabled: true, text: en ? 'Main Auditorium. Second floor' : 'Auditorio Principal. Segundo piso', secondary: en ? 'General Hall' : 'Sala General', showPin: true },
        details: { enabled: true, text: en ? 'Free admission — first come, first served' : 'Entrada libre y gratuita por orden de llegada' },
        cta: { enabled: true, text: en ? 'Reserve your seat' : 'Reservá tu entrada', style: 'pill' },
        socials: {
          enabled: true,
          instagram: en ? '@culturalevent' : '@eventocultural',
          whatsapp: en ? '+1 555 019 2834' : '1123456789',
          tiktok: '@tiktok',
          web: en ? 'website.com/event' : 'pagina.com/evento'
        },
        qr: { enabled: false, src: null, name: '', label: en ? 'Scan for more info' : 'Escaneá para más info', size: 150, frame: true },
        footer: { enabled: true, text: en ? 'GRAND AUDITORIUM  ·  Cultural Series' : 'GRAN AUDITORIO  ·  Ciclo Cultural', logos: [], invertLogos: true }
      }
    };
  }

  Flyeapp.presets = {
    FORMATS,
    PALETTES,
    FONT_PAIRS,
    SECTION_LABELS,
    PLACEHOLDER_IMAGES,
    pickRandomPlaceholder,
    makeImageSlot,
    makePlaceholderSlot,
    makeTemplate
  };
})(window);
