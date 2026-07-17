"use client";

import { useState } from "react";
import { Box, Dialog, DialogContent, IconButton, Stack, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { palette } from "@/lib/theme";

// Each zone is a set of simple SVG shapes (capsules/circles) — clickable as one group.
// Phrases deliberately read as starters the user completes ("…since yesterday"), and the
// chest phrase avoids the literal words "chest pain" so a click alone doesn't trip the
// regex emergency short-circuit before the user has added any context.
type Shape =
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "rect"; x: number; y: number; w: number; h: number; rx: number }
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number };

type Zone = { id: string; label: string; phrase: string; shapes: Shape[] };

const zones: Zone[] = [
  { id: "head", label: "Head", phrase: "I have a headache", shapes: [{ kind: "circle", cx: 100, cy: 40, r: 26 }] },
  { id: "throat", label: "Throat / neck", phrase: "I have pain in my throat or neck", shapes: [{ kind: "rect", x: 88, y: 66, w: 24, h: 18, rx: 9 }] },
  { id: "chest", label: "Chest", phrase: "I have discomfort in my chest", shapes: [{ kind: "rect", x: 64, y: 84, w: 72, h: 52, rx: 16 }] },
  { id: "abdomen", label: "Stomach / abdomen", phrase: "I have stomach pain", shapes: [{ kind: "rect", x: 68, y: 138, w: 64, h: 44, rx: 14 }] },
  { id: "hip", label: "Hip / pelvis", phrase: "I have pain in my hip or pelvic area", shapes: [{ kind: "rect", x: 66, y: 184, w: 68, h: 32, rx: 14 }] },
  {
    id: "arm",
    label: "Arm / shoulder",
    phrase: "I have pain in my arm",
    shapes: [
      { kind: "rect", x: 34, y: 90, w: 22, h: 106, rx: 11 },
      { kind: "rect", x: 144, y: 90, w: 22, h: 106, rx: 11 },
    ],
  },
  {
    id: "hand",
    label: "Hand / wrist",
    phrase: "I have pain in my hand or wrist",
    shapes: [
      { kind: "circle", cx: 45, cy: 212, r: 12 },
      { kind: "circle", cx: 155, cy: 212, r: 12 },
    ],
  },
  {
    id: "leg",
    label: "Leg / thigh",
    phrase: "I have pain in my leg",
    shapes: [
      { kind: "rect", x: 70, y: 218, w: 26, h: 96, rx: 13 },
      { kind: "rect", x: 104, y: 218, w: 26, h: 96, rx: 13 },
    ],
  },
  {
    id: "knee",
    label: "Knee",
    phrase: "My knee hurts",
    shapes: [
      { kind: "circle", cx: 83, cy: 322, r: 12 },
      { kind: "circle", cx: 117, cy: 322, r: 12 },
    ],
  },
  {
    id: "lowerleg",
    label: "Lower leg / shin",
    phrase: "I have pain in my lower leg",
    shapes: [
      { kind: "rect", x: 72, y: 336, w: 22, h: 64, rx: 11 },
      { kind: "rect", x: 106, y: 336, w: 22, h: 64, rx: 11 },
    ],
  },
  {
    id: "foot",
    label: "Foot / ankle",
    phrase: "I have pain in my foot or ankle",
    shapes: [
      { kind: "ellipse", cx: 81, cy: 410, rx: 16, ry: 9 },
      { kind: "ellipse", cx: 119, cy: 410, rx: 16, ry: 9 },
    ],
  },
];

function renderShape(shape: Shape, index: number) {
  if (shape.kind === "circle") return <circle key={index} className="zone-shape" cx={shape.cx} cy={shape.cy} r={shape.r} />;
  if (shape.kind === "ellipse") return <ellipse key={index} className="zone-shape" cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} />;
  return <rect key={index} className="zone-shape" x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.rx} />;
}

type Props = {
  open: boolean;
  onClose: () => void;
  // Receives the starter phrase for the clicked region; the caller fills the input with it
  // (never auto-sends — same review-before-send rule as voice input).
  onSelect: (phrase: string) => void;
};

export default function BodyMapDialog({ open, onClose, onSelect }: Props) {
  const [hovered, setHovered] = useState<Zone | null>(null);

  function choose(zone: Zone) {
    onSelect(zone.phrase);
    setHovered(null);
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { bgcolor: palette.surface, border: `1px solid ${palette.border}`, backgroundImage: "none" } } }}
    >
      <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", mb: 1 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: "-0.01em" }}>Where does it hurt?</Typography>
            <Typography variant="body2" sx={{ color: palette.inkMuted }}>Tap a body area to start describing your symptom.</Typography>
          </Box>
          <IconButton aria-label="Close body map" onClick={onClose} size="small" sx={{ color: palette.inkMuted }}>
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>

        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <Box
            component="svg"
            viewBox="0 0 200 440"
            sx={{
              width: "100%",
              maxWidth: 260,
              height: "auto",
              "& g": { cursor: "pointer", outline: "none" },
              "& g .zone-shape": {
                fill: "rgba(255,255,255,0.07)",
                stroke: "rgba(255,255,255,0.14)",
                strokeWidth: 1,
                transition: "fill 160ms ease, stroke 160ms ease, filter 160ms ease",
              },
              "& g:hover .zone-shape, & g:focus-visible .zone-shape": {
                fill: "rgba(45,212,191,0.4)",
                stroke: palette.accent,
                filter: "drop-shadow(0 0 6px rgba(45,212,191,0.45))",
              },
            }}
          >
            {zones.map((zone) => (
              <g
                key={zone.id}
                role="button"
                tabIndex={0}
                aria-label={zone.label}
                onClick={() => choose(zone)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") choose(zone); }}
                onMouseEnter={() => setHovered(zone)}
                onMouseLeave={() => setHovered((current) => (current?.id === zone.id ? null : current))}
              >
                {zone.shapes.map((shape, index) => renderShape(shape, index))}
              </g>
            ))}
          </Box>
        </Box>

        <Typography
          variant="body2"
          sx={{ mt: 1.5, textAlign: "center", minHeight: 22, color: hovered ? palette.accent : palette.inkMuted, fontWeight: hovered ? 650 : 400 }}
        >
          {hovered ? hovered.label : "Hover or tap a highlighted area"}
        </Typography>
      </DialogContent>
    </Dialog>
  );
}
