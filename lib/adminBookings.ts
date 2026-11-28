import type { Types } from "mongoose";
import connectDB from "@/lib/mongodb";
import Booking, { type IBooking } from "@/models/Booking";
import "@/models/Listing"; // registers the models so populate() works
import User from "@/models/User";
import { nightsBetween } from "@/types/property";

export type AdminBookingFilter = "confirmed" | "pending_payment" | "cancelled" | "refund";
export const ADMIN_BOOKING_FILTERS: { key: AdminBookingFilter; label: string }[] = [
  { key: "confirmed", label: "Paid" },
  { key: "pending_payment", label: "Awaiting payment" },
  { key: "cancelled", label: "Cancelled" },
  { key: "refund", label: "Needs refund" },
];

const MAX_ROWS = 200;

const filterQuery = (f: AdminBookingFilter) =>
  f === "refund" ? { refundNeeded: true } : { status: f, refundNeeded: { $ne: true } };

export interface AdminBookingRow {
  id: string;
  reference: string;
  listingId: string;
  listingName: string;
  city: string;
  ownerEmail: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  amount: number; // total the guest paid, NGN
  commission: number; // Avenir's commission, NGN
  status: "pending_payment" | "confirmed" | "cancelled";
  refundNeeded: boolean;
  createdAt: string;
}

type Populated = Omit<IBooking, "user" | "listing"> & {
  _id: Types.ObjectId;
  createdAt: Date;
  user: { email?: string } | null;
  listing: { _id: Types.ObjectId; name: string; location?: { city?: string }; owner?: { email?: string } | null } | null;
};

/** Every guest booking on the site, newest first (the latest 200 of the chosen kind). */
export async function getAdminBookings(filter: AdminBookingFilter, q?: string) {
  await connectDB();
  const query: Record<string, unknown> = filterQuery(filter);

  const term = (q ?? "").trim();
  if (term) {
    const safe = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const userIds = await User.find({ email: { $regex: safe, $options: "i" } }).distinct("_id");
    query.$or = [{ user: { $in: userIds } }, { paystackReference: { $regex: safe, $options: "i" } }];
  }

  const docs = await Booking.find(query)
    .sort({ createdAt: -1 })
    .limit(MAX_ROWS)
    .populate("user", "email")
    .populate({ path: "listing", select: "name location owner", populate: { path: "owner", select: "email" } })
    .lean<Populated[]>();

  const rows: AdminBookingRow[] = docs.map((b) => ({
    id: String(b._id),
    reference: b.paystackReference,
    listingId: b.listing ? String(b.listing._id) : "",
    listingName: b.listing?.name ?? "Deleted listing",
    city: b.listing?.location?.city ?? "",
    ownerEmail: b.listing?.owner?.email ?? "Unknown",
    guestEmail: b.user?.email ?? "Unknown",
    checkIn: b.checkIn,
    checkOut: b.checkOut,
    nights: nightsBetween(b.checkIn, b.checkOut),
    guests: b.guests,
    amount: b.amount ?? 0,
    commission: b.commission ?? 0,
    status: b.status,
    refundNeeded: !!b.refundNeeded,
    createdAt: b.createdAt.toISOString(),
  }));
  return { rows, capped: docs.length === MAX_ROWS };
}

/** The numbers at the top of the admin Bookings page. */
export async function getAdminBookingStats() {
  await connectDB();
  const [counts, paid] = await Promise.all([
    Promise.all(ADMIN_BOOKING_FILTERS.map((f) => Booking.countDocuments(filterQuery(f.key)))),
    Booking.aggregate<{ _id: null; amount: number; commission: number }>([
      { $match: filterQuery("confirmed") },
      { $group: { _id: null, amount: { $sum: "$amount" }, commission: { $sum: "$commission" } } },
    ]),
  ]);
  return {
    counts: Object.fromEntries(ADMIN_BOOKING_FILTERS.map((f, i) => [f.key, counts[i]])) as Record<AdminBookingFilter, number>,
    paidTotal: paid[0]?.amount ?? 0,
    commissionTotal: paid[0]?.commission ?? 0,
  };
}
