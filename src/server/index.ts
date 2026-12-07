import { desc, eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { db } from "@/db";
import { appointments, recoveryAuditLogs, waitlist } from "@/db/schema";
import { env } from "@/lib/env";
import {
  handleBookAppointment,
  handleCheckAvailability,
  handleGetPracticeInfo,
  handleProcessCancellation,
} from "@/lib/vapi/handlers";
import { vapiWebhookSchema } from "@/lib/vapi/schema";

export const app = new Elysia({ prefix: "/api" })
  // Health check
  .get("/health", () => ({
    status: "ok",
    service: "dentist-voice-ai-receptionist",
    practice: env.PRACTICE_NAME,
  }))

  // Vapi Web Call configuration
  .get("/vapi/config", () => ({
    publicKey: env.NEXT_PUBLIC_VAPI_PUBLIC_KEY,
    assistantId: env.NEXT_PUBLIC_VAPI_ASSISTANT_ID,
    practiceName: env.PRACTICE_NAME,
  }))

  // Data endpoints for the Next.js Live Receptionist Dashboard
  .get("/appointments", async () => {
    const allAppointments = await db
      .select()
      .from(appointments)
      .orderBy(appointments.timeSlot);
    return { appointments: allAppointments };
  })

  .get("/waitlist", async () => {
    const allWaitlist = await db
      .select()
      .from(waitlist)
      .orderBy(waitlist.createdAt);
    return { waitlist: allWaitlist };
  })

  .get("/audit-logs", async () => {
    const logs = await db
      .select()
      .from(recoveryAuditLogs)
      .orderBy(desc(recoveryAuditLogs.timestamp))
      .limit(20);
    return { logs };
  })

  // "The Grok Moment" Trigger - simulate an inbound cancellation SMS/Call
  .post(
    "/simulate/cancel-and-recover",
    async ({ body, set }) => {
      const { appointmentId } = body as { appointmentId?: string };
      if (!appointmentId) {
        set.status = 400;
        return { error: "appointmentId is required" };
      }

      const result = await handleProcessCancellation(appointmentId);
      return result;
    },
    {
      body: t.Object({
        appointmentId: t.String(),
      }),
    },
  )

  // Reset schedule for testing / live demos
  .post("/simulate/reset", async () => {
    // Clean and re-seed
    const today = new Date().toISOString().split("T")[0];
    await db.delete(appointments);
    await db.delete(waitlist);
    await db.delete(recoveryAuditLogs);

    await db.insert(appointments).values([
      {
        id: "apt_0900",
        patientName: "Sarah Jenkins",
        patientPhone: "+1 (555) 234-8901",
        isNewPatient: false,
        insuranceProvider: "Delta Dental",
        reason: "Routine Cleaning & Polishing",
        date: today,
        timeSlot: "09:00 AM",
        status: "confirmed",
        notes: "Regular 6-month checkup.",
      },
      {
        id: "apt_1100",
        patientName: "Michael Chang",
        patientPhone: "+1 (555) 345-6789",
        isNewPatient: true,
        insuranceProvider: "MetLife",
        reason: "Tooth Sensitivity & Crown Evaluation",
        date: today,
        timeSlot: "11:00 AM",
        status: "confirmed",
        notes: "Cold water tooth sensitivity.",
      },
      {
        id: "apt_target_2pm",
        patientName: "Emily Davis",
        patientPhone: "+1 (555) 876-5432",
        isNewPatient: false,
        insuranceProvider: "Cigna Dental",
        reason: "6-Month Hygiene & Cavity Check",
        date: today,
        timeSlot: "02:00 PM",
        status: "confirmed",
        notes: "Target demo slot for cancellation.",
      },
      {
        id: "apt_1600",
        patientName: "David Miller",
        patientPhone: "+1 (555) 432-1098",
        isNewPatient: false,
        insuranceProvider: "Guardian",
        reason: "Deep Cleaning (Quadrant 1)",
        date: today,
        timeSlot: "04:00 PM",
        status: "confirmed",
        notes: "Perio maintenance.",
      },
    ]);

    await db.insert(waitlist).values([
      {
        id: "wait_01",
        patientName: "Robert Vance",
        patientPhone: "+1 (555) 678-1234",
        preferredDate: today,
        preferredTimeSlot: "02:00 PM",
        reason: "Urgent Chipped Front Incisor",
        insuranceProvider: "Delta Dental",
        status: "waiting",
      },
      {
        id: "wait_02",
        patientName: "Jessica Lee",
        patientPhone: "+1 (555) 987-6543",
        preferredDate: today,
        preferredTimeSlot: "02:00 PM",
        reason: "Wisdom Tooth Ache",
        insuranceProvider: "Aetna",
        status: "waiting",
      },
      {
        id: "wait_03",
        patientName: "Liam O'Connor",
        patientPhone: "+1 (555) 456-7890",
        preferredDate: today,
        preferredTimeSlot: "any",
        reason: "Filling Came Loose",
        insuranceProvider: "Self-pay",
        status: "waiting",
      },
    ]);

    return { success: true, message: "Demo schedule and waitlist reset!" };
  })

  // Vapi Webhook endpoint for mid-call tool execution & summaries
  .post("/vapi/webhook", async ({ body, set }) => {
    try {
      const parseResult = vapiWebhookSchema.safeParse(body);
      if (!parseResult.success) {
        set.status = 400;
        return {
          error: "Invalid Vapi webhook payload",
          details: parseResult.error.format(),
        };
      }

      const { message } = parseResult.data;
      console.log(`[Vapi Webhook] Received event: ${message.type}`);

      // 1. Mid-Call Tool Calls ("tool-calls")
      if (message.type === "tool-calls" && Array.isArray(message.toolCalls)) {
        const results = [];

        for (const toolCall of message.toolCalls) {
          const toolName = toolCall.function.name;
          const toolArgs = toolCall.function.arguments;
          console.log(`[Vapi Tool Call] Executing: ${toolName}`);

          if (toolName === "check_availability") {
            const res = await handleCheckAvailability(toolArgs);
            results.push({
              toolCallId: toolCall.id,
              result: res,
            });
          } else if (toolName === "book_appointment") {
            const res = await handleBookAppointment(toolArgs, message.call?.id);
            results.push({
              toolCallId: toolCall.id,
              result: res,
            });
          } else if (toolName === "get_practice_info") {
            const res = await handleGetPracticeInfo(toolArgs);
            results.push({
              toolCallId: toolCall.id,
              result: res,
            });
          }
        }

        return { results };
      }

      // 2. End-of-call report
      if (message.type === "end-of-call-report") {
        const callId = message.call?.id;
        if (callId) {
          const summary =
            message.summary || message.transcript || "Call completed";
          console.log(
            `[Vapi End-of-Call] CallId: ${callId}, Summary: ${summary}`,
          );
          await db
            .update(appointments)
            .set({ notes: summary })
            .where(eq(appointments.vapiCallId, callId));
        }
        return { success: true };
      }

      return { received: true };
    } catch (err) {
      console.error("[Vapi Webhook] Server error:", err);
      set.status = 500;
      return {
        error: err instanceof Error ? err.message : "Internal server error",
      };
    }
  });

export type App = typeof app;
