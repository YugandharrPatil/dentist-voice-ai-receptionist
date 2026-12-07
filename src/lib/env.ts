import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    VAPI_PRIVATE_KEY: z.string().optional(),
    TURSO_DATABASE_URL: z.string().default("file:local.db"),
    TURSO_API_KEY: z.string().optional().default(""),
    TELNYX_API_KEY: z.string().optional(),
    TELNYX_PHONE_NUMBER: z.string().optional(),
    TELEGRAM_BOT_TOKEN: z.string().optional(),
    TELEGRAM_CHAT_ID: z.string().optional(),
    APP_URL: z.string().default("http://localhost:3000"),
    PRACTICE_NAME: z.string().default("Apex Family Dental"),
  },
  client: {
    NEXT_PUBLIC_VAPI_PUBLIC_KEY: z.string().optional(),
    NEXT_PUBLIC_VAPI_ASSISTANT_ID: z.string().optional(),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_VAPI_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY,
    NEXT_PUBLIC_VAPI_ASSISTANT_ID: process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID,
  },
});
