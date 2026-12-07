import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { appointments, recoveryAuditLogs, waitlist } from "@/db/schema";
import {
  bookAppointmentSchema,
  checkAvailabilitySchema,
  getPracticeInfoSchema,
} from "./schema";

// Standard dental clinic working slots
const ALL_CLINICAL_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
];

export async function handleCheckAvailability(rawArgs: unknown) {
  try {
    const parsed = typeof rawArgs === "string" ? JSON.parse(rawArgs) : rawArgs;
    const input = checkAvailabilitySchema.parse(parsed || {});
    const targetDate = input.date || new Date().toISOString().split("T")[0];

    // Query existing confirmed appointments for the day
    const booked = await db
      .select({ timeSlot: appointments.timeSlot })
      .from(appointments)
      .where(
        and(
          eq(appointments.date, targetDate),
          eq(appointments.status, "confirmed"),
        ),
      );

    const bookedSlots = new Set(booked.map((b) => b.timeSlot));
    const availableSlots = ALL_CLINICAL_SLOTS.filter(
      (slot) => !bookedSlots.has(slot),
    );

    return {
      date: targetDate,
      totalAvailable: availableSlots.length,
      availableSlots:
        availableSlots.length > 0 ? availableSlots : ["No slots open today"],
      recommendation:
        availableSlots.length > 0
          ? `We have openings at ${availableSlots.slice(0, 3).join(", ")}.`
          : "Today is fully booked, but we can place the patient on our priority waitlist for quick recovery.",
    };
  } catch (err) {
    console.error("[Tool checkAvailability] Error:", err);
    return {
      error: "Could not fetch availability at this moment",
      fallbackSlots: ["10:00 AM", "02:00 PM"],
    };
  }
}

export async function handleBookAppointment(rawArgs: unknown, callId?: string) {
  try {
    const parsed = typeof rawArgs === "string" ? JSON.parse(rawArgs) : rawArgs;
    const input = bookAppointmentSchema.parse(parsed);

    // Double check if slot is already occupied
    const existing = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.date, input.date),
          eq(appointments.timeSlot, input.time_slot),
          eq(appointments.status, "confirmed"),
        ),
      )
      .get();

    if (existing) {
      return {
        success: false,
        message: `Sorry, ${input.time_slot} on ${input.date} was just taken. Would you like to check alternative openings?`,
      };
    }

    const appointmentId = `apt_${nanoid(8)}`;
    await db.insert(appointments).values({
      id: appointmentId,
      patientName: input.patient_name,
      patientPhone: input.patient_phone,
      isNewPatient: input.is_new_patient,
      insuranceProvider: input.insurance_provider,
      reason: input.reason,
      date: input.date,
      timeSlot: input.time_slot,
      status: "confirmed",
      vapiCallId: callId || null,
      notes: input.notes || "Booked via Vapi Voice Receptionist",
    });

    return {
      success: true,
      appointmentId,
      confirmation: `Appointment confirmed for ${input.patient_name} on ${input.date} at ${input.time_slot}.`,
      instructions: input.is_new_patient
        ? "As a new patient, please arrive 10 minutes early with your photo ID and dental insurance card."
        : "Looking forward to seeing you at your scheduled checkup.",
    };
  } catch (err) {
    console.error("[Tool bookAppointment] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to book appointment",
    };
  }
}

export async function handleGetPracticeInfo(rawArgs: unknown) {
  const parsed = typeof rawArgs === "string" ? JSON.parse(rawArgs) : rawArgs;
  const input = getPracticeInfoSchema.parse(parsed || {});

  switch (input.topic) {
    case "insurance":
      return {
        acceptedInsurances: [
          "Delta Dental",
          "MetLife",
          "Cigna Dental",
          "Aetna",
          "Guardian",
          "United Concordia",
        ],
        selfPayDiscount:
          "For patients without insurance, we offer a $149 New Patient Special which includes comprehensive exam, digital X-rays, and standard cleaning.",
      };
    case "hours":
      return {
        hours:
          "Monday through Friday: 8:00 AM – 5:00 PM. Saturday: 9:00 AM – 1:00 PM (Emergency & Hygiene only). Closed Sundays.",
      };
    case "location":
      return {
        address: "450 Sutter Medical Pavilion, Suite 800, San Francisco, CA",
        parking:
          "Complimentary 2-hour patient parking validation available in the attached medical garage.",
      };
    case "emergency_policy":
      return {
        policy:
          "Same-day emergency dental appointments are guaranteed for active infections, severe trauma, or uncontrollable pain. We reserve emergency buffer chairs daily.",
      };
    default:
      return {
        clinicName: "Apex Family Dental Practice",
        leadDentist: "Dr. Elena Vance, DDS",
        services: [
          "Preventive hygiene",
          "Cavity fillings",
          "Crowns & Bridges",
          "Root Canals",
          "Teeth Whitening",
          "Emergency Pain Relief",
        ],
      };
  }
}

/**
 * Handle Cancellation & Instant Waitlist Recovery ("The Grok Moment")
 */
export async function handleProcessCancellation(appointmentId: string) {
  const apt = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .get();

  if (!apt) {
    return { success: false, error: "Appointment not found" };
  }

  // 1. Mark appointment as cancelled
  await db
    .update(appointments)
    .set({ status: "cancelled" })
    .where(eq(appointments.id, appointmentId));

  // Log cancellation
  await db.insert(recoveryAuditLogs).values({
    id: `log_${nanoid(8)}`,
    appointmentId: apt.id,
    originalPatient: apt.patientName,
    slot: apt.timeSlot,
    date: apt.date,
    action: "cancellation_detected",
    message: `Patient ${apt.patientName} cancelled ${apt.timeSlot} slot on ${apt.date}. Initiating autonomous recovery...`,
  });

  // 2. Scan waitlist for matching candidate
  const candidate = await db
    .select()
    .from(waitlist)
    .where(
      and(eq(waitlist.status, "waiting"), eq(waitlist.preferredDate, apt.date)),
    )
    .get();

  if (!candidate) {
    return {
      success: true,
      freedSlot: apt.timeSlot,
      date: apt.date,
      recovered: false,
      message: `Slot ${apt.timeSlot} freed. No waiting patient matched this specific window.`,
    };
  }

  // 3. Auto-recover: Book waitlist patient into the freed chair
  const recoveryAptId = `apt_${nanoid(8)}`;
  await db.insert(appointments).values({
    id: recoveryAptId,
    patientName: candidate.patientName,
    patientPhone: candidate.patientPhone,
    isNewPatient: false,
    insuranceProvider: candidate.insuranceProvider,
    reason: candidate.reason,
    date: apt.date,
    timeSlot: apt.timeSlot,
    status: "confirmed",
    notes: `Recovered automatically from waitlist (Freed by ${apt.patientName})`,
    recoveredByWaitlistId: candidate.id,
  });

  // Update waitlist item status to claimed
  await db
    .update(waitlist)
    .set({
      status: "claimed",
      offeredAt: new Date().toISOString(),
    })
    .where(eq(waitlist.id, candidate.id));

  // Link back to original cancelled appointment
  await db
    .update(appointments)
    .set({ recoveredByWaitlistId: candidate.id })
    .where(eq(appointments.id, appointmentId));

  // Log recovery audit
  await db.insert(recoveryAuditLogs).values({
    id: `log_${nanoid(8)}`,
    appointmentId: recoveryAptId,
    originalPatient: apt.patientName,
    slot: apt.timeSlot,
    date: apt.date,
    action: "slot_recovered",
    message: `✅ Empty chair saved! Waitlisted patient ${candidate.patientName} (${candidate.patientPhone}) successfully assigned to freed ${apt.timeSlot} slot.`,
  });

  return {
    success: true,
    freedSlot: apt.timeSlot,
    date: apt.date,
    recovered: true,
    cancelledPatient: apt.patientName,
    recoveredPatient: candidate.patientName,
    reason: candidate.reason,
  };
}
