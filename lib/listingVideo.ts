import cloudinary from "@/lib/cloudinary";
import { MAX_VIDEO_MB, VIDEO_FOLDER } from "@/types/property";

/**
 * Checks a video an owner uploaded straight to Cloudinary and returns its safe URL.
 * The browser can't be trusted on size, so we ask Cloudinary itself.
 */
export async function checkListingVideo(publicId: string): Promise<{ url?: string; error?: string }> {
  if (!publicId.startsWith(`${VIDEO_FOLDER}/`) || publicId.includes("..")) return { error: "That video isn't valid." };
  try {
    const r = await cloudinary.api.resource(publicId, { resource_type: "video" });
    if (r.bytes > MAX_VIDEO_MB * 1024 * 1024) {
      await removeListingVideo(publicId);
      return { error: `Video must be under ${MAX_VIDEO_MB}MB.` };
    }
    return { url: r.secure_url as string };
  } catch {
    return { error: "We couldn't find that video. Upload it again." };
  }
}

/** Deletes a video from Cloudinary. Best effort: a failure here never blocks the owner. */
export async function removeListingVideo(publicId?: string) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
  } catch (err) {
    console.error("Could not delete video from Cloudinary:", err);
  }
}
