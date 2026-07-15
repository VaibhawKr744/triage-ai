"use client";

import { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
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
import VerdictCard from "@/components/VerdictCard";
import {
  examplePrompts,
  getEmergencyResult,
  getEscalationResult,
  getFallbackResult,
  matchScenario,
  type Scenario,
  type TriageResult,
} from "@/lib/triage";

const theme = createTheme({
  palette: {
    primary: { main: "#1666c5" },
    background: { default: "#f5f8fc", paper: "#ffffff" },
  },
  shape: { borderRadius: 16 },
  typography: { fontFamily: "var(--font-geist-sans), Arial, sans-serif" },
});

type ChatMessage = { id: number; role: "user" | "assistant"; text: string };
// intro: waiting for first symptom description. followup: waiting for the answer to the
// scenario's clarifying question. done: verdict shown, conversation locked until restart.
type Phase = "intro" | "followup" | "done";

const greeting = "Hi, I'm your care guide. What symptoms are you experiencing, and when did they begin?";

let nextId = 1;
const makeMessage = (role: ChatMessage["role"], text: string): ChatMessage => ({ id: nextId++, role, text });

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([makeMessage("assistant", greeting)]);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("intro");
  const [pendingScenario, setPendingScenario] = useState<Scenario | null>(null);
  const [verdict, setVerdict] = useState<TriageResult | null>(null);
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, thinking, verdict]);

  // Adds the assistant's reply after a short delay, so the chat reads like a real conversation
  // instead of an instant lookup. Pass either a verdict (ends the conversation) or a scenario
  // (advances to the follow-up question) — never both.
  function respond(reply: string | null, result: TriageResult | null, scenario: Scenario | null) {
    setThinking(true);
    window.setTimeout(() => {
      setThinking(false);
      if (reply) setMessages((prev) => [...prev, makeMessage("assistant", reply)]);
      if (result) {
        setVerdict(result);
        setPhase("done");
      } else if (scenario) {
        setPendingScenario(scenario);
        setPhase("followup");
      }
    }, 700);
  }

  function handleSend() {
    const text = input.trim();
    if (!text || thinking || phase === "done") return;
    setMessages((prev) => [...prev, makeMessage("user", text)]);
    setInput("");

    // Emergency check runs before anything else, in both phases, so a red flag can't be
    // missed just because the user mentioned it at the "wrong" point in the conversation.
    const emergency = getEmergencyResult(text);
    if (emergency) {
      respond("Your message includes a possible emergency warning sign. Please review this guidance now.", emergency, null);
      return;
    }

    if (phase === "intro") {
      const scenario = matchScenario(text);
      if (scenario) {
        respond(`Thanks — one quick question to guide you safely. ${scenario.question}`, null, scenario);
      } else {
        respond("Thanks for sharing that. Here's the safest guidance I can give for this demo.", getFallbackResult(), null);
      }
      return;
    }

    // followup phase: an affirmative answer to a red-flag question escalates
    const escalation = getEscalationResult(text);
    if (escalation) {
      respond("That answer suggests a warning sign that needs urgent attention.", escalation, null);
    } else if (pendingScenario) {
      respond("Good — that makes an emergency less likely. Here's my guidance.", pendingScenario.result, null);
    }
  }

  function handleRestart() {
    setMessages([makeMessage("assistant", greeting)]);
    setPhase("intro");
    setPendingScenario(null);
    setVerdict(null);
    setInput("");
  }

  const inputDisabled = thinking || phase === "done";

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

        <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
          <Stack spacing={3}>
            <Box sx={{ textAlign: "center" }}>
              <Typography variant="h3" sx={{ fontWeight: 750, fontSize: { xs: "2rem", md: "2.6rem" } }}>Find the right care, sooner.</Typography>
              <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 600, mx: "auto" }}>Describe what you&apos;re experiencing. We&apos;ll help you decide how urgently to seek care and what kind of doctor may be appropriate.</Typography>
            </Box>

            <Alert severity="info" variant="outlined">TriageAI provides care-navigation guidance, not a medical diagnosis. If you believe this is an emergency, call 112 now.</Alert>

            <Paper elevation={0} sx={{ border: "1px solid #e2e9f1", overflow: "hidden" }}>
              <Box sx={{ p: { xs: 2, sm: 3 }, minHeight: 280, maxHeight: 420, overflowY: "auto" }}>
                <Stack spacing={2}>
                  {messages.map((message) => (
                    <Stack key={message.id} direction="row" spacing={1.25} sx={{ alignItems: "flex-start", justifyContent: message.role === "user" ? "flex-end" : "flex-start" }}>
                      {message.role === "assistant" && <Avatar sx={{ bgcolor: "#e9f2ff", color: "primary.main", width: 34, height: 34 }}><HealthAndSafetyRoundedIcon fontSize="small" /></Avatar>}
                      <Paper
                        variant={message.role === "assistant" ? "outlined" : "elevation"}
                        elevation={0}
                        sx={message.role === "assistant"
                          ? { p: 1.5, borderColor: "#dce8f6", bgcolor: "#f8fbff", maxWidth: "82%" }
                          : { p: 1.5, bgcolor: "primary.main", color: "primary.contrastText", maxWidth: "82%" }}
                      >
                        <Typography variant="body2">{message.text}</Typography>
                      </Paper>
                    </Stack>
                  ))}
                  {thinking && (
                    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                      <Avatar sx={{ bgcolor: "#e9f2ff", color: "primary.main", width: 34, height: 34 }}><HealthAndSafetyRoundedIcon fontSize="small" /></Avatar>
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>Thinking…</Typography>
                    </Stack>
                  )}
                  {verdict && <VerdictCard result={verdict} onRestart={handleRestart} />}
                  <div ref={bottomRef} />
                </Stack>
              </Box>
              <Divider />
              {phase === "intro" && messages.length === 1 && (
                <Box sx={{ px: 1.5, pt: 1.5, display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {examplePrompts.map((prompt) => (
                    <Chip key={prompt} label={prompt} size="small" variant="outlined" onClick={() => setInput(prompt)} sx={{ cursor: "pointer" }} />
                  ))}
                </Box>
              )}
              <Box sx={{ p: 1.5, display: "flex", gap: 1, alignItems: "center" }}>
                <TextField
                  fullWidth
                  placeholder={phase === "done" ? "Use “Start over” above to check another symptom" : "Example: I've had a sore throat and fever for two days..."}
                  value={input}
                  disabled={inputDisabled}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Enter") handleSend(); }}
                />
                <IconButton aria-label="Send symptoms" color="primary" onClick={handleSend} disabled={inputDisabled || !input.trim()}><SendRoundedIcon /></IconButton>
              </Box>
            </Paper>

            <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center" }}>Your privacy matters — don&apos;t enter personally identifying details.</Typography>
          </Stack>
        </Container>
      </Box>
    </ThemeProvider>
  );
}
