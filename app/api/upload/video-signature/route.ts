import { NextResponse } from "next/server";
import { auth } from "@/auth";
import cloudinary from "@/lib/cloudinary";
import { VIDEO_FOLDER } from "@/types/property";

const ALLOWED_FORMATS = "mp4,mov,webm";

/**
 * Videos are too big to send through this site (Vercel allows about 4.5MB per request), so the
 * owner's browser uploads them straight to Cloudinary. This gives the browser a short-lived,
 * signed permission to do that, only for owners.
 */
export async function POST() {
  const session = await auth();
  if (session?.user?.role !== "owner") {
    return NextResponse.json({ error: "Only listing accounts can upload videos." }, { status: 403 });
  }
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  if (!cloud_name || !api_key || !api_secret) {
    return NextResponse.json({ error: "Video uploads aren't configured yet." }, { status: 500 });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder: VIDEO_FOLDER, allowed_formats: ALLOWED_FORMATS };
  const signature = cloudinary.utils.api_sign_request(params, api_secret);
  return NextResponse.json({ cloudName: cloud_name, apiKey: api_key, signature, ...params });
}
