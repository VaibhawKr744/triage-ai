"use client";

import { Alert, Box, Chip, Divider, List, ListItem, ListItemIcon, ListItemText, Paper, Stack, Typography, Button } from "@mui/material";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import LocalHospitalOutlinedIcon from "@mui/icons-material/LocalHospitalOutlined";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";
import DoctorList from "@/components/DoctorList";
import { palette } from "@/lib/theme";
import { stripMarkdown } from "@/lib/text";
import type { TriageResult, Urgency } from "@/lib/triage";

// Urgency keeps its own semantic colors (severity), deliberately separate from the brand
// accent — on the dark canvas each level reads as a distinct glow, not a brand choice.
const urgencyStyles: Record<Urgency, { label: string; color: string; bgcolor: string; border: string }> = {
  low: { label: "Low urgency", color: "#4ade80", bgcolor: "rgba(74,222,128,0.10)", border: "rgba(74,222,128,0.35)" },
  medium: { label: "Medium urgency", color: "#fbbf24", bgcolor: "rgba(251,191,36,0.10)", border: "rgba(251,191,36,0.35)" },
  high: { label: "High urgency", color: "#fb923c", bgcolor: "rgba(251,146,60,0.10)", border: "rgba(251,146,60,0.4)" },
  emergency: { label: "Emergency", color: "#f87171", bgcolor: "rgba(248,113,113,0.12)", border: "rgba(248,113,113,0.5)" },
};

// Staggered delays (paired with the .stage-in keyframes in globals.css) so the verdict
// reveals as a sequence — badge, headline, reasoning, then the detail block — reading as
// a considered assessment landing rather than a data dump appearing in one frame.
const stageDelay = (step: number) => ({ animationDelay: `${140 + step * 130}ms` });

type Props = { result: TriageResult; onRestart: () => void; onShare?: () => void };

export default function VerdictCard({ result, onRestart, onShare }: Props) {
  const urgency = urgencyStyles[result.urgency];
  const isEmergency = result.urgency === "emergency";

  return (
    <Paper
      elevation={0}
      className={isEmergency ? "emergency-glow" : undefined}
      sx={{
        overflow: "hidden",
        border: `1px solid ${urgency.border}`,
        bgcolor: palette.surface,
        boxShadow: isEmergency ? undefined : `0 20px 48px -24px rgba(0,0,0,0.55), 0 0 32px -18px ${urgency.color}`,
      }}
    >
      <Box sx={{ p: { xs: 2, sm: 2.75 }, bgcolor: urgency.bgcolor }}>
        <div className="stage-in" style={stageDelay(0)}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
            <Chip
              label={urgency.label}
              sx={{ bgcolor: urgency.color, color: "#08130f", fontWeight: 750, letterSpacing: "0.01em" }}
            />
            {result.specialist && (
              <Chip
                variant="outlined"
                icon={<LocalHospitalOutlinedIcon sx={{ "&&": { color: palette.ink } }} />}
                label={result.specialist}
                sx={{ borderColor: palette.border, color: palette.ink }}
              />
            )}
          </Stack>
        </div>
        <div className="stage-in" style={stageDelay(1)}>
          <Typography variant="h6" sx={{ mt: 1.75, fontWeight: 700, letterSpacing: "-0.01em", color: urgency.color, textWrap: "balance" }}>
            {stripMarkdown(result.headline)}
          </Typography>
        </div>
        <div className="stage-in" style={stageDelay(2)}>
          <Typography variant="body2" sx={{ mt: 0.75, color: palette.inkMuted, whiteSpace: "pre-line" }}>
            {stripMarkdown(result.reasoning)}
          </Typography>
        </div>
      </Box>
      <Divider sx={{ borderColor: palette.border }} />
      <div className="stage-in" style={stageDelay(3)}>
        <Box sx={{ p: { xs: 2, sm: 2.75 } }}>
          <Typography sx={{ fontWeight: 700, fontSize: "0.95rem" }}>Seek urgent help if you notice</Typography>
          <List dense sx={{ py: 0.5 }}>
            {result.redFlags.map((flag) => (
              <ListItem key={flag} disableGutters sx={{ py: 0.25 }}>
                <ListItemIcon sx={{ minWidth: 32 }}><WarningAmberRoundedIcon fontSize="small" sx={{ color: "#fbbf24" }} /></ListItemIcon>
                <ListItemText primary={stripMarkdown(flag)} slotProps={{ primary: { variant: "body2" } }} />
              </ListItem>
            ))}
          </List>
          <Alert severity={isEmergency ? "error" : "info"} variant="outlined" sx={{ mt: 1, borderColor: isEmergency ? urgency.border : palette.border }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>Recommended next step</Typography>
            <Typography variant="body2" sx={{ whiteSpace: "pre-line" }}>{stripMarkdown(result.nextAction)}</Typography>
          </Alert>
          <Box sx={{ mt: 2 }}>
            <DoctorList specialist={isEmergency ? "Emergency room / hospital" : (result.specialist ?? "General physician")} />
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 2 }}>
            {onShare && (
              <Button
                variant="contained"
                startIcon={<IosShareRoundedIcon />}
                onClick={onShare}
                sx={{ bgcolor: palette.accent, color: palette.onAccent, fontWeight: 650, "&:hover": { bgcolor: "#5eead4" } }}
              >
                Save report for your doctor
              </Button>
            )}
            <Button variant="outlined" startIcon={<ReplayRoundedIcon />} onClick={onRestart} sx={{ borderColor: palette.border, color: palette.accent }}>
              Start over
            </Button>
          </Stack>
          <Typography variant="caption" sx={{ display: "block", mt: 2, color: palette.inkMuted }}>{result.disclaimer}</Typography>
        </Box>
      </div>
    </Paper>
  );
}
