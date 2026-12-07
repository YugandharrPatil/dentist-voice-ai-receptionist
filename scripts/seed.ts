import { nanoid } from "nanoid";
import { db } from "../src/db";
import { appointments, recoveryAuditLogs, waitlist } from "../src/db/schema";

async function seed() {
  console.log("Seeding initial mock dental schedule...");

  // Today's date YYYY-MM-DD
  const today = new Date().toISOString().split("T")[0];

  // Clean existing demo data
  await db.delete(appointments);
  await db.delete(waitlist);
  await db.delete(recoveryAuditLogs);

  // Insert realistic appointments for today
  await db.insert(appointments).values([
    {
      id: `apt_${nanoid(8)}`,
      patientName: "Sarah Jenkins",
      patientPhone: "+1 (555) 234-8901",
      isNewPatient: false,
      insuranceProvider: "Delta Dental",
      reason: "Routine Cleaning & Polishing",
      date: today,
      timeSlot: "09:00 AM",
      status: "confirmed",
      notes: "Regular 6-month checkup. Needs bitewing X-rays.",
    },
    {
      id: `apt_${nanoid(8)}`,
      patientName: "Michael Chang",
      patientPhone: "+1 (555) 345-6789",
      isNewPatient: true,
      insuranceProvider: "MetLife",
      reason: "Tooth Sensitivity & Crown Evaluation",
      date: today,
      timeSlot: "11:00 AM",
      status: "confirmed",
      notes: "Upper right molar sensitivity when drinking cold water.",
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
      notes: "Scheduled chair #2 with Dr. Carter.",
    },
    {
      id: `apt_${nanoid(8)}`,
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

  // Insert waitlist patients eager to take an earlier opening
  await db.insert(waitlist).values([
    {
      id: `wait_${nanoid(8)}`,
      patientName: "Robert Vance",
      patientPhone: "+1 (555) 678-1234",
      preferredDate: today,
      preferredTimeSlot: "02:00 PM",
      reason: "Urgent Chipped Front Incisor",
      insuranceProvider: "Delta Dental",
      status: "waiting",
    },
    {
      id: `wait_${nanoid(8)}`,
      patientName: "Jessica Lee",
      patientPhone: "+1 (555) 987-6543",
      preferredDate: today,
      preferredTimeSlot: "02:00 PM",
      reason: "Wisdom Tooth Ache",
      insuranceProvider: "Aetna",
      status: "waiting",
    },
    {
      id: `wait_${nanoid(8)}`,
      patientName: "Liam O'Connor",
      patientPhone: "+1 (555) 456-7890",
      preferredDate: today,
      preferredTimeSlot: "any",
      reason: "Filling Came Loose",
      insuranceProvider: "Self-pay",
      status: "waiting",
    },
  ]);

  console.log("✅ Seed completed successfully with demo schedule & waitlist!");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
