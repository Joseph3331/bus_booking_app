import { useEffect, useMemo, useState } from "react";
import { bookBus, getBusDetails } from "../utils/api";
import { formatCurrency } from "../utils/transforms";
import SeatMap from "./ui/SeatMap";
import Card from "./ui/Card";
import Input from "./ui/Input";
import Button from "./ui/Button";

function isValidEmail(value) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim());
}

function formatSeatList(seatNumbers) {
  return seatNumbers.map((seatNumber) => `S${seatNumber}`).join(", ");
}

const emptySeatList = [];

function Booking({ bus, setPage, setNotice, userEmail, setUserEmail }) {
  const [busDetails, setBusDetails] = useState(bus);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoadingBus, setIsLoadingBus] = useState(Boolean(bus));
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!bus) {
      return undefined;
    }

    let isMounted = true;

    getBusDetails(bus.id)
      .then((response) => {
        if (!isMounted) {
          return;
        }

        setBusDetails(response.bus);
      })
      .catch((bookingError) => {
        if (!isMounted) {
          return;
        }

        setError(bookingError.message);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingBus(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [bus]);

  const seatStats = useMemo(() => {
    if (!busDetails) {
      return { locked: 0, tracked: 0 };
    }

    return {
      locked: busDetails.takenSeatNumbers.length,
      tracked: busDetails.trackedBookingCount,
    };
  }, [busDetails]);

  const farePerSeat = busDetails?.fare ?? bus?.fare ?? 0;
  // eslint-disable-next-line no-unused-vars
  const _userEmail = userEmail;
  const takenSeatNumbers = busDetails?.takenSeatNumbers ?? emptySeatList;
  const activeSelectedSeats = useMemo(
    () =>
      selectedSeats.filter(
        (seatNumber) => !takenSeatNumbers.includes(seatNumber),
      ),
    [selectedSeats, takenSeatNumbers],
  );
  const totalPrice = farePerSeat * activeSelectedSeats.length;
  const selectionLabel =
    activeSelectedSeats.length > 0
      ? formatSeatList(activeSelectedSeats)
      : "Not selected";

  if (!bus) {
    return (
      <section className="page page--booking">
        <Card className="empty-state" interactive={false}>
          <span className="eyebrow">No departure selected</span>
          <h2>Choose a bus before opening booking</h2>
          <p className="muted-copy">
            Head back to the results screen and select the route you want to
            reserve.
          </p>
          <Button onClick={() => setPage("results")}>Back to departures</Button>
        </Card>
      </section>
    );
  }

  const toggleSeatSelection = (seatNumber) => {
    setSelectedSeats((currentSeats) =>
      currentSeats
        .filter((value) => !takenSeatNumbers.includes(value))
        .includes(seatNumber)
        ? currentSeats.filter((value) => value !== seatNumber)
        : [...currentSeats, seatNumber].sort((left, right) => left - right),
    );
    setError("");
  };

  const handleBooking = async () => {
    const normalizedPhone = phone.replace(/\D/g, "");

    if (activeSelectedSeats.length === 0) {
      setError("Select at least one available seat before confirming the booking.");
      return;
    }

    if (!name.trim()) {
      setError("Passenger name is required.");
      return;
    }

    if (normalizedPhone.length < 10) {
      setError("Enter a valid passenger phone number.");
      return;
    }

    if (!isValidEmail(email)) {
      setError("Enter a valid passenger email address.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await bookBus({
        name: name.trim(),
        phone: normalizedPhone,
        email: email.trim(),
        seat_numbers: activeSelectedSeats,
        bus_id: bus.id,
      });

      const confirmedSeats =
        response.bookingGroup?.seatNumbers?.length > 0
          ? response.bookingGroup.seatNumbers
          : activeSelectedSeats;

      localStorage.setItem("busUserEmail", email.trim());
      setUserEmail(email.trim());

      setNotice({
        type: "success",
        message: `${name.trim()} booked ${confirmedSeats.length} seat${confirmedSeats.length > 1 ? "s" : ""} on ${bus.source} to ${bus.destination} for ${formatCurrency(response.bookingGroup?.totalPrice ?? totalPrice)}.`,
      });
      setPage("search");
    } catch (bookingError) {
      setError(bookingError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page page--booking">
      <div className="booking-layout booking-layout--wide">
        <div className="booking-aside booking-aside--surface">
          <span className="eyebrow">Seat booking</span>
          <h1>Select multiple seats and add passenger details.</h1>
          <p className="section-lead">
            Locked seats represent reservations that are already unavailable.
            Passenger data is only saved after the booking is confirmed.
          </p>

          <Card className="trip-summary-card" interactive={false} tone="accent">
            <div className="trip-summary-card__row">
              <span>Route</span>
              <strong>
                {bus.source} to {bus.destination}
              </strong>
            </div>
            <div className="trip-summary-card__row">
              <span>Departure</span>
              <strong>{bus.departureTime}</strong>
            </div>
            <div className="trip-summary-card__row">
              <span>Seats remaining</span>
              <strong>{busDetails?.availableSeats ?? bus.availableSeats}</strong>
            </div>
            <div className="trip-summary-card__row">
              <span>Price per seat</span>
              <strong>{formatCurrency(farePerSeat)}</strong>
            </div>
            <div className="trip-summary-card__row">
              <span>Selected seats</span>
              <strong>{selectionLabel}</strong>
            </div>
            <div className="trip-summary-card__row">
              <span>Total fare</span>
              <strong>{formatCurrency(totalPrice)}</strong>
            </div>
          </Card>
        </div>

        <div className="booking-main">
          <Card className="seat-selection-card" interactive={false}>
            <div className="panel-heading panel-heading--stacked">
              <div>
                <span className="eyebrow">Seat layout</span>
                <h2>{isLoadingBus ? "Loading live seat map..." : "Pick one or more free seats"}</h2>
              </div>
              <div className="seat-stats">
                <div className="detail-chip detail-chip--small">
                  <span>Locked seats</span>
                  <strong>{seatStats.locked}</strong>
                </div>
                <div className="detail-chip detail-chip--small">
                  <span>Tracked bookings</span>
                  <strong>{seatStats.tracked}</strong>
                </div>
                <div className="detail-chip detail-chip--small">
                  <span>Selected</span>
                  <strong>{activeSelectedSeats.length}</strong>
                </div>
              </div>
            </div>

            <SeatMap
              totalSeats={busDetails?.totalSeats ?? bus.totalSeats}
              takenSeatNumbers={takenSeatNumbers}
              selectedSeats={activeSelectedSeats}
              onSelect={toggleSeatSelection}
            />

            <div className="seat-selection-toolbar">
              <div className="selection-pill">
                <span>Seat bundle</span>
                <strong>{selectionLabel}</strong>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedSeats([])}
                disabled={activeSelectedSeats.length === 0}
              >
                Clear selection
              </Button>
            </div>
          </Card>

          <Card className="booking-form-card" interactive={false}>
            <div className="panel-heading panel-heading--stacked">
              <div>
                <span className="eyebrow">Passenger details</span>
                <h2>Capture the traveler information</h2>
              </div>
              <p className="muted-copy">
                We only update the booking database after seat selection and all
                passenger details are provided.
              </p>
            </div>

            <div className="booking-form-grid">
              <Input
                label="Passenger name"
                placeholder="Full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <Input
                label="Phone number"
                type="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
              <Input
                label="Email address"
                type="email"
                placeholder="traveler@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className="booking-pricing-grid">
              <div className="detail-chip">
                <span>Fare per seat</span>
                <strong>{formatCurrency(farePerSeat)}</strong>
              </div>
              <div className="detail-chip">
                <span>Seats selected</span>
                <strong>{activeSelectedSeats.length}</strong>
              </div>
              <div className="detail-chip detail-chip--accent">
                <span>Total payable</span>
                <strong>{formatCurrency(totalPrice)}</strong>
              </div>
            </div>

            <div className="confirmation-note">
              <p>
                Confirming this booking will reserve{" "}
                {activeSelectedSeats.length > 0
                  ? `${activeSelectedSeats.length} seat${activeSelectedSeats.length > 1 ? "s" : ""} (${selectionLabel})`
                  : "your selected seats"}{" "}
                on the {bus.departureTime} departure from {bus.source} to{" "}
                {bus.destination}.
              </p>
            </div>

            {error && <p className="form-message form-message--error">{error}</p>}

            <div className="booking-form-actions">
              <Button variant="secondary" onClick={() => setPage("results")}>
                Back to departures
              </Button>
              <Button onClick={handleBooking} disabled={isSubmitting || isLoadingBus}>
                {isSubmitting ? "Confirming booking..." : "Confirm booking"}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

export default Booking;
