import { createTheme } from "@mui/material/styles";

// "Dark cinematic premium": near-black green canvas with an ambient teal glow (set in
// globals.css), luminous mint accent, soft elevated surfaces. All the motion drama is
// spent on the verdict reveal; the rest of the UI stays calm so that moment lands.
export const palette = {
  canvas: "#0a1210",
  surface: "#121d19",
  surfaceRaised: "#182722",
  border: "rgba(255,255,255,0.09)",
  borderBright: "rgba(45,212,191,0.35)",
  ink: "#eef5f2",
  inkMuted: "#9fb3ac",
  accent: "#2dd4bf",
  accentDeep: "#0d9488",
  onAccent: "#04211c",
};

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: palette.accent, contrastText: palette.onAccent },
    background: { default: palette.canvas, paper: palette.surface },
    text: { primary: palette.ink, secondary: palette.inkMuted },
    divider: palette.border,
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: "var(--font-body), Arial, sans-serif",
    h3: { fontWeight: 700, letterSpacing: "-0.02em" },
    h6: { fontWeight: 650 },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
  },
});
