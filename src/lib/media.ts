import { supabase } from "@/integrations/supabase/client";
import { newId } from "./sandbox-store";

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/** Downscales a picked photo to a JPEG blob. */
function toJpeg(file: File, max: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error("That image could not be read."))), "image/jpeg", 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That image could not be read.")); };
    img.src = url;
  });
}

/** Uploads a photo to the signed-in user's media folder and returns a long-lived link. */
export async function uploadPhoto(file: File, max = 1280): Promise<string> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Please sign in again to upload photos.");
  const blob = await toJpeg(file, max);
  const path = `${auth.user.id}/${newId("img")}.jpg`;
  const { error } = await supabase.storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw new Error("Photo upload failed. Please try again.");
  const { data, error: signError } = await supabase.storage.from("media").createSignedUrl(path, TEN_YEARS);
  if (signError || !data) throw new Error("Photo upload failed. Please try again.");
  return data.signedUrl;
}

/** Extracts the storage path from a media link, or null for other links. */
export function mediaPath(url: string | undefined): string | null {
  if (!url) return null;
  const m = /\/object\/sign\/media\/([^?]+)/.exec(url);
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}
