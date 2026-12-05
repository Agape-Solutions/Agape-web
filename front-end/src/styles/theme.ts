export const themeTokens = {
  colors: {
    deepBlushPink: '#eb6295',
    watermelonPink: '#fb6f92',
    carnationPink: '#fd9bc3',
    wetAsphaltBlue: '#34495e',
    dynastyGreen: '#009688',
    emeraldGreen: '#5cdb95',
    inkStrong: '#111822',
    creamCanvas: '#f6f5ec',
    surface: '#ffffff',
    error: '#b31942',
    warning: '#8a4b08',
    success: '#00796b',
  },
  breakpoints: {
    mobile: 360,
    tablet: 768,
    desktop: 1024,
    wide: 1440,
  },
  typography: {
    fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    h1SizePx: 32,
    h1Weight: 700,
    h1LineHeight: 1.2,
  },
} as const;
