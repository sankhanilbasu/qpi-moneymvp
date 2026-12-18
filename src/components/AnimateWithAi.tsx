import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { checkAnimation, startAnimation } from "@/lib/animate.functions";
import { mediaPath, uploadVideo } from "@/lib/media";

/** "Animate with AI": turns one uploaded photo into a 5-second clip. */
export function AnimateWithAi({ photo, video, description, onVideo, allowUpload = false }: { photo: string | undefined; video: string | undefined; description: string | undefined; onVideo: (url: string | undefined) => void; allowUpload?: boolean }) {
  const start = useServerFn(startAnimation);
  const check = useServerFn(checkAnimation);
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [starting, setStarting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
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
  async function upload(file: File) {
    setUploading(true);
    try { onVideo(await uploadVideo(file)); toast.success("Your video is ready"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Video upload failed. Please try again."); }
    finally { setUploading(false); }
  }
  if (!photo && !allowUpload) return null;
  return (
    <div className="flex flex-col gap-2">
      {video && <div className="relative overflow-hidden rounded-lg"><video src={video} poster={photo} className="aspect-square w-full object-cover" controls={allowUpload} preload={allowUpload ? "none" : "auto"} autoPlay={!allowUpload} muted={!allowUpload} loop={!allowUpload} playsInline aria-label={allowUpload ? "Storefront video" : "AI animated video"} />
        <Button type="button" size="sm" variant="secondary" className="absolute right-2 top-2" onClick={() => onVideo(undefined)}><Trash2 />Remove video</Button></div>}
      <Button type="button" variant="outline" disabled={!path || starting || !!jobId || uploading} onClick={() => void animate()}>
        <Sparkles />{jobId ? `Animating… ${Math.round(progress)}%` : starting ? "Starting…" : video ? "Animate again with AI" : "Animate with AI"}
      </Button>
      {allowUpload && <>
        <p className="text-xs text-muted-foreground">Animate your photo with AI, or upload a video you already have.</p>
        <input ref={picker} type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" className="sr-only" aria-label="Upload storefront video" disabled={uploading || starting || !!jobId} onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
        <Button type="button" variant="outline" disabled={uploading || starting || !!jobId} onClick={() => picker.current?.click()}><Upload />{uploading ? "Uploading video…" : video ? "Change your video" : "Upload your own video"}</Button>
        <p className="text-xs text-muted-foreground">MP4, WebM or MOV · up to 20 MB. No photo needed for your own video.</p>
      </>}
      {jobId && <p className="text-xs text-muted-foreground">This takes about 1–2 minutes. Keep this page open.</p>}
    </div>
  );
}
