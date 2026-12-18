import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { checkAnimation, startAnimation } from "@/lib/animate.functions";
import { mediaPath } from "@/lib/media";

/** "Animate with AI": turns one uploaded photo into a 5-second clip. */
export function AnimateWithAi({ photo, video, description, onVideo }: { photo: string | undefined; video: string | undefined; description: string | undefined; onVideo: (url: string | undefined) => void }) {
  const start = useServerFn(startAnimation);
  const check = useServerFn(checkAnimation);
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [starting, setStarting] = useState(false);
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);
  useEffect(() => {
    if (!jobId) return;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const r = await check({ data: { jobId } });
        if (!live.current) return;
        if (r.status === "completed" && r.url) { onVideo(r.url); setJobId(null); toast.success("Your 5-second video is ready"); return; }
        if (r.status === "failed") { setJobId(null); toast.error(r.error ?? "The animation failed."); return; }
        setProgress(r.progress ?? 0);
      } catch { /* keep polling; the job may still finish */ }
      timer = setTimeout(() => { void poll(); }, 5000);
    };
    timer = setTimeout(() => { void poll(); }, 5000);
    return () => clearTimeout(timer);
  }, [jobId, check, onVideo]);

  const path = mediaPath(photo);
  async function animate() {
    if (!path) return;
    setStarting(true);
    try {
      const r = await start({ data: { path, description } });
      if ("error" in r && r.error) toast.error(r.error);
      else if ("jobId" in r && r.jobId) { setProgress(0); setJobId(r.jobId); }
    } catch { toast.error("Couldn't start the animation. Please try again."); }
    finally { setStarting(false); }
  }
  if (!photo) return null;
  return (
    <div className="flex flex-col gap-2">
      {video && <div className="relative overflow-hidden rounded-lg"><video src={video} className="aspect-square w-full object-cover" autoPlay muted loop playsInline aria-label="AI animated video" />
        <Button type="button" size="sm" variant="secondary" className="absolute right-2 top-2" onClick={() => onVideo(undefined)}><Trash2 />Remove video</Button></div>}
      <Button type="button" variant="outline" disabled={!path || starting || !!jobId} onClick={() => void animate()}>
        <Sparkles />{jobId ? `Animating… ${Math.round(progress)}%` : starting ? "Starting…" : video ? "Animate again with AI" : "Animate with AI"}
      </Button>
      {jobId && <p className="text-xs text-muted-foreground">This takes about 1–2 minutes. Keep this page open.</p>}
    </div>
  );
}
