

import { useCallback, useEffect, useState } from "react";
import { getAdminData } from "../utils/api";

import { formatCurrency } from "../utils/transforms";
import CountUp from "./bits/CountUp";
import GradientText from "./bits/GradientText";
import Card from "./ui/Card";
import Button from "./ui/Button";


function formatBookingTimestamp(value) {
  if (!value) {
    return "Legacy record";
  }
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function BookingHistory({ userEmail, setNotice, setPage }) {
  const [data, setData] = useState({ bookingGroups: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    if (!userEmail) {
      setError("No booking profile found. Book a trip to see history.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await getAdminData();
      const userBookings = (response.bookingGroups || []).filter(
        (booking) => booking.email?.toLowerCase().trim() === userEmail.toLowerCase().trim()
      );
      setData({ bookingGroups: userBookings, summary: response.summary });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [userEmail]);



  useEffect(() => {
    loadHistory();
  }, [userEmail]);

  const userBookings = data.bookingGroups || [];
  const stats = [
    { label: "Total trips", value: userBookings.length },
    { label: "Seats booked", value: userBookings.reduce((sum, b) => sum + b.seatCount, 0) },
    { label: "Total spent", value: userBookings.reduce((sum, b) => sum + b.totalPrice, 0), prefix: "₹" },
  ];

  const hasBookings = userBookings.length > 0;

  return (
    <section className="page page--history">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Trip history</span>
          <h1>
            Your past bookings
            <GradientText colors={["#7ad3ff", "#34d0b6", "#ffb84d"]} animationSpeed={5}>
              {" "}{hasBookings ? "reviewed" : "not found"}
            </GradientText>
          </h1>
          <p className="section-lead">
            Review completed trips, seat details, and fares for {userEmail || "your profile"}.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadHistory} disabled={isLoading}>
          {isLoading ? "Refreshing..." : "Refresh history"}
        </Button>
      </div>

      {error && <p className="form-message form-message--error">{error}</p>}

      {!hasBookings && !isLoading && (
        <Card className="empty-state" interactive={false}>
          <span className="eyebrow">No bookings yet</span>
          <h2>Start your first trip</h2>
          <p className="muted-copy">
            Your booking history appears here after confirming reservations. Head back to search routes.
          </p>
  <div className="button-group">
            <Button variant="secondary" onClick={() => setPage("search")}>Search routes</Button>
          </div>
        </Card>
      )}

      {hasBookings && (
        <>
          <div className="stats-row stats-row--three">
            {stats.map((stat, i) => (
              <Card key={i} className="stat-card" interactive={false} tone="muted">
                <span className="stat-card__label">{stat.label}</span>
                <div className="stat-card__value">
                  {stat.prefix && <span>{stat.prefix}</span>}
                  <CountUp to={stat.value} duration={1.2} className="countup" />
                </div>
              </Card>
            ))}
          </div>

          <Card className="history-panel" interactive={false}>
            <div className="panel-heading">
              <span className="eyebrow">Recent trips</span>
              <h2>Booking details</h2>
            </div>
            <div className="history-table-wrap">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Route</th>
                    <th>Departure</th>
                    <th>Seats</th>
                    <th>Fare/seat</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {userBookings.map((booking) => (
                    <tr key={booking.bookingReference || booking.id}>
                      <td>{formatBookingTimestamp(booking.createdAt)}</td>
                      <td>{booking.route}</td>
                      <td>{booking.departureTime}</td>
                      <td>{booking.seatNumbers?.join(", ") || booking.seatCount}</td>
                      <td>{formatCurrency(booking.ticketPrice)}</td>
                      <td>
                        <strong>{formatCurrency(booking.totalPrice)}</strong>

                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </section>
  );
}

export default BookingHistory;

