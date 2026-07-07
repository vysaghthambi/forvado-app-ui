import { createTheme } from '@mui/material/styles'

// Palette translated 1:1 from the Next.js app's globals.css CSS custom properties.
const tokens = {
  bg0: '#09090f',
  bg1: '#0f1018',
  bg2: '#141620',
  bg3: '#1a1d2a',
  card: '#181b28',
  card2: '#1d2035',
  border: '#232638',
  border2: '#2d3050',
  accentClr: '#f5c842',
  blue: '#3d8eff',
  green: '#2ddb7f',
  live: '#ff3f5a',
  orange: '#ff6b35',
  purple: '#a855f7',
  text: '#dee1f2',
  text2: '#9298b8',
  mutedClr: '#5e6280',
}

export const theme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: tokens.bg0,
      paper: tokens.card,
    },
    primary: {
      main: tokens.accentClr,
      contrastText: '#000000',
    },
    secondary: {
      main: tokens.blue,
    },
    success: {
      main: tokens.green,
    },
    error: {
      main: tokens.live,
    },
    warning: {
      main: tokens.orange,
    },
    info: {
      main: tokens.blue,
    },
    text: {
      primary: tokens.text,
      secondary: tokens.text2,
      disabled: tokens.mutedClr,
    },
    divider: tokens.border,
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: 13,
    h1: { fontFamily: "'Rajdhani', sans-serif", letterSpacing: '0.3px' },
    h2: { fontFamily: "'Rajdhani', sans-serif", letterSpacing: '0.3px' },
    h3: { fontFamily: "'Rajdhani', sans-serif", letterSpacing: '0.3px' },
    h4: { fontFamily: "'Rajdhani', sans-serif", letterSpacing: '0.3px' },
    h5: { fontFamily: "'Rajdhani', sans-serif", letterSpacing: '0.3px' },
    h6: { fontFamily: "'Rajdhani', sans-serif", letterSpacing: '0.3px' },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: `1px solid ${tokens.border}`,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.card,
          border: `1px solid ${tokens.border}`,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.border,
        },
      },
    },
  },
})

export { tokens }
