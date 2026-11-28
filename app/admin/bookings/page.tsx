import Link from "next/link";
import {
  ADMIN_BOOKING_FILTERS,
  getAdminBookings,
  getAdminBookingStats,
  type AdminBookingFilter,
  type AdminBookingRow,
} from "@/lib/adminBookings";
import { formatNaira } from "@/types/property";

export const metadata = { title: "Bookings | Avenir" };
export const dynamic = "force-dynamic";

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const shortDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function Pill({ b }: { b: AdminBookingRow }) {
  if (b.refundNeeded)
    return (
      <span className="owner-booking-pill admin-booking-pill-bad">
        Needs refund
      </span>
    );
  if (b.status === "confirmed")
    return (
      <span className="owner-booking-pill owner-booking-pill-ok">Paid</span>
    );
  if (b.status === "pending_payment")
    return (
      <span className="owner-booking-pill owner-booking-pill-now">
        Awaiting payment
      </span>
    );
  return (
    <span className="owner-booking-pill owner-booking-pill-wait">
      Cancelled
    </span>
  );
}

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status: raw, q } = await searchParams;
  const status: AdminBookingFilter = ADMIN_BOOKING_FILTERS.some(
    (f) => f.key === raw,
  )
    ? (raw as AdminBookingFilter)
    : "confirmed";
  const [{ rows, capped }, stats] = await Promise.all([
    getAdminBookings(status, q),
    getAdminBookingStats(),
  ]);
  const tab = (key: AdminBookingFilter) =>
    `/admin/bookings?status=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="dashboard-page">
      <div className="dashboard-page-head">
        <h1>Bookings</h1>
        <span className="review-count">{rows.length} shown</span>
      </div>

      <div className="owner-bookings-summary">
        <div>
          <strong>{stats.counts.confirmed}</strong>
          <span>Paid bookings</span>
        </div>
        <div>
          <strong>{formatNaira(stats.paidTotal)}</strong>
          <span>Paid by guests</span>
        </div>
        <div>
          <strong>{formatNaira(stats.commissionTotal)}</strong>
          <span>Commission earned</span>
        </div>
      </div>

      <nav className="admin-booking-tabs" aria-label="Booking status">
        {ADMIN_BOOKING_FILTERS.map((f) => (
          <Link
            key={f.key}
            href={tab(f.key)}
            className={f.key === status ? "active" : ""}
          >
            {f.label} ({stats.counts[f.key]})
          </Link>
        ))}
      </nav>

      <form className="admin-booking-search" method="get">
        <input type="hidden" name="status" value={status} />
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search by guest email or payment reference"
        />
        <button type="submit">Search</button>
        {q ? (
          <Link href={`/admin/bookings?status=${status}`}>Clear</Link>
        ) : null}
      </form>

      {rows.length === 0 ? (
        <div className="dashboard-empty">
          <p>No bookings here.</p>
        </div>
      ) : (
        <ul className="owner-booking-list admin-booking-list">
          {rows.map((b) => (
            <li className="admin-booking-row" key={b.id}>
              <div className="admin-booking-main">
                <strong>{b.listingName}</strong>
                <span>
                  {b.city} · owner: {b.ownerEmail}
                </span>
                <span>Guest: {b.guestEmail}</span>
              </div>
              <div className="owner-booking-dates">
                <strong>
                  {fmt(b.checkIn)} to {fmt(b.checkOut)}
                </strong>
                <span>
                  {b.nights} {b.nights === 1 ? "night" : "nights"} · {b.guests}{" "}
                  {b.guests === 1 ? "guest" : "guests"}
                </span>
                <span>Booked {shortDateTime(b.createdAt)}</span>
              </div>
              <div className="owner-booking-side">
                <Pill b={b} />
                <strong>{formatNaira(b.amount)}</strong>
                <span className="admin-booking-ref">{b.reference}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {capped && (
        <p className="owner-booking-empty">
          Showing the latest 200. Use search to find an older one.
        </p>
      )}
    </div>
  );
}
