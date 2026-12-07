"use client";

import Vapi from "@vapi-ai/web";
import { Mic, MicOff, PhoneCall, PhoneOff, Radio } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function DentalVoiceCallButton() {
  const [callStatus, setCallStatus] = useState<
    "idle" | "loading" | "connected"
  >("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [assistantId, setAssistantId] = useState<string | null>(null);
  const vapiRef = useRef<Vapi | null>(null);

  useEffect(() => {
    // Fetch config from Elysia backend or env
    const envKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
    const envAssistant = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;

    if (envKey) {
      setPublicKey(envKey);
      setAssistantId(envAssistant || null);
      initVapi(envKey);
    } else {
      fetch("/api/vapi/config")
        .then((res) => res.json())
        .then((data) => {
          if (data.publicKey) {
            setPublicKey(data.publicKey);
            setAssistantId(data.assistantId);
            initVapi(data.publicKey);
          }
        })
        .catch((err) => console.warn("Could not fetch vapi config", err));
    }

    function initVapi(key: string) {
      const vapi = new Vapi(key);
      vapiRef.current = vapi;

      vapi.on("call-start", () => {
        setCallStatus("connected");
        setIsSpeaking(false);
      });

      vapi.on("call-end", () => {
        setCallStatus("idle");
        setIsSpeaking(false);
        setIsMuted(false);
      });

      vapi.on("speech-start", () => {
        setIsSpeaking(true);
      });

      vapi.on("speech-end", () => {
        setIsSpeaking(false);
      });

      vapi.on("error", (error) => {
        console.error("[Vapi Voice Call Error]:", error);
        setCallStatus("idle");
      });
    }

    return () => {
      try {
        vapiRef.current?.stop();
      } catch {
        // cleanup
      }
    };
  }, []);

  const toggleCall = async () => {
    if (!vapiRef.current) return;

    if (callStatus === "connected" || callStatus === "loading") {
      setCallStatus("loading");
      vapiRef.current.stop();
      return;
    }

    try {
      setCallStatus("loading");
      const targetAssistantId =
        assistantId || process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;

      const webhookUrl = `${window.location.origin}/api/vapi/webhook`;

      if (targetAssistantId) {
        await vapiRef.current.start(targetAssistantId, {
          server: {
            url: webhookUrl,
            timeoutSeconds: 20,
          },
        });
      } else {
        console.warn(
          "NEXT_PUBLIC_VAPI_ASSISTANT_ID not configured yet. Run 'pnpm vapi:sync' after setting up .env.",
        );
        setCallStatus("idle");
      }
    } catch (err) {
      console.error("Failed to start voice call:", err);
      setCallStatus("idle");
    }
  };

  const toggleMute = () => {
    if (!vapiRef.current || callStatus !== "connected") return;
    const nextMute = !isMuted;
    vapiRef.current.setMuted(nextMute);
    setIsMuted(nextMute);
  };

  if (callStatus === "connected") {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleCall}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 h-11 px-5 font-semibold text-sm transition-all shadow-md active:scale-98"
        >
          <PhoneOff className="h-4 w-4" />
          End Call
        </button>
        <button
          type="button"
          onClick={toggleMute}
          className="inline-flex items-center justify-center rounded-xl border border-input bg-background hover:bg-muted text-foreground h-11 w-11 transition-all shadow-sm"
          title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
        >
          {isMuted ? (
            <MicOff className="h-4 w-4 text-destructive" />
          ) : (
            <Mic className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        <div className="flex items-center gap-2 rounded-xl bg-secondary/80 border border-border px-3.5 h-11 text-xs font-medium">
          <Radio
            className={`h-3.5 w-3.5 ${
              isSpeaking
                ? "text-primary animate-pulse"
                : "text-muted-foreground"
            }`}
          />
          <span>{isSpeaking ? "Chloe is speaking..." : "Listening..."}</span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleCall}
      disabled={callStatus === "loading" || !publicKey}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-5 font-semibold text-sm transition-all shadow-md disabled:opacity-50 active:scale-98 cursor-pointer"
    >
      <PhoneCall className="h-4 w-4" />
      {callStatus === "loading" ? "Connecting..." : "Test Call AI Receptionist"}
    </button>
  );
}
