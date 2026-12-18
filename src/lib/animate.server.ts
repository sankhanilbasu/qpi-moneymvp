import { downloadVideo, generateVideo, getVideo, GatewayError } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Db = SupabaseClient<Database>;
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
const PROMPT = "Animate this storefront or product photo into a smooth, realistic 5-second clip. Keep the subject, colours and framing faithful to the photo; add gentle natural motion and a slow cinematic camera push-in. No text, logos or new people.";

function animationPrompt(description: string | undefined): string {
  const direction = description?.trim();
  if (!direction) return PROMPT;
  return `Animate this photo into a smooth, realistic 5-second clip. Use this storefront or offer description as the creative direction for the scene and motion:\n\n${direction}\n\nKeep the original subject, architecture, proportions and colours consistent. Do not add captions, watermarks or logos.`;
}

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function startJob(db: Db, userId: string, path: string, description: string | undefined) {
  if (!path.startsWith(`${userId}/`)) throw new Error("You can only animate your own photos.");
  const { data: file, error } = await db.storage.from("media").download(path);
  if (error || !file) throw new Error("That photo could not be found.");
  try {
    const job = await generateVideo({
      model: "google/gemini-omni-1.2-flash",
      input: [{ type: "image", data: toBase64(await file.arrayBuffer()), mime_type: file.type || "image/jpeg" }, { type: "text", text: animationPrompt(description) }],
      response_format: { type: "video", duration: "5s", resolution: "720p" },
    });
    const { data: row, error: insertError } = await db.from("video_jobs").insert({ user_id: userId, gateway_id: job.id }).select("id").single();
    if (insertError || !row) throw new Error("Could not start the animation.");
    return { jobId: row.id };
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("Video start failed", e.code, e.httpStatus, e.ids);
      if (e.httpStatus === 429) return { error: "Another animation is still running. Please wait for it to finish." };
      if (e.httpStatus === 402) return { error: "AI credits have run out for this workspace." };
      return { error: "The AI couldn't start this animation. Please try again." };
    }
    throw e;
  }
}

export async function checkJob(db: Db, userId: string, jobId: string): Promise<{ status: "running" | "completed" | "failed"; progress?: number; url?: string; error?: string }> {
  const { data: row } = await db.from("video_jobs").select("*").eq("id", jobId).maybeSingle();
  if (!row) return { status: "failed", error: "Animation not found." };
  if (row.status === "completed" && row.video_url) return { status: "completed", url: row.video_url };
  if (row.status === "failed") return { status: "failed", error: row.error ?? "The animation failed." };
  const job = (await getVideo(row.gateway_id)) as { status?: string; progress?: number; error?: { message?: string } };
  if (job.status === "failed") {
    await db.from("video_jobs").update({ status: "failed", error: "The AI couldn't animate this photo." }).eq("id", jobId);
    console.error("Video job failed", job.error);
    return { status: "failed", error: "The AI couldn't animate this photo. Try a different one." };
  }
  if (job.status !== "completed") return { status: "running", progress: job.progress ?? 0 };
  const bin = await downloadVideo(row.gateway_id);
  const path = `${userId}/videos/${jobId}.mp4`;
  const { error: upErr } = await db.storage.from("media").upload(path, await bin.arrayBuffer(), { contentType: "video/mp4", upsert: true });
  if (upErr) throw new Error("Could not save the video.");
  const { data: signed } = await db.storage.from("media").createSignedUrl(path, TEN_YEARS);
  if (!signed) throw new Error("Could not save the video.");
  await db.from("video_jobs").update({ status: "completed", video_url: signed.signedUrl }).eq("id", jobId);
  return { status: "completed", url: signed.signedUrl };
}
