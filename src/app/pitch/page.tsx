"use client";

import { useCallback, useEffect, useState } from "react";
import { Box, Chip, IconButton, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import HealthAndSafetyRoundedIcon from "@mui/icons-material/HealthAndSafetyRounded";
import { palette } from "@/lib/theme";

// The pitch deck, shipped as part of the app itself — publicly accessible at /pitch on the
// same Vercel deployment, no external slides host needed. Arrow keys / buttons to navigate.

type Slide = { eyebrow: string; title: string; points?: string[]; footer?: string; image?: string; imageAlt?: string };

const slides: Slide[] = [
  {
    eyebrow: "NamasteDev Hackathon 2026 — solo build",
    title: "TriageAI — an AI health assistant that tells you how serious your symptoms are, and which doctor to see.",
    points: [
      "Describe any health symptom in plain language — a rash, chest pain, a week-old cough",
      "Get a clear answer: how urgent it is, the right specialist, and real doctors near you",
      "Live at triage-ai-ochre.vercel.app",
    ],
    image: "/pitch/landing.png",
    imageAlt: "TriageAI landing page",
  },
  {
    eyebrow: "The problem",
    title: "“Is this serious?” is the health decision people get wrong most",
    points: [
      "Wrong in both directions: ER visits for colds, heart attacks slept on overnight",
      "Search results terrify, general chatbots ramble — neither ends in a decision",
      "Especially costly where specialist access means long trips and lost wages",
    ],
    image: "/pitch/chat.png",
    imageAlt: "Symptom conversation with clarifying questions",
  },
  {
    eyebrow: "The solution",
    title: "A conversation that always ends in a decision",
    points: [
      "Describe symptoms by typing, speaking, or tapping a body map",
      "Focused follow-up questions — then a structured verdict: urgency, specialist, red flags, next step",
      "Real nearby doctors for that speciality, sorted by distance, with a printable summary for the clinic",
    ],
    image: "/pitch/verdict.png",
    imageAlt: "Structured verdict card with urgency, specialist, and guidance",
  },
  {
    eyebrow: "Safety by design",
    title: "Three independent layers, enforced in code",
    points: [
      "Instant local red-flag net — “chest pain” escalates to 112 before any API is called",
      "Minimum 3 / maximum 10 questions, counted server-side with corrective retries — no snap verdicts, no endless loops",
      "The streamed reply and the verdict card come from the same text — they can never disagree",
    ],
    image: "/pitch/emergency.png",
    imageAlt: "Instant emergency escalation card",
  },
  {
    eyebrow: "Under the hood",
    title: "Streaming + structure, without the tradeoff",
    points: [
      "Call 1 streams a plain-text reply token-by-token (Groq, gpt-oss-120b)",
      "Call 2 classifies that exact text into a Zod-validated verdict JSON",
      "Google Places (New) for distance-ranked doctors · Web Speech API for voice · print-to-PDF report with zero PDF libraries",
    ],
    image: "/pitch/doctors.png",
    imageAlt: "Nearby hospitals sorted by distance",
  },
  {
    eyebrow: "Next.js 16 · TypeScript · MUI · Groq · Google Places · Vercel",
    title: "Try it now",
    points: [
      "Live app: triage-ai-ochre.vercel.app",
      "Code: github.com/VaibhawKr744/triage-ai",
      "Built solo in 5 days — every feature in this deck is live today",
    ],
    footer: "TriageAI provides care-navigation guidance, not a medical diagnosis.",
    image: "/pitch/bodymap.png",
    imageAlt: "Body map symptom picker",
  },
];

export default function PitchDeck() {
  const [index, setIndex] = useState(0);

  const go = useCallback((delta: number) => {
    setIndex((current) => Math.min(slides.length - 1, Math.max(0, current + delta)));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === " " || event.key === "Enter") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const slide = slides[index];

  return (
    <Box
      sx={{
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        color: palette.ink,
        background: `radial-gradient(ellipse 900px 500px at 15% -10%, rgba(45,212,191,0.13) 0%, transparent 60%), ${palette.canvas}`,
        fontFamily: "var(--font-body), Arial, sans-serif",
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", p: 3, flexShrink: 0 }}>
        <HealthAndSafetyRoundedIcon sx={{ color: palette.accent }} />
        <Typography sx={{ fontWeight: 650 }}>TriageAI</Typography>
        <Chip label="Pitch" size="small" sx={{ bgcolor: "rgba(45,212,191,0.12)", color: palette.accent, fontWeight: 600 }} />
      </Stack>

      <Stack
        key={index}
        className="message-in"
        direction={{ xs: "column", md: "row" }}
        spacing={{ xs: 3, md: 6 }}
        sx={{ flex: 1, minHeight: 0, alignItems: "center", px: { xs: 4, md: 8 }, overflow: "hidden" }}
      >
        <Box sx={{ flex: 1, minWidth: 0, maxWidth: 640 }}>
          <Typography sx={{ color: palette.accent, fontWeight: 650, letterSpacing: "0.08em", textTransform: "uppercase", fontSize: "0.8rem", mb: 2 }}>
            {slide.eyebrow}
          </Typography>
          <Typography sx={{ fontWeight: 700, letterSpacing: "-0.02em", fontSize: { xs: "1.7rem", md: "2.4rem" }, lineHeight: 1.15, textWrap: "balance", mb: 3 }}>
            {slide.title}
          </Typography>
          {slide.points?.map((point) => (
            <Stack key={point} direction="row" spacing={1.5} sx={{ alignItems: "flex-start", mb: 1.5 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: palette.accent, mt: 1.1, flexShrink: 0 }} />
              <Typography sx={{ fontSize: { xs: "0.95rem", md: "1.1rem" }, color: palette.inkMuted }}>{point}</Typography>
            </Stack>
          ))}
          {slide.footer && (
            <Typography sx={{ mt: 4, fontSize: "0.85rem", color: palette.inkMuted, opacity: 0.7 }}>{slide.footer}</Typography>
          )}
        </Box>
        {slide.image && (
          <Box sx={{ flex: 1, minWidth: 0, display: { xs: "none", sm: "flex" }, justifyContent: "center", alignItems: "center", maxHeight: "100%" }}>
            <Box
              component="img"
              src={slide.image}
              alt={slide.imageAlt ?? slide.title}
              sx={{
                maxWidth: "100%",
                maxHeight: "62vh",
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                boxShadow: "0 24px 64px -24px rgba(0,0,0,0.6), 0 0 32px -16px rgba(45,212,191,0.35)",
              }}
            />
          </Box>
        )}
      </Stack>

      <Stack direction="row" spacing={2} sx={{ alignItems: "center", justifyContent: "center", p: 3, flexShrink: 0 }}>
        <IconButton onClick={() => go(-1)} disabled={index === 0} sx={{ color: palette.accent, border: `1px solid ${palette.border}` }}>
          <ArrowBackRoundedIcon />
        </IconButton>
        <Typography sx={{ color: palette.inkMuted, fontVariantNumeric: "tabular-nums" }}>
          {index + 1} / {slides.length}
        </Typography>
        <IconButton onClick={() => go(1)} disabled={index === slides.length - 1} sx={{ color: palette.accent, border: `1px solid ${palette.border}` }}>
          <ArrowForwardRoundedIcon />
        </IconButton>
      </Stack>
    </Box>
  );
}
