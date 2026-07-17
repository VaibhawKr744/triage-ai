"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Link as MuiLink, List, ListItem, Paper, Rating, Stack, Typography } from "@mui/material";
import LocalHospitalOutlinedIcon from "@mui/icons-material/LocalHospitalOutlined";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import NearMeRoundedIcon from "@mui/icons-material/NearMeRounded";
import { palette } from "@/lib/theme";
import type { Doctor } from "@/lib/triage";

type Status = "idle" | "locating" | "loading" | "error" | "done";

export default function DoctorList({ specialist }: { specialist: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // Reset if the specialist changes (e.g. user starts a new triage conversation).
    setStatus("idle");
    setDoctors([]);
  }, [specialist]);

  function search() {
    if (!navigator.geolocation) {
      setStatus("error");
      setErrorMessage("Your browser doesn't support location lookup.");
      return;
    }

    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setStatus("loading");
        try {
          const res = await fetch("/api/doctors", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              specialist,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            }),
          });
          if (!res.ok) throw new Error(`Request failed with ${res.status}`);
          const data: Doctor[] = await res.json();
          setDoctors(data);
          setStatus("done");
        } catch {
          setStatus("error");
          setErrorMessage("Couldn't fetch nearby doctors. Please try again.");
        }
      },
      () => {
        setStatus("error");
        setErrorMessage("Location permission was denied, so nearby results can't be shown.");
      },
    );
  }

  if (status === "idle") {
    return (
      <Button variant="contained" startIcon={<LocalHospitalOutlinedIcon />} onClick={search}>
        Find a {specialist.toLowerCase()} nearby
      </Button>
    );
  }

  if (status === "locating" || status === "loading") {
    return (
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
        <CircularProgress size={18} />
        <Typography variant="body2" color="text.secondary">
          {status === "locating" ? "Getting your location…" : `Finding nearby ${specialist.toLowerCase()}s…`}
        </Typography>
      </Stack>
    );
  }

  if (status === "error") {
    return (
      <Alert severity="warning" action={<Button size="small" onClick={search}>Retry</Button>}>
        {errorMessage}
      </Alert>
    );
  }

  if (doctors.length === 0) {
    return <Alert severity="info">No nearby {specialist.toLowerCase()}s found. Try a broader search area.</Alert>;
  }

  return (
    <Box>
      <Typography sx={{ fontWeight: 700, fontSize: "0.95rem", mb: 1 }}>Nearby {specialist.toLowerCase()}s</Typography>
      <List sx={{ p: 0 }}>
        {doctors.map((doctor) => (
          <ListItem key={doctor.placeId} disableGutters sx={{ display: "block", py: 1 }}>
            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                borderColor: palette.border,
                bgcolor: palette.surfaceRaised,
                transition: "transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
                "&:hover": {
                  transform: "translateY(-2px)",
                  borderColor: palette.borderBright,
                  boxShadow: "0 10px 28px -14px rgba(0,0,0,0.5)",
                },
              }}
            >
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 650 }}>{doctor.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{doctor.address}</Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.5, flexWrap: "wrap", rowGap: 0.5 }}>
                    {doctor.distanceKm !== null && (
                      <Chip
                        size="small"
                        icon={<NearMeRoundedIcon sx={{ "&&": { fontSize: 14, color: palette.accent } }} />}
                        label={doctor.distanceKm < 1 ? `${Math.round(doctor.distanceKm * 1000)} m` : `${doctor.distanceKm.toFixed(1)} km`}
                        sx={{
                          bgcolor: "rgba(45,212,191,0.10)",
                          color: palette.accent,
                          border: "1px solid rgba(45,212,191,0.3)",
                          fontWeight: 650,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      />
                    )}
                    {doctor.rating !== null && (
                      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                        <Rating value={doctor.rating} precision={0.1} size="small" readOnly />
                        <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
                          {doctor.rating.toFixed(1)}{doctor.userRatingCount ? ` (${doctor.userRatingCount})` : ""}
                        </Typography>
                      </Stack>
                    )}
                    {doctor.isOpenNow !== null && (
                      <Chip
                        size="small"
                        label={doctor.isOpenNow ? "Open now" : "Closed"}
                        color={doctor.isOpenNow ? "success" : "default"}
                        variant="outlined"
                      />
                    )}
                  </Stack>
                </Box>
                <MuiLink href={doctor.mapsUrl} target="_blank" rel="noopener noreferrer" sx={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                  <OpenInNewRoundedIcon fontSize="small" />
                </MuiLink>
              </Stack>
            </Paper>
          </ListItem>
        ))}
      </List>
    </Box>
  );
}
