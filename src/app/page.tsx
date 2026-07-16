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
import { examplePrompts, getEmergencyResult, VERDICT_MARKER, type ChatTurn, type TriageResult } from "@/lib/triage";

const theme = createTheme({
  palette: {
    primary: { main: "#1666c5" },
    background: { default: "#f5f8fc", paper: "#ffffff" },
  },
  shape: { borderRadius: 16 },
  typography: { fontFamily: "var(--font-geist-sans), Arial, sans-serif" },
});

// A verdict is stored in `messages` as a plain assistant turn (prefixed with VERDICT_MARKER)
// so it's part of the history sent back to the LLM — this lets the user keep chatting after
// a verdict (e.g. "actually the pain is worse than I said") instead of being locked out.
type ChatMessage = { id: number; role: "user" | "assistant"; text: string; verdict?: TriageResult };

const greeting = "Hi, I'm your care guide. What symptoms are you experiencing, and when did they begin?";

let nextId = 1;
const makeMessage = (role: ChatMessage["role"], text: string): ChatMessage => ({ id: nextId++, role, text });
const makeVerdictMessage = (result: TriageResult): ChatMessage => ({
  id: nextId++,
  role: "assistant",
  text: `${VERDICT_MARKER} ${result.headline}`,
  verdict: result,
});

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([makeMessage("assistant", greeting)]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, thinking]);

  // Sends the full conversation to the LLM and interprets its structured response: either
  // another clarifying question (done: false) or a verdict (done: true) — which may be a
  // fresh verdict or a corrected one, if the user replied again after an earlier verdict.
  async function askTriageApi(history: ChatMessage[]) {
    setThinking(true);
    try {
      const conversation: ChatTurn[] = history.map(({ role, text }) => ({ role, text }));
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation }),
      });
      if (!res.ok) {
        const errorBody = await res.json().catch(() => null);
        console.error("[triage] API error", res.status, errorBody);
        throw new Error(`Request failed with ${res.status}`);
      }
      const result: TriageResult = await res.json();
      console.log("[triage] verdict received", result);

      setMessages((prev) => [...prev, result.done ? makeVerdictMessage(result) : makeMessage("assistant", result.headline)]);
    } catch (error) {
      console.error("[triage] request failed", error);
      setMessages((prev) => [...prev, makeMessage("assistant", "Sorry, something went wrong reaching the triage model. Please try again.")]);
    } finally {
      setThinking(false);
    }
  }

  function handleSend() {
    const text = input.trim();
    if (!text || thinking) return;
    const nextMessages = [...messages, makeMessage("user", text)];
    setMessages(nextMessages);
    setInput("");

    // Free, instant local check before paying for an LLM call — a clear red-flag keyword
    // escalates immediately regardless of what the model would have said.
    const emergency = getEmergencyResult(text);
    if (emergency) {
      setMessages((prev) => [...prev, makeVerdictMessage(emergency)]);
      return;
    }

    void askTriageApi(nextMessages);
  }

  function handleRestart() {
    setMessages([makeMessage("assistant", greeting)]);
    setInput("");
  }

  const inputDisabled = thinking;
  const hasVerdict = messages.some((message) => message.verdict);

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
                  {messages.map((message) =>
                    message.verdict ? (
                      <VerdictCard key={message.id} result={message.verdict} onRestart={handleRestart} />
                    ) : (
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
                    ),
                  )}
                  {thinking && (
                    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                      <Avatar sx={{ bgcolor: "#e9f2ff", color: "primary.main", width: 34, height: 34 }}><HealthAndSafetyRoundedIcon fontSize="small" /></Avatar>
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>Thinking…</Typography>
                    </Stack>
                  )}
                  <div ref={bottomRef} />
                </Stack>
              </Box>
              <Divider />
              {messages.length === 1 && (
                <Box sx={{ px: 1.5, pt: 1.5, display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {examplePrompts.map((prompt) => (
                    <Chip key={prompt} label={prompt} size="small" variant="outlined" onClick={() => setInput(prompt)} sx={{ cursor: "pointer" }} />
                  ))}
                </Box>
              )}
              <Box sx={{ p: 1.5, display: "flex", gap: 1, alignItems: "center" }}>
                <TextField
                  fullWidth
                  placeholder={hasVerdict ? "Something missing or not quite right? Add more detail here…" : "Example: I've had a sore throat and fever for two days..."}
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
