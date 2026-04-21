import CountUp from "./bits/CountUp";
import Card from "./ui/Card";
import Button from "./ui/Button";
import {
  averageSeatsLeft,
  busiestBus,
  formatCurrency,
} from "../utils/transforms";

function Results({ buses, searchDraft, setSelectedBus, setPage, setNotice }) {
  const routeLabel =
    searchDraft.source && searchDraft.destination
      ? `${searchDraft.source} to ${searchDraft.destination}`
      : "Available departures";

  const topBus = busiestBus(buses);
  const stats = [
    { label: "Departures", value: buses.length },
    { label: "Average seats open", value: averageSeatsLeft(buses) },
    { label: "Top occupancy", value: topBus ? topBus.occupancy : 0, suffix: "%" },
  ];

  return (
    <section className="page page--results">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Search results</span>
          <h1>{routeLabel}</h1>
          <p className="section-lead">
            Compare each departure, watch the seat pressure, and continue to a
            guided booking flow.
          </p>
        </div>

        {buses.length > 0 && (
          <div className="stats-row">
            {stats.map((stat) => (
              <Card
                key={stat.label}
                className="stat-card"
                interactive={false}
                tone="muted"
              >
                <span className="stat-card__label">{stat.label}</span>
                <div className="stat-card__value">
                  <CountUp to={stat.value} duration={1.6} className="countup" />
                  <span>{stat.suffix || ""}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {buses.length === 0 ? (
        <Card className="empty-state" interactive={false} tone="accent">
          <span className="eyebrow">No departures matched</span>
          <h2>Try a different city pair</h2>
          <p className="muted-copy">
            That exact route is not available in the current seed data. Adjust
            the source or destination and search again.
          </p>
          <Button onClick={() => setPage("search")} className="empty-state__cta">
            Return to search
          </Button>
        </Card>
      ) : (
        <div className="results-grid">
          {buses.map((bus) => (
            <Card key={bus.id} className="bus-card">
              <div className="bus-card__top">
                <span className={`status-badge status-badge--${bus.status.toLowerCase().replace(/\s+/g, "-")}`}>
                  {bus.status}
                </span>
                <span className="bus-time">{bus.departureTime}</span>
              </div>

              <h3>
                {bus.source} to {bus.destination}
              </h3>
              <p className="muted-copy">
                {bus.availableSeats} of {bus.totalSeats} seats are still open on
                this coach. Tickets start at {formatCurrency(bus.fare)} per
                seat.
              </p>

              <div className="seat-meter" aria-hidden="true">
                <span style={{ width: `${Math.min(bus.occupancy, 100)}%` }} />
              </div>

              <div className="bus-card__meta">
                <div>
                  <span>Fare</span>
                  <strong>{formatCurrency(bus.fare)}</strong>
                </div>
                <div>
                  <span>Seats left</span>
                  <strong>{bus.availableSeats}</strong>
                </div>
                <div>
                  <span>Booked</span>
                  <strong>{bus.bookedSeats}</strong>
                </div>
                <div>
                  <span>Occupancy</span>
                  <strong>{bus.occupancy}%</strong>
                </div>
              </div>

              <Button
                onClick={() => {
                  setSelectedBus(bus);
                  setPage("booking");
                  setNotice({
                    type: "success",
                    message: `Booking flow opened for ${bus.source} to ${bus.destination}.`,
                  });
                }}
                disabled={bus.availableSeats === 0}
              >
                {bus.availableSeats === 0 ? "Sold out" : "Select this departure"}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

export default Results;
