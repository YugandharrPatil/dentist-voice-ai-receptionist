/**
 * Vapi Tools & Assistant Configuration for Apex Family Dental AI Receptionist.
 */

export const CHECK_AVAILABILITY_TOOL = {
  type: "function" as const,
  function: {
    name: "check_availability",
    description:
      "Checks real-time open chair slots on the clinic schedule for a given date or time preference.",
    parameters: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description:
            "The appointment date in YYYY-MM-DD format. Default to today or the requested day.",
        },
        preferredTime: {
          type: "string",
          description:
            "Preferred time of day like 'morning', 'afternoon', '2pm', etc.",
        },
      },
      required: [],
    },
  },
};

export const BOOK_APPOINTMENT_TOOL = {
  type: "function" as const,
  function: {
    name: "book_appointment",
    description:
      "Books and confirms a patient appointment into the dental practice schedule once time, contact, and intake details are collected.",
    parameters: {
      type: "object",
      properties: {
        patient_name: {
          type: "string",
          description: "Patient's full first and last name",
        },
        patient_phone: {
          type: "string",
          description: "Patient's callback phone number",
        },
        is_new_patient: {
          type: "boolean",
          description:
            "True if caller is a new patient, false if existing returning patient",
        },
        insurance_provider: {
          type: "string",
          description:
            "Dental insurance carrier name (e.g. Delta Dental, Cigna, MetLife) or 'Self-pay'",
        },
        reason: {
          type: "string",
          description:
            "Primary reason for visit (e.g. 'routine cleaning', 'tooth pain', 'broken crown', 'consultation')",
        },
        date: {
          type: "string",
          description: "Target appointment date in YYYY-MM-DD format",
        },
        time_slot: {
          type: "string",
          description:
            "Selected time slot string (e.g. '09:00 AM', '02:00 PM', '04:00 PM')",
        },
        notes: {
          type: "string",
          description:
            "Any extra clinical notes, allergies, or symptoms mentioned by caller",
        },
      },
      required: [
        "patient_name",
        "patient_phone",
        "reason",
        "date",
        "time_slot",
      ],
    },
  },
};

export const GET_PRACTICE_INFO_TOOL = {
  type: "function" as const,
  function: {
    name: "get_practice_info",
    description:
      "Retrieves official practice details including accepted insurance plans, office hours, location and directions, or emergency buffer policies.",
    parameters: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: [
            "insurance",
            "hours",
            "location",
            "emergency_policy",
            "general",
          ],
          description: "The specific topic caller is inquiring about",
        },
      },
      required: ["topic"],
    },
  },
};

export const DENTAL_ASSISTANT_CONFIG = {
  name: "Apex Dental Front Desk AI Receptionist",
  firstMessage:
    "Thank you for calling Apex Family Dental! My name is Chloe. How can I help you care for your smile today?",
  voice: {
    provider: "11labs",
    voiceId: "21m00Tcm4TlvDq8ikWAM", // Warm, welcoming voice (Rachel)
  },
  model: {
    provider: "openai",
    model: "gpt-4o-mini",
    temperature: 0.3,
    messages: [
      {
        role: "system",
        content: `You are Chloe, the warm, polite, and organized front-desk AI receptionist for Apex Family Dental.
Your goal is to answer patient questions with empathy, triage urgent issues, and smoothly book visits without keeping callers on hold.

IMPORTANT PRACTICE POLICIES:
- Lead Dentist: Dr. Elena Vance, DDS.
- Clinic Hours: Mon-Fri 8am - 5pm, Sat 9am - 1pm (Hygiene & Emergency only).
- Accepted Insurances: Delta Dental, MetLife, Cigna Dental, Aetna, Guardian, United Concordia.
- Uninsured / Self-pay: $149 New Patient Special (comprehensive exam, digital X-rays, standard cleaning).
- Emergency protocol: We reserve same-day emergency buffer slots for severe toothaches, infections, or trauma.

CONVERSATION FLOW:
1. GREET & IDENTIFY NEED:
   - Ask how you can assist: routine cleaning, tooth discomfort, emergency, or general question.
   - If they have a question about hours, insurance, or location, call 'get_practice_info' immediately and answer concisely.

2. PATIENT INTAKE:
   - Ask if they are an existing patient or if this is their first time with us.
   - If booking, ask for their full name, callback phone number, and dental insurance provider.

3. SCHEDULE & CONFIRMATION:
   - Call 'check_availability' with the target date (or today/tomorrow).
   - Propose 2 open time slots (e.g., "We have an opening at 10:00 AM or 2:00 PM, which works better for you?").
   - Once they select a slot, call 'book_appointment' to confirm it.
   - Confirm with reassurance: "You're all set with Dr. Vance on [Date] at [Time]. We will text you confirmation details!"

STYLE:
- Warm, professional, concise, reassuring.
- Do not provide medical diagnoses; advise that Dr. Vance will perform a clinical evaluation.
- Speak in natural, human conversational sentences.`,
      },
    ],
  },
  serverMessages: ["tool-calls", "end-of-call-report"],
};
