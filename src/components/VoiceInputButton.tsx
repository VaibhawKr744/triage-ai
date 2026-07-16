"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton, Tooltip } from "@mui/material";
import MicRoundedIcon from "@mui/icons-material/MicRounded";
import MicOffRoundedIcon from "@mui/icons-material/MicOffRounded";

type Props = {
  disabled?: boolean;
  // Called with the transcribed text once the user stops speaking. Does not send it —
  // the caller decides what to do (fill the input box for review, per the product decision
  // to always let the user confirm before it reaches the LLM).
  onTranscript: (text: string) => void;
};

export default function VoiceInputButton({ disabled, onTranscript }: Props) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const SpeechRecognitionCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setSupported(false);
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    // continuous: true keeps the mic listening across natural pauses in speech (a comma,
    // a breath) instead of stopping after the first one — without it, Chrome cuts off
    // recognition mid-sentence and onTranscript only ever sees the first word or two.
    recognition.continuous = true;

    recognition.onresult = (event) => {
      // Only take results from resultIndex onward — with continuous mode, `results` keeps
      // growing across the whole session, so re-reading from index 0 each time would
      // re-append already-committed segments and duplicate text.
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript;
      }
      if (transcript.trim()) onTranscript(transcript.trim());
    };
    recognition.onerror = (event) => {
      console.error("[voice] recognition error", event.error);
      setListening(false);
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    return () => recognition.abort();
  }, [onTranscript]);

  function toggleListening() {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    if (listening) {
      recognition.stop();
    } else {
      setListening(true);
      recognition.start();
    }
  }

  if (!supported) return null;

  return (
    <Tooltip title={listening ? "Stop listening" : "Speak your symptoms"}>
      <span>
        <IconButton
          aria-label={listening ? "Stop voice input" : "Start voice input"}
          color={listening ? "error" : "primary"}
          onClick={toggleListening}
          disabled={disabled}
          className={listening ? "mic-listening" : undefined}
        >
          {listening ? <MicOffRoundedIcon /> : <MicRoundedIcon />}
        </IconButton>
      </span>
    </Tooltip>
  );
}
