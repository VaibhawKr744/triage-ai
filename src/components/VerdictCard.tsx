"use client";

import { Alert, Box, Button, Chip, Divider, List, ListItem, ListItemIcon, ListItemText, Paper, Stack, Typography } from "@mui/material";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import LocalHospitalOutlinedIcon from "@mui/icons-material/LocalHospitalOutlined";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import type { TriageResult, Urgency } from "@/lib/triage";

const urgencyStyles: Record<Urgency, { label: string; color: string; bgcolor: string; border: string }> = {
  low: { label: "Low urgency", color: "#1b5e20", bgcolor: "#e8f5e9", border: "#c8e6c9" },
  medium: { label: "Medium urgency", color: "#7a4f01", bgcolor: "#fff4e5", border: "#ffe0b2" },
  high: { label: "High urgency", color: "#8c2f00", bgcolor: "#fbe9e7", border: "#ffccbc" },
  emergency: { label: "Emergency", color: "#b71c1c", bgcolor: "#ffebee", border: "#ffcdd2" },
};

type Props = { result: TriageResult; onRestart: () => void };

export default function VerdictCard({ result, onRestart }: Props) {
  const urgency = urgencyStyles[result.urgency];
  const isEmergency = result.urgency === "emergency";

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderColor: urgency.border }}>
      <Box sx={{ p: { xs: 2, sm: 2.5 }, bgcolor: urgency.bgcolor }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
          <Chip label={urgency.label} sx={{ bgcolor: "#fff", color: urgency.color, fontWeight: 700 }} />
          {result.specialist && <Chip variant="outlined" icon={<LocalHospitalOutlinedIcon />} label={result.specialist} sx={{ bgcolor: "#fff" }} />}
        </Stack>
        <Typography variant="h6" sx={{ mt: 1.5, fontWeight: 750, color: urgency.color }}>{result.headline}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>{result.reasoning}</Typography>
      </Box>
      <Divider />
      <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Typography sx={{ fontWeight: 700, fontSize: "0.95rem" }}>Seek urgent help if you notice</Typography>
        <List dense sx={{ py: 0.5 }}>
          {result.redFlags.map((flag) => (
            <ListItem key={flag} disableGutters sx={{ py: 0.25 }}>
              <ListItemIcon sx={{ minWidth: 32 }}><WarningAmberRoundedIcon fontSize="small" sx={{ color: "#b26a00" }} /></ListItemIcon>
              <ListItemText primary={flag} slotProps={{ primary: { variant: "body2" } }} />
            </ListItem>
          ))}
        </List>
        <Alert severity={isEmergency ? "error" : "info"} sx={{ mt: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Recommended next step</Typography>
          <Typography variant="body2">{result.nextAction}</Typography>
        </Alert>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 2 }}>
          {!isEmergency && result.specialist && (
            <Button variant="contained" startIcon={<LocalHospitalOutlinedIcon />} disabled>
              Find a {result.specialist.toLowerCase()} nearby (coming soon)
            </Button>
          )}
          <Button variant="outlined" startIcon={<ReplayRoundedIcon />} onClick={onRestart}>Start over</Button>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2 }}>{result.disclaimer}</Typography>
      </Box>
    </Paper>
  );
}
