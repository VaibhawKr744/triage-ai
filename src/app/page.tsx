"use client";

import { useState } from "react";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  CssBaseline,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
  createTheme,
} from "@mui/material";
import HealthAndSafetyRoundedIcon from "@mui/icons-material/HealthAndSafetyRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import LocalHospitalOutlinedIcon from "@mui/icons-material/LocalHospitalOutlined";

const theme = createTheme({
  palette: {
    primary: { main: "#1666c5" },
    background: { default: "#f5f8fc", paper: "#ffffff" },
  },
  shape: { borderRadius: 16 },
  typography: { fontFamily: "var(--font-geist-sans), Arial, sans-serif" },
});

export default function Home() {
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submitMessage() {
    if (!message.trim()) return;
    setSubmitted(true);
    setMessage("");
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh" }}>
        <AppBar position="static" elevation={0} color="transparent" sx={{ borderBottom: "1px solid #e4eaf2", bgcolor: "rgba(255,255,255,.9)" }}>
          <Toolbar sx={{ maxWidth: 1120, width: "100%", mx: "auto", px: { xs: 2, md: 3 } }}>
            <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36, mr: 1.25 }}><HealthAndSafetyRoundedIcon /></Avatar>
            <Typography variant="h6" sx={{ fontWeight: 750 }}>TriageAI</Typography>
            <Chip label="Care navigation" size="small" sx={{ ml: 1.5, bgcolor: "#e9f2ff", color: "#1559a5", fontWeight: 600 }} />
          </Toolbar>
        </AppBar>

        <Container maxWidth="md" sx={{ py: { xs: 4, md: 7 } }}>
          <Stack spacing={3}>
            <Box sx={{ textAlign: "center" }}>
              <Typography variant="h3" sx={{ fontWeight: 750, fontSize: { xs: "2.2rem", md: "3rem" } }}>Find the right care, sooner.</Typography>
              <Typography color="text.secondary" sx={{ mt: 1.25, maxWidth: 600, mx: "auto" }}>Describe what you&apos;re experiencing. We&apos;ll help you decide how urgently to seek care and what kind of doctor may be appropriate.</Typography>
            </Box>

            <Alert severity="info" variant="outlined">TriageAI provides care-navigation guidance, not a medical diagnosis. If you believe this is an emergency, contact local emergency services now.</Alert>

            <Paper elevation={0} sx={{ border: "1px solid #e2e9f1", overflow: "hidden" }}>
              <Box sx={{ p: { xs: 2, sm: 3 }, minHeight: 280 }}>
                <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
                  <Avatar sx={{ bgcolor: "#e9f2ff", color: "primary.main" }}><HealthAndSafetyRoundedIcon /></Avatar>
                  <Paper variant="outlined" sx={{ p: 1.75, borderColor: "#dce8f6", bgcolor: "#f8fbff", maxWidth: "82%" }}>
                    <Typography sx={{ fontWeight: 650 }}>Hi, I&apos;m your care guide.</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>What symptoms are you experiencing, and when did they begin?</Typography>
                  </Paper>
                </Stack>
                {submitted && (
                  <Stack direction="row" spacing={1.25} sx={{ mt: 2.5, justifyContent: "flex-end" }}>
                    <Paper sx={{ p: 1.75, bgcolor: "primary.main", color: "primary.contrastText", maxWidth: "82%" }}>
                      <Typography variant="body2">Thanks — I&apos;ve noted that. I&apos;ll ask a couple of focused follow-up questions next.</Typography>
                    </Paper>
                  </Stack>
                )}
              </Box>
              <Divider />
              <Box sx={{ p: 1.5, display: "flex", gap: 1, alignItems: "center" }}>
                <TextField fullWidth placeholder="Example: I&apos;ve had a sore throat and fever for two days..." value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") submitMessage(); }} />
                <IconButton aria-label="Send symptoms" color="primary" onClick={submitMessage} disabled={!message.trim()}><SendRoundedIcon /></IconButton>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2.25, bgcolor: "#fff" }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <LocalHospitalOutlinedIcon color="primary" />
                <Box><Typography sx={{ fontWeight: 700 }}>What TriageAI can help with</Typography><Typography variant="body2" color="text.secondary">Urgency guidance, likely specialist type, and nearby-care suggestions.</Typography></Box>
              </Stack>
            </Paper>

            <Box sx={{ textAlign: "center" }}><Button variant="text" size="small">Your privacy matters — don&apos;t enter personally identifying details.</Button></Box>
          </Stack>
        </Container>
      </Box>
    </ThemeProvider>
  );
}
