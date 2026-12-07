"use client";

import {
  Activity,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Headphones,
  RefreshCw,
  Sparkles,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DentalVoiceCallButton } from "@/components/voice-call-button";

interface Appointment {
  id: string;
  patientName: string;
  patientPhone: string;
  isNewPatient: boolean;
  insuranceProvider: string;
  reason: string;
  date: string;
  timeSlot: string;
  status: "confirmed" | "cancelled" | "rescheduled" | "completed";
  notes?: string | null;
  recoveredByWaitlistId?: string | null;
}

interface WaitlistEntry {
  id: string;
  patientName: string;
  patientPhone: string;
  preferredDate: string;
  preferredTimeSlot: string;
  reason: string;
  insuranceProvider: string;
  status: "waiting" | "claimed" | "offered";
}

interface AuditLog {
  id: string;
  appointmentId: string;
  originalPatient: string;
  slot: string;
  date: string;
  action: string;
  message: string;
  timestamp: string;
}

export default function DentalReceptionistDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [lastRecovery, setLastRecovery] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [aptRes, waitRes, logRes] = await Promise.all([
        fetch("/api/appointments"),
        fetch("/api/waitlist"),
        fetch("/api/audit-logs"),
      ]);

      if (aptRes.ok) {
        const data = await aptRes.json();
        setAppointments(data.appointments || []);
      }
      if (waitRes.ok) {
        const data = await waitRes.json();
        setWaitlist(data.waitlist || []);
      }
      if (logRes.ok) {
        const data = await logRes.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Simulate "The Grok Moment"
  const triggerCancellationSimulation = async () => {
    setIsSimulating(true);
    setLastRecovery(null);

    try {
      // Find an active confirmed 2:00 PM appointment to cancel
      const target =
        appointments.find(
          (a) => a.timeSlot === "02:00 PM" && a.status === "confirmed",
        ) || appointments.find((a) => a.status === "confirmed");

      if (!target) {
        alert(
          "No active confirmed appointments available to cancel. Click 'Reset Schedule' first!",
        );
        setIsSimulating(false);
        return;
      }

      const res = await fetch("/api/simulate/cancel-and-recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId: target.id }),
      });

      const data = await res.json();
      if (data.recovered) {
        setLastRecovery(
          `Success: ${data.cancelledPatient} cancelled ${data.freedSlot} -> Autonomously rebooked for ${data.recoveredPatient}!`,
        );
      } else {
        setLastRecovery(data.message || "Cancellation processed.");
      }

      await fetchData();
    } catch (err) {
      console.error("Simulation error:", err);
    } finally {
      setIsSimulating(false);
    }
  };

  const resetDemo = async () => {
    try {
      setIsLoading(true);
      await fetch("/api/simulate/reset", { method: "POST" });
      setLastRecovery(null);
      await fetchData();
    } catch (err) {
      console.error("Reset error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const confirmedCount = appointments.filter(
    (a) => a.status === "confirmed",
  ).length;
  const recoveredCount = appointments.filter(
    (a) => a.recoveredByWaitlistId,
  ).length;
  const waitlistWaitingCount = waitlist.filter(
    (w) => w.status === "waiting",
  ).length;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Header Navigation */}
      <header className="border-b border-border bg-card/60 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg border border-primary/20">
              🦷
            </div>
            <div>
              <h1 className="font-semibold text-base leading-none">
                Apex Family Dental
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Front-Desk Overflow & No-Show Recovery Agent
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={resetDemo}
              disabled={isLoading}
              className="text-xs"
            >
              <RefreshCw className="size-3.5 mr-1" />
              Reset Demo Data
            </Button>
            <DentalVoiceCallButton />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Stats Banner */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Confirmed Bookings
              </CardTitle>
              <CalendarCheck className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{confirmedCount}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Scheduled dental chairs
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-primary/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-primary uppercase tracking-wider">
                Recovered Empty Chairs
              </CardTitle>
              <Zap className="size-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {recoveredCount}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Saved ~$250/slot in idle clinic revenue
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Active Waitlist
              </CardTitle>
              <Users className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{waitlistWaitingCount}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Patients seeking sooner openings
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Front Desk Status
              </CardTitle>
              <Headphones className="size-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-sm font-semibold">
                  AI Receptionist Active
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Handling triage, intake & queries
              </p>
            </CardContent>
          </Card>
        </div>

        {/* The "Grok Moment" Interactive Pitch Callout */}
        <Card className="border-primary/40 bg-gradient-to-r from-primary/10 via-background to-primary/5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary" />
                <CardTitle className="text-base font-semibold">
                  The "Grok" Moment: Autonomous No-Show & Cancellation Recovery
                </CardTitle>
              </div>
              <Badge variant="secondary" className="text-xs">
                Interactive Demo
              </Badge>
            </div>
            <CardDescription>
              When a patient texts or calls saying <em>"I can't make 2pm"</em>,
              the AI instantly updates the clinic schedule and autonomously
              offers the freed chair to a waitlisted patient with zero
              front-desk burden.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                onClick={triggerCancellationSimulation}
                disabled={isSimulating}
                className="gap-2 cursor-pointer"
              >
                <Activity className="size-4" />
                {isSimulating
                  ? "Executing Autonomous Recovery..."
                  : "Simulate 'I can't make 2pm' Cancellation"}
              </Button>
              <p className="text-xs text-muted-foreground">
                Watch the 2:00 PM slot re-allocate in real time below.
              </p>
            </div>

            {lastRecovery && (
              <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2.5">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{lastRecovery}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Two Column Layout: Schedule Board & Waitlist + Live Audit Log */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Today's Clinical Schedule */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">
                  Today's Chair Schedule
                </h2>
                <p className="text-xs text-muted-foreground">
                  Operatory 1 & 2 • Dr. Elena Vance, DDS
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                Live Sync
              </Badge>
            </div>

            <div className="grid gap-3">
              {appointments.map((apt) => {
                const isCancelled = apt.status === "cancelled";
                const isRecovered = !!apt.recoveredByWaitlistId;

                return (
                  <Card
                    key={apt.id}
                    className={`transition-all ${
                      isCancelled
                        ? "border-destructive/40 bg-destructive/5 opacity-70"
                        : isRecovered
                          ? "border-emerald-500/50 bg-emerald-50/30 dark:bg-emerald-950/10 shadow-sm"
                          : ""
                    }`}
                  >
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex flex-col items-center justify-center size-12 rounded-lg bg-muted text-xs font-semibold shrink-0">
                          <Clock className="size-3.5 mb-0.5 text-muted-foreground" />
                          <span>{apt.timeSlot.split(" ")[0]}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {apt.timeSlot.split(" ")[1]}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">
                              {apt.patientName}
                            </span>
                            {apt.isNewPatient && (
                              <Badge
                                variant="secondary"
                                className="text-[10px]"
                              >
                                New Patient
                              </Badge>
                            )}
                            {isRecovered && (
                              <Badge
                                variant="default"
                                className="bg-emerald-600 hover:bg-emerald-700 text-[10px]"
                              >
                                Auto-Recovered
                              </Badge>
                            )}
                            {isCancelled && (
                              <Badge
                                variant="destructive"
                                className="text-[10px]"
                              >
                                Cancelled
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                            <span>{apt.reason}</span>
                            <span>•</span>
                            <span>{apt.insuranceProvider}</span>
                            <span>•</span>
                            <span>{apt.patientPhone}</span>
                          </div>
                          {apt.notes && (
                            <p className="text-[11px] text-muted-foreground/80 italic mt-1">
                              "{apt.notes}"
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right sm:self-center shrink-0">
                        {isCancelled ? (
                          <span className="text-xs font-medium text-destructive flex items-center gap-1 sm:justify-end">
                            <XCircle className="size-3.5" />
                            Slot Freed
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1 sm:justify-end">
                            <CheckCircle2 className="size-3.5" />
                            Confirmed
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {appointments.length === 0 && !isLoading && (
                <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                  No appointments scheduled yet. Click "Reset Demo Data" to load
                  sample schedule.
                </div>
              )}
            </div>
          </div>

          {/* Right 1 Col: Priority Waitlist & Autonomous Audit Log */}
          <div className="space-y-6">
            {/* Waitlist Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold tracking-tight">
                  Priority Waitlist Pool
                </h3>
                <Badge variant="secondary" className="text-[10px]">
                  {waitlistWaitingCount} Ready
                </Badge>
              </div>

              <div className="space-y-2">
                {waitlist.map((item) => (
                  <Card
                    key={item.id}
                    className={
                      item.status === "claimed"
                        ? "border-emerald-500/30 bg-emerald-50/20 opacity-75"
                        : ""
                    }
                  >
                    <CardContent className="p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">
                          {item.patientName}
                        </span>
                        <Badge
                          variant={
                            item.status === "claimed" ? "default" : "outline"
                          }
                          className={`text-[10px] ${
                            item.status === "claimed" ? "bg-emerald-600" : ""
                          }`}
                        >
                          {item.status === "claimed" ? "Claimed" : "Waiting"}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground mt-1 flex justify-between">
                        <span>{item.reason}</span>
                        <span className="font-medium text-foreground">
                          {item.preferredTimeSlot}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Audit Trail */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold tracking-tight">
                Autonomous Agent Log
              </h3>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg border border-border bg-card text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-mono text-primary font-medium">
                        [{log.action}]
                      </span>
                      <span>
                        {new Date(log.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-foreground leading-snug">
                      {log.message}
                    </p>
                  </div>
                ))}

                {logs.length === 0 && (
                  <div className="p-4 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                    No recent activity. Click the simulate button above to see
                    recovery in action.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
