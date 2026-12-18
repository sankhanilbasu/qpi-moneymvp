import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkJob, startJob } from "./animate.server";

export const startAnimation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ path: z.string().min(3).max(300), description: z.string().max(4000).optional() }).parse(d))
  .handler(async ({ data, context }) => startJob(context.supabase, context.userId, data.path, data.description));

export const checkAnimation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ jobId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => checkJob(context.supabase, context.userId, data.jobId));
