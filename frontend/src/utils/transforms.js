function getBusStatus(availableSeats) {
  if (availableSeats === 0) {
    return "Sold out";
  }

  if (availableSeats <= 5) {
    return "Almost full";
  }

  if (availableSeats <= 12) {
    return "Filling fast";
  }

  return "Available";
}

export function formatCurrency(value) {
  const amount = Number(value) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function mapBus(bus) {
  if (!bus) {
    return null;
  }

  if (Array.isArray(bus)) {
    const [id, source, destination, departureTime, totalSeats, availableSeats] = bus;
    const bookedSeats = Math.max(totalSeats - availableSeats, 0);
    const occupancy = totalSeats ? Math.round((bookedSeats / totalSeats) * 100) : 0;

    return {
      id,
      source,
      destination,
      departureTime,
      totalSeats,
      availableSeats,
      bookedSeats,
      occupancy,
      fare: 0,
      status: getBusStatus(availableSeats),
      takenSeatNumbers: [],
      trackedBookingCount: 0,
      lockedSeedSeatCount: bookedSeats,
    };
  }

  const totalSeats = bus.totalSeats ?? bus.total_seats ?? 0;
  const availableSeats = bus.availableSeats ?? bus.available_seats ?? 0;
  const bookedSeats =
    bus.bookedSeats ??
    bus.booked_seats ??
    Math.max(totalSeats - availableSeats, 0);
  const occupancy =
    bus.occupancy ??
    (totalSeats ? Math.round((bookedSeats / totalSeats) * 100) : 0);
  const fare = bus.fare ?? bus.ticketPrice ?? bus.ticket_price ?? 0;

  return {
    id: bus.id,
    source: bus.source,
    destination: bus.destination,
    departureTime: bus.departureTime || bus.departure_time || bus.time,
    totalSeats,
    availableSeats,
    bookedSeats,
    occupancy,
    fare,
    status: getBusStatus(availableSeats),
    takenSeatNumbers:
      bus.takenSeatNumbers ?? bus.taken_seat_numbers ?? [],
    trackedBookingCount:
      bus.trackedBookingCount ?? bus.tracked_booking_count ?? 0,
    lockedSeedSeatCount:
      bus.lockedSeedSeatCount ?? bus.locked_seed_seat_count ?? 0,
  };
}

export function mapBooking(booking) {
  if (!booking) {
    return null;
  }

  if (Array.isArray(booking)) {
    const [id, name, busId] = booking;

    return {
      id,
      name,
      busId,
      phone: "",
      email: "",
      seatNumber: null,
      bookingReference: "",
      seatCount: 1,
      ticketPrice: 0,
      totalPrice: 0,
      createdAt: "",
      source: "",
      destination: "",
      departureTime: "",
    };
  }

  return {
    id: booking.id,
    name: booking.name,
    busId: booking.busId ?? booking.bus_id,
    phone: booking.phone || "",
    email: booking.email || "",
    seatNumber: booking.seatNumber ?? booking.seat_number ?? null,
    bookingReference:
      booking.bookingReference ?? booking.booking_reference ?? "",
    seatCount: booking.seatCount ?? booking.seat_count ?? 1,
    ticketPrice: booking.ticketPrice ?? booking.ticket_price ?? 0,
    totalPrice: booking.totalPrice ?? booking.total_price ?? 0,
    createdAt: booking.createdAt ?? booking.created_at ?? "",
    source: booking.source || "",
    destination: booking.destination || "",
    departureTime:
      booking.departureTime || booking.departure_time || booking.time || "",
  };
}

export function mapBookingGroup(bookingGroup) {
  if (!bookingGroup) {
    return null;
  }

  return {
    id: bookingGroup.id,
    bookingReference:
      bookingGroup.bookingReference ?? bookingGroup.booking_reference ?? "",
    name: bookingGroup.name || "",
    phone: bookingGroup.phone || "",
    email: bookingGroup.email || "",
    busId: bookingGroup.busId ?? bookingGroup.bus_id ?? null,
    createdAt: bookingGroup.createdAt ?? bookingGroup.created_at ?? "",
    source: bookingGroup.source || "",
    destination: bookingGroup.destination || "",
    departureTime:
      bookingGroup.departureTime ??
      bookingGroup.departure_time ??
      bookingGroup.time ??
      "",
    route: bookingGroup.route || "",
    seatNumbers:
      bookingGroup.seatNumbers ?? bookingGroup.seat_numbers ?? [],
    seatCount: bookingGroup.seatCount ?? bookingGroup.seat_count ?? 0,
    ticketPrice: bookingGroup.ticketPrice ?? bookingGroup.ticket_price ?? 0,
    totalPrice: bookingGroup.totalPrice ?? bookingGroup.total_price ?? 0,
    fare: bookingGroup.fare ?? bookingGroup.ticket_price ?? 0,
  };
}

export function averageSeatsLeft(buses) {
  if (!buses.length) {
    return 0;
  }

  const total = buses.reduce((sum, bus) => sum + bus.availableSeats, 0);
  return Math.round(total / buses.length);
}

export function averageOccupancy(buses) {
  if (!buses.length) {
    return 0;
  }

  return Math.round(
    buses.reduce((sum, bus) => sum + bus.occupancy, 0) / buses.length,
  );
}

export function busiestBus(buses) {
  if (!buses.length) {
    return null;
  }

  return [...buses].sort((left, right) => right.occupancy - left.occupancy)[0];
}
