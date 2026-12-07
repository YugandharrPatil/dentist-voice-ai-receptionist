import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const appointments = sqliteTable("appointments", {
  id: text("id").primaryKey(), // e.g. apt_xxx
  patientName: text("patient_name").notNull(),
  patientPhone: text("patient_phone").notNull(),
  isNewPatient: integer("is_new_patient", { mode: "boolean" })
    .default(false)
    .notNull(),
  insuranceProvider: text("insurance_provider").default("Self-pay"),
  reason: text("reason").notNull(), // 'cleaning', 'toothache', 'consultation', 'emergency'
  date: text("date").notNull(), // 'YYYY-MM-DD'
  timeSlot: text("time_slot").notNull(), // '09:00 AM', '02:00 PM', etc.
  status: text("status", {
    enum: ["confirmed", "cancelled", "rescheduled", "completed"],
  })
    .default("confirmed")
    .notNull(),
  vapiCallId: text("vapi_call_id"),
  notes: text("notes"),
  recoveredByWaitlistId: text("recovered_by_waitlist_id"),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`).notNull(),
});

export const waitlist = sqliteTable("waitlist", {
  id: text("id").primaryKey(), // e.g. wait_xxx
  patientName: text("patient_name").notNull(),
  patientPhone: text("patient_phone").notNull(),
  preferredDate: text("preferred_date").notNull(), // 'YYYY-MM-DD'
  preferredTimeSlot: text("preferred_time_slot").notNull(), // '02:00 PM' or 'any'
  reason: text("reason").notNull(),
  insuranceProvider: text("insurance_provider").default("Self-pay"),
  status: text("status", {
    enum: ["waiting", "offered", "claimed", "expired"],
  })
    .default("waiting")
    .notNull(),
  offeredAt: text("offered_at"),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`).notNull(),
});

export const recoveryAuditLogs = sqliteTable("recovery_audit_logs", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id").notNull(),
  originalPatient: text("original_patient").notNull(),
  slot: text("slot").notNull(),
  date: text("date").notNull(),
  action: text("action").notNull(), // 'cancellation_detected', 'waitlist_offered', 'slot_recovered'
  message: text("message").notNull(),
  timestamp: text("timestamp").default(sql`(CURRENT_TIMESTAMP)`).notNull(),
});
