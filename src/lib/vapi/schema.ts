import { z } from "zod";

/**
 * Tool 1: Check open dental chair slots
 */
export const checkAvailabilitySchema = z.object({
  date: z
    .string()
    .optional()
    .describe("Date in YYYY-MM-DD format (defaults to today)"),
  preferredTime: z
    .string()
    .optional()
    .describe(
      "Preferred time of day like 'morning', 'afternoon', or specific hour",
    ),
});

export type CheckAvailabilityInput = z.infer<typeof checkAvailabilitySchema>;

/**
 * Tool 2: Book an appointment
 */
export const bookAppointmentSchema = z.object({
  patient_name: z.string().min(1, "Patient full name is required"),
  patient_phone: z.string().min(7, "Patient callback phone is required"),
  is_new_patient: z.boolean().default(false),
  insurance_provider: z.string().default("Self-pay"),
  reason: z
    .string()
    .min(1, "Reason for visit (cleaning, toothache, exam, emergency)"),
  date: z.string().describe("Appointment date in YYYY-MM-DD format"),
  time_slot: z
    .string()
    .describe("Selected time slot, e.g. '09:00 AM' or '02:00 PM'"),
  notes: z.string().optional(),
});

export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;

/**
 * Tool 3: Practice information questions
 */
export const getPracticeInfoSchema = z.object({
  topic: z
    .enum(["insurance", "hours", "location", "emergency_policy", "general"])
    .default("general"),
});

export type GetPracticeInfoInput = z.infer<typeof getPracticeInfoSchema>;

/**
 * Vapi Webhook payload wrapper
 */
export const vapiWebhookSchema = z.object({
  message: z.object({
    type: z.string(),
    call: z
      .object({
        id: z.string().optional(),
        customer: z
          .object({
            number: z.string().optional(),
          })
          .optional(),
      })
      .optional(),
    toolCalls: z
      .array(
        z.object({
          id: z.string(),
          type: z.string().optional(),
          function: z.object({
            name: z.string(),
            arguments: z.union([z.record(z.string(), z.unknown()), z.string()]),
          }),
        }),
      )
      .optional(),
    summary: z.string().optional(),
    transcript: z.string().optional(),
  }),
});

export type VapiWebhookPayload = z.infer<typeof vapiWebhookSchema>;
