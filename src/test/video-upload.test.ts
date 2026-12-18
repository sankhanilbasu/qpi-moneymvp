import { describe, expect, it } from "vitest";
import { videoUploadError } from "@/lib/media";

describe("Storefront video uploads", () => {
  it("accepts existing MP4, WebM and MOV videos", () => {
    for (const type of ["video/mp4", "video/webm", "video/quicktime"]) expect(videoUploadError({ type, size: 1000 })).toBeNull();
  });
  it("rejects non-video files", () => {
    expect(videoUploadError({ type: "image/jpeg", size: 1000 })).toBe("Please choose an MP4, WebM or MOV video.");
  });
  it("enforces the media bucket's 20 MB limit", () => {
    expect(videoUploadError({ type: "video/mp4", size: 20 * 1024 * 1024 })).toBeNull();
    expect(videoUploadError({ type: "video/mp4", size: 20 * 1024 * 1024 + 1 })).toBe("Please choose a video smaller than 20 MB.");
  });
  it("rejects empty videos", () => {
    expect(videoUploadError({ type: "video/mp4", size: 0 })).toBe("That video is empty. Please choose another file.");
  });
});