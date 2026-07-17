"use client";

import { useEffect, useRef, useState } from "react";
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
} from "@mui/material";
import HealthAndSafetyRoundedIcon from "@mui/icons-material/HealthAndSafetyRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import AccessibilityNewRoundedIcon from "@mui/icons-material/AccessibilityNewRounded";
import BodyMapDialog from "@/components/BodyMapDialog";
import TriageReport from "@/components/TriageReport";
import VerdictCard from "@/components/VerdictCard";
import VoiceInputButton from "@/components/VoiceInputButton";
import { examplePrompts, getEmergencyResult, VERDICT_MARKER, type ChatTurn, type TriageResult } from "@/lib/triage";
import { theme, palette } from "@/lib/theme";
import { stripMarkdown } from "@/lib/text";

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

function TypingDots() {
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", py: 0.5, px: 0.25 }}>
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </Stack>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([makeMessage("assistant", greeting)]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [bodyMapOpen, setBodyMapOpen] = useState(false);
  const [report, setReport] = useState<{ result: TriageResult; symptoms: string[] } | null>(null);

  // Builds the printable report for one verdict: that verdict plus everything the user said
  // before it (their own words are what a doctor actually wants to see), then opens the
  // browser's print dialog — "Save as PDF" gives a clean one-tap document, no PDF library.
  function handleShare(verdictId: number) {
    const verdictIndex = messages.findIndex((m) => m.id === verdictId);
    const verdictMessage = messages[verdictIndex];
    if (!verdictMessage?.verdict) return;
    const symptoms = messages.slice(0, verdictIndex).filter((m) => m.role === "user").map((m) => m.text);
    setReport({ result: verdictMessage.verdict, symptoms });
    // Let React render the report into the DOM before the print dialog snapshots the page.
    setTimeout(() => window.print(), 60);
  }
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastVerdictRef = useRef<HTMLDivElement>(null);

  const lastMessage = messages[messages.length - 1];

  useEffect(() => {
    // A verdict card can be taller than the scroll viewport — scrolling to the bottom marker
    // would leave its top (urgency badge, headline) hidden above the fold. Scroll its own
    // top edge into view instead; ordinary chat turns keep anchoring to the bottom so new
    // messages stay visible as they stream in.
    if (lastMessage?.verdict) {
      lastVerdictRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages, thinking, lastMessage]);

  useEffect(() => {
    // The input is disabled while a reply is in flight, which makes the browser drop focus —
    // without this, the user has to click back into the field after every single reply.
    if (!thinking) inputRef.current?.focus();
  }, [thinking]);

  // Streams the model's plain-text reply token-by-token into a live message bubble (call 1,
  // /api/triage-stream), then once the full reply is in, sends it to /api/triage-structure
  // (call 2) to classify it into the structured TriageResult — replacing the streamed bubble
  // with a VerdictCard if it was a final verdict, or leaving it as a question otherwise.
  async function askTriageApi(history: ChatMessage[]) {
    setThinking(true);
    const streamingId = nextId++;
    setMessages((prev) => [...prev, { id: streamingId, role: "assistant", text: "" }]);

    try {
      const conversation: ChatTurn[] = history.map(({ role, text }) => ({ role, text }));
      const res = await fetch("/api/triage-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation }),
      });
      if (!res.ok || !res.body) throw new Error(`Stream request failed with ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullReply = "";

      while (true) {
        const { value, done: streamDone } = await reader.read();
        if (streamDone) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const event of events) {
          const line = event.trim();
          if (!line.startsWith("data: ")) continue;
          const payload = JSON.parse(line.slice(6));
          if (payload.error) throw new Error(payload.error);
          if (payload.delta) {
            fullReply += payload.delta;
            const snapshot = fullReply;
            setMessages((prev) => prev.map((m) => (m.id === streamingId ? { ...m, text: snapshot } : m)));
          }
        }
      }

      if (!fullReply.trim()) throw new Error("Empty streamed reply");

      // Streaming is done, but the structured classification (call 2) still takes a beat —
      // keep the "thinking" indicator on so the UI doesn't look idle in between.
      const structureRes = await fetch("/api/triage-structure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation, reply: fullReply }),
      });
      if (!structureRes.ok) {
        const errorBody = await structureRes.json().catch(() => null);
        console.error("[triage-structure] API error", structureRes.status, errorBody);
        throw new Error(`Structure request failed with ${structureRes.status}`);
      }
      const result: TriageResult = await structureRes.json();
      console.log("[triage] verdict received", result);

      setMessages((prev) =>
        prev.map((m) => (m.id === streamingId ? (result.done ? { ...makeVerdictMessage(result), id: streamingId } : { ...m, text: fullReply }) : m)),
      );
    } catch (error) {
      console.error("[triage] request failed", error);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamingId ? { ...m, text: "Sorry, something went wrong reaching the triage model. Please try again." } : m,
        ),
      );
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
      <CssBaseline enableColorScheme />
      {/* Fixed-viewport shell: header and hero keep their natural height, the chat panel
          takes all remaining space, and ONLY the message list scrolls — the input row is
          always visible without scrolling the page. */}
      <Box className="app-shell" sx={{ height: "100dvh", display: "flex", flexDirection: "column", bgcolor: "transparent" }}>
        <AppBar position="static" elevation={0} color="transparent" sx={{ borderBottom: `1px solid ${palette.border}`, flexShrink: 0, backdropFilter: "blur(8px)" }}>
          <Toolbar sx={{ maxWidth: 1120, width: "100%", mx: "auto", px: { xs: 2, md: 3 } }}>
            <Avatar sx={{ bgcolor: palette.accent, color: palette.onAccent, width: 34, height: 34, mr: 1.25 }}><HealthAndSafetyRoundedIcon fontSize="small" /></Avatar>
            <Typography variant="h6" sx={{ fontWeight: 650, letterSpacing: "-0.01em" }}>TriageAI</Typography>
            <Chip label="Care navigation" size="small" sx={{ ml: 1.5, bgcolor: "rgba(45,212,191,0.12)", color: palette.accent, fontWeight: 600, border: "1px solid rgba(45,212,191,0.25)" }} />
          </Toolbar>
        </AppBar>

        <Container maxWidth="md" sx={{ py: { xs: 2, md: 2.5 }, flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 1.75 }}>
          <Box sx={{ textAlign: "center", flexShrink: 0 }}>
            <Typography
              variant="h3"
              sx={{ fontSize: { xs: "1.9rem", md: "2.6rem" }, textWrap: "balance" }}
            >
              Find the right care,{" "}
              <Box
                component="span"
                sx={{
                  background: `linear-gradient(100deg, ${palette.accent}, #7dd3fc)`,
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                sooner.
              </Box>
            </Typography>
            <Typography sx={{ mt: 0.75, maxWidth: 560, mx: "auto", fontSize: "0.95rem", color: palette.inkMuted }}>
              Describe what you&apos;re experiencing. We&apos;ll help you decide how urgently to seek care and what kind of doctor may be appropriate.
            </Typography>
          </Box>

          <Alert
            severity="info"
            variant="outlined"
            sx={{ flexShrink: 0, py: 0.25, borderColor: palette.border, color: palette.inkMuted, "& .MuiAlert-icon": { color: palette.accent } }}
          >
            TriageAI provides care-navigation guidance, not a medical diagnosis. If you believe this is an emergency, call 112 now.
          </Alert>

          <Paper
            elevation={0}
            sx={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              border: `1px solid ${palette.border}`,
              bgcolor: "rgba(18,29,25,0.72)",
              backdropFilter: "blur(12px)",
              boxShadow: "0 24px 64px -32px rgba(0,0,0,0.6)",
            }}
          >
            <Box sx={{ p: { xs: 2, sm: 3 }, flex: 1, minHeight: 0, overflowY: "auto" }}>
              <Stack spacing={2}>
                {messages.map((message, index) => {
                  const isLast = index === messages.length - 1;
                  return (
                    <div
                      key={`${message.id}-${message.verdict ? "verdict" : "text"}`}
                      ref={message.verdict && isLast ? lastVerdictRef : undefined}
                      className={message.verdict ? "verdict-in" : "message-in"}
                    >
                      {message.verdict ? (
                        <VerdictCard result={message.verdict} onRestart={handleRestart} onShare={() => handleShare(message.id)} />
                      ) : (
                        <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start", justifyContent: message.role === "user" ? "flex-end" : "flex-start" }}>
                          {message.role === "assistant" && (
                            <Avatar sx={{ bgcolor: "rgba(45,212,191,0.14)", color: palette.accent, width: 32, height: 32, mt: 0.25 }}>
                              <HealthAndSafetyRoundedIcon sx={{ fontSize: 18 }} />
                            </Avatar>
                          )}
                          <Paper
                            elevation={0}
                            sx={
                              message.role === "assistant"
                                ? { p: 1.5, px: 1.75, bgcolor: palette.surfaceRaised, border: `1px solid ${palette.border}`, maxWidth: "82%" }
                                : {
                                    p: 1.5,
                                    px: 1.75,
                                    background: `linear-gradient(135deg, ${palette.accentDeep}, ${palette.accent})`,
                                    color: palette.onAccent,
                                    maxWidth: "82%",
                                  }
                            }
                          >
                            {message.text ? (
                              <Typography variant="body2" sx={{ whiteSpace: "pre-line", fontWeight: message.role === "user" ? 550 : 400 }}>
                                {message.role === "assistant" ? stripMarkdown(message.text) : message.text}
                              </Typography>
                            ) : (
                              <TypingDots />
                            )}
                          </Paper>
                        </Stack>
                      )}
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </Stack>
            </Box>
            <Divider sx={{ borderColor: palette.border }} />
            {messages.length === 1 && (
              <Box sx={{ px: 1.5, pt: 1.5, flexShrink: 0 }}>
                <Button
                  onClick={() => setBodyMapOpen(true)}
                  startIcon={<AccessibilityNewRoundedIcon />}
                  sx={{
                    borderRadius: 999,
                    px: 2,
                    py: 0.75,
                    fontWeight: 650,
                    textTransform: "none",
                    color: palette.accent,
                    bgcolor: "rgba(45,212,191,0.10)",
                    border: "1px solid rgba(45,212,191,0.35)",
                    boxShadow: "0 0 18px -6px rgba(45,212,191,0.45)",
                    transition: "all 180ms ease",
                    "&:hover": {
                      bgcolor: "rgba(45,212,191,0.18)",
                      borderColor: palette.accent,
                      boxShadow: "0 0 24px -4px rgba(45,212,191,0.6)",
                      transform: "translateY(-1px)",
                    },
                  }}
                >
                  Not sure how to describe it? Point to where it hurts
                </Button>
              </Box>
            )}
            {messages.length === 1 && (
              <Box sx={{ px: 1.5, pt: 1, display: "flex", gap: 1, flexWrap: "wrap", flexShrink: 0 }}>
                {examplePrompts.map((prompt) => (
                  <Chip
                    key={prompt}
                    label={prompt}
                    size="small"
                    variant="outlined"
                    onClick={() => { setInput(prompt); inputRef.current?.focus(); }}
                    sx={{
                      cursor: "pointer",
                      borderColor: palette.border,
                      color: palette.inkMuted,
                      transition: "all 160ms ease",
                      "&:hover": { borderColor: palette.borderBright, color: palette.ink, bgcolor: "rgba(45,212,191,0.08)" },
                    }}
                  />
                ))}
              </Box>
            )}
            <Box sx={{ p: 1.5, display: "flex", gap: 1, alignItems: "center", flexShrink: 0 }}>
              <TextField
                fullWidth
                size="small"
                inputRef={inputRef}
                placeholder={hasVerdict ? "Something missing or not quite right? Add more detail here…" : "Example: I've had a sore throat and fever for two days..."}
                value={input}
                disabled={inputDisabled}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter") handleSend(); }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 999,
                    bgcolor: palette.surfaceRaised,
                    "& fieldset": { borderColor: palette.border },
                    "&:hover fieldset": { borderColor: palette.borderBright },
                    "&.Mui-focused fieldset": { borderColor: palette.accent },
                  },
                }}
              />
              <IconButton
                aria-label="Point to where it hurts"
                onClick={() => setBodyMapOpen(true)}
                disabled={inputDisabled}
                sx={{ color: palette.accent, "&:hover": { bgcolor: "rgba(45,212,191,0.1)" } }}
              >
                <AccessibilityNewRoundedIcon />
              </IconButton>
              <VoiceInputButton disabled={inputDisabled} onTranscript={(text) => setInput((prev) => (prev ? `${prev} ${text}` : text))} />
              <IconButton
                aria-label="Send symptoms"
                onClick={handleSend}
                disabled={inputDisabled || !input.trim()}
                sx={{
                  bgcolor: palette.accent,
                  color: palette.onAccent,
                  transition: "all 160ms ease",
                  "&:hover": { bgcolor: "#5eead4", transform: "scale(1.06)" },
                  "&.Mui-disabled": { bgcolor: "rgba(45,212,191,0.16)", color: "rgba(238,245,242,0.3)" },
                }}
              >
                <SendRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          </Paper>

          <Typography variant="caption" sx={{ textAlign: "center", flexShrink: 0, color: palette.inkMuted }}>
            Your privacy matters — don&apos;t enter personally identifying details.
          </Typography>
        </Container>
      </Box>

      <BodyMapDialog
        open={bodyMapOpen}
        onClose={() => setBodyMapOpen(false)}
        onSelect={(phrase) => {
          setInput((prev) => (prev ? `${prev} ${phrase}` : `${phrase} `));
          // MUI's dialog restores focus to its trigger button on close — refocus the input
          // after that happens so the user can immediately refine the phrase and hit Enter.
          setTimeout(() => inputRef.current?.focus(), 120);
        }}
      />

      {report && <TriageReport result={report.result} reportedSymptoms={report.symptoms} generatedAt={new Date()} />}
    </ThemeProvider>
  );
}
