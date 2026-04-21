import { useCallback, useEffect, useMemo, useState } from "react";
import { getAdminData } from "../utils/api";
import CountUp from "./bits/CountUp";
import SeatMap from "./ui/SeatMap";
import Card from "./ui/Card";
import Button from "./ui/Button";
import {
  averageOccupancy,
  averageSeatsLeft,
  busiestBus,
  formatCurrency,
} from "../utils/transforms";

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

function AdminDashboard() {
  const [data, setData] = useState({
    buses: [],
    bookings: [],
    bookingGroups: [],
    total: 0,
    summary: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async ({ skipLoading = false } = {}) => {
    if (!skipLoading) {
      setIsLoading(true);
    }

    setError("");

    try {
      const response = await getAdminData();
      setData(response);
    } catch (dashboardError) {
      setError(dashboardError.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboard({ skipLoading: true }));
  }, [loadDashboard]);

  const mostLoadedRoute = data.summary?.busiestRoute || busiestBus(data.buses);
  const bookingGroups = data.bookingGroups || [];
  const topRoutes = useMemo(
    () => data.summary?.topRoutes || [],
    [data.summary],
  );
  const stats = [
    {
      label: "Orders",
      value: data.summary?.totalBookings ?? data.total,
      prefix: "",
      suffix: "",
    },
    {
      label: "Tickets sold",
      value:
        data.summary?.totalTickets ??
        bookingGroups.reduce((sum, booking) => sum + booking.seatCount, 0),
      prefix: "",
      suffix: "",
    },
    {
      label: "Revenue",
      value: data.summary?.totalRevenue ?? 0,
      prefix: "Rs. ",
      suffix: "",
      separator: ",",
    },
    {
      label: "Avg booking value",
      value: data.summary?.averageBookingValue ?? 0,
      prefix: "Rs. ",
      suffix: "",
      separator: ",",
    },
    {
      label: "Average occupancy",
      value: data.summary?.averageOccupancy ?? averageOccupancy(data.buses),
      prefix: "",
      suffix: "%",
    },
    {
      label: "Sold out departures",
      value: data.summary?.soldOutRoutes ?? 0,
      prefix: "",
      suffix: "",
    },
  ];

  return (
    <section className="page page--admin">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Admin dashboard</span>
          <h1>Run route operations with live booking visibility.</h1>
          <p className="section-lead">
            Review grouped bookings, seat pressure, route demand, and fare
            revenue from a single operations view.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={loadDashboard}
          disabled={isLoading}
        >
          {isLoading ? "Refreshing..." : "Refresh data"}
        </Button>
      </div>

      {error && <p className="form-message form-message--error">{error}</p>}

      <div className="stats-row stats-row--admin-wide stats-row--admin-six">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="stat-card"
            interactive={false}
            tone="muted"
          >
            <span className="stat-card__label">{stat.label}</span>
            <div className="stat-card__value">
              {stat.prefix && <span>{stat.prefix}</span>}
              <CountUp
                to={stat.value}
                duration={1.4}
                className="countup"
                separator={stat.separator || ""}
              />
              <span>{stat.suffix || ""}</span>
            </div>
          </Card>
        ))}
      </div>

      <div className="content-grid content-grid--admin-overview">
        <Card className="admin-overview-card" interactive={false}>
          <span className="eyebrow">Busiest route</span>
          <h2>
            {mostLoadedRoute
              ? `${mostLoadedRoute.source} to ${mostLoadedRoute.destination}`
              : "No route data"}
          </h2>
          <p className="muted-copy">
            {mostLoadedRoute
              ? `${mostLoadedRoute.occupancy}% occupied with ${mostLoadedRoute.availableSeats} seats still open and fares from ${formatCurrency(mostLoadedRoute.fare)}.`
              : "Refresh the dashboard when route data is available."}
          </p>
        </Card>

        <Card className="admin-overview-card" interactive={false}>
          <span className="eyebrow">Revenue leader</span>
          <h2>
            {data.summary?.highestRevenueRoute?.route || "No sales yet"}
          </h2>
          <p className="muted-copy">
            {data.summary?.highestRevenueRoute
              ? `${formatCurrency(data.summary.highestRevenueRoute.revenue)} across ${data.summary.highestRevenueRoute.count} orders and ${data.summary.highestRevenueRoute.seats} seats.`
              : "Revenue data will appear after the first confirmed booking."}
          </p>
        </Card>

        <Card className="admin-overview-card" interactive={false}>
          <span className="eyebrow">Latest order</span>
          <h2>{data.summary?.recentBooking?.name || "No bookings yet"}</h2>
          <p className="muted-copy">
            {data.summary?.recentBooking
              ? `${data.summary.recentBooking.route}, seats ${data.summary.recentBooking.seatNumbers.join(", ")}, ${formatCurrency(data.summary.recentBooking.totalPrice)}, ${formatBookingTimestamp(data.summary.recentBooking.createdAt)}.`
              : "Passenger orders will appear here as soon as they are created."}
          </p>
        </Card>
      </div>

      <Card className="admin-panel" interactive={false}>
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Route demand</span>
            <h2>Top booked corridors</h2>
          </div>
          <span className="muted-copy">
            {topRoutes.length > 0
              ? `${topRoutes.length} active corridors`
              : "Waiting for sales"}
          </span>
        </div>

        {topRoutes.length === 0 ? (
          <p className="muted-copy">No passenger bookings have been recorded yet.</p>
        ) : (
          <div className="insight-list">
            {topRoutes.map((route) => (
              <div key={route.route} className="insight-list__item insight-list__item--wide">
                <div>
                  <strong>{route.route}</strong>
                  <span>{route.count} orders</span>
                </div>
                <div className="insight-list__meta">
                  <span>{route.seats} seats</span>
                  <strong>{formatCurrency(route.revenue)}</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="admin-panel" interactive={false}>
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Fleet inventory</span>
            <h2>All buses and live seat lock status</h2>
          </div>
          <span className="muted-copy">
            Average seats open: {data.summary?.averageAvailableSeats ?? averageSeatsLeft(data.buses)}
          </span>
        </div>

        <div className="admin-bus-grid">
          {data.buses.map((bus) => (
            <div key={bus.id} className="admin-bus-card">
              <div className="admin-bus-card__header">
                <div>
                  <strong>
                    {bus.source} to {bus.destination}
                  </strong>
                  <p className="muted-copy">Departure at {bus.departureTime}</p>
                </div>
                <span className={`status-badge status-badge--${bus.status.toLowerCase().replace(/\s+/g, "-")}`}>
                  {bus.status}
                </span>
              </div>

              <div className="seat-meter" aria-hidden="true">
                <span style={{ width: `${Math.min(bus.occupancy, 100)}%` }} />
              </div>

              <div className="bus-card__meta bus-card__meta--admin">
                <div>
                  <span>Fare / seat</span>
                  <strong>{formatCurrency(bus.fare)}</strong>
                </div>
                <div>
                  <span>Seats left</span>
                  <strong>{bus.availableSeats}</strong>
                </div>
                <div>
                  <span>Tracked seats</span>
                  <strong>{bus.trackedBookingCount}</strong>
                </div>
                <div>
                  <span>Locked seats</span>
                  <strong>{bus.takenSeatNumbers.length}</strong>
                </div>
              </div>

              <SeatMap
                totalSeats={bus.totalSeats}
                takenSeatNumbers={bus.takenSeatNumbers}
                compact
              />
            </div>
          ))}
        </div>
      </Card>

      <Card className="admin-panel" interactive={false}>
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Booking ledger</span>
            <h2>All recorded passenger orders</h2>
          </div>
        </div>

        {bookingGroups.length === 0 ? (
          <p className="muted-copy">
            Bookings will appear here after travelers confirm a reservation.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Passenger</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Route</th>
                  <th>Departure</th>
                  <th>Seats</th>
                  <th>Fare / seat</th>
                  <th>Total</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {bookingGroups.map((booking) => (
                  <tr key={booking.bookingReference || booking.id}>
                    <td>{booking.bookingReference || `BK-${booking.id}`}</td>
                    <td>{booking.name}</td>
                    <td>{booking.phone || "Not captured"}</td>
                    <td>{booking.email || "Not captured"}</td>
                    <td>
                      {booking.route ||
                        (booking.source && booking.destination
                          ? `${booking.source} to ${booking.destination}`
                          : `Bus #${booking.busId}`)}
                    </td>
                    <td>{booking.departureTime || "Not captured"}</td>
                    <td>
                      {booking.seatNumbers.length > 0
                        ? booking.seatNumbers.join(", ")
                        : "Not captured"}
                    </td>
                    <td>{formatCurrency(booking.ticketPrice)}</td>
                    <td>{formatCurrency(booking.totalPrice)}</td>
                    <td>{formatBookingTimestamp(booking.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}

export default AdminDashboard;
