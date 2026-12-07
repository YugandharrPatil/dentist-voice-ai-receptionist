import { sql } from "drizzle-orm";
import { db } from "../src/db";

async function main() {
  console.log("Checking and initializing tables...");
  await db.run(sql`
		CREATE TABLE IF NOT EXISTS appointments (
			id TEXT PRIMARY KEY,
			patient_name TEXT NOT NULL,
			patient_phone TEXT NOT NULL,
			is_new_patient INTEGER DEFAULT 0 NOT NULL,
			insurance_provider TEXT DEFAULT 'Self-pay',
			reason TEXT NOT NULL,
			date TEXT NOT NULL,
			time_slot TEXT NOT NULL,
			status TEXT DEFAULT 'confirmed' NOT NULL,
			vapi_call_id TEXT,
			notes TEXT,
			recovered_by_waitlist_id TEXT,
			created_at TEXT DEFAULT (CURRENT_TIMESTAMP) NOT NULL
		);
	`);

  await db.run(sql`
		CREATE TABLE IF NOT EXISTS waitlist (
			id TEXT PRIMARY KEY,
			patient_name TEXT NOT NULL,
			patient_phone TEXT NOT NULL,
			preferred_date TEXT NOT NULL,
			preferred_time_slot TEXT NOT NULL,
			reason TEXT NOT NULL,
			insurance_provider TEXT DEFAULT 'Self-pay',
			status TEXT DEFAULT 'waiting' NOT NULL,
			offered_at TEXT,
			created_at TEXT DEFAULT (CURRENT_TIMESTAMP) NOT NULL
		);
	`);

  await db.run(sql`
		CREATE TABLE IF NOT EXISTS recovery_audit_logs (
			id TEXT PRIMARY KEY,
			appointment_id TEXT NOT NULL,
			original_patient TEXT NOT NULL,
			slot TEXT NOT NULL,
			date TEXT NOT NULL,
			action TEXT NOT NULL,
			message TEXT NOT NULL,
			timestamp TEXT DEFAULT (CURRENT_TIMESTAMP) NOT NULL
		);
	`);

  console.log("✅ Tables initialized successfully.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
