import { mapBooking, mapBookingGroup, mapBus } from "./transforms";

const API = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

async function requestJson(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers,
  });

  const payload = await response
    .json()
    .catch(() => ({ status: "error", message: "The server returned invalid JSON." }));

  if (!response.ok || payload.status === "error") {
    throw new Error(payload.message || `Request failed with status ${response.status}.`);
  }

  return payload;
}

export const loginUser = (data) =>
  requestJson("/login", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const searchBuses = (data) =>
  requestJson("/search", {
    method: "POST",
    body: JSON.stringify(data),
  }).then((payload) => ({
    ...payload,
    buses: (payload.buses || []).map(mapBus).filter(Boolean),
  }));

export const getBusDetails = (busId) =>
  requestJson(`/buses/${busId}`).then((payload) => ({
    ...payload,
    bus: mapBus(payload.bus),
    bookings: (payload.bookings || []).map(mapBooking).filter(Boolean),
    bookingGroups: (payload.bookingGroups || payload.booking_groups || [])
      .map(mapBookingGroup)
      .filter(Boolean),
  }));

export const bookBus = (data) =>
  requestJson("/book", {
    method: "POST",
    body: JSON.stringify(data),
  }).then((payload) => ({
    ...payload,
    bus: mapBus(payload.bus),
    booking: mapBooking(payload.booking),
    bookings: (payload.bookings || []).map(mapBooking).filter(Boolean),
    bookingGroup: mapBookingGroup(
      payload.bookingGroup ?? payload.booking_group,
    ),
  }));

export const getSearchMeta = () =>
  requestJson("/meta").then((payload) => ({
    ...payload,
    featuredRoutes:
      payload.featuredRoutes || payload.featured_routes || [],
  }));

export const getAdminData = () =>
  requestJson("/admin-data").then((payload) => ({
    ...payload,
    buses: (payload.buses || []).map(mapBus).filter(Boolean),
    bookings: (payload.bookings || []).map(mapBooking).filter(Boolean),
    bookingGroups: (payload.bookingGroups || payload.booking_groups || [])
      .map(mapBookingGroup)
      .filter(Boolean),
    summary: payload.summary
      ? {
          totalBookings:
            payload.summary.totalBookings ?? payload.summary.total_bookings,
          totalBuses:
            payload.summary.totalBuses ?? payload.summary.total_buses,
          totalTickets:
            payload.summary.totalTickets ?? payload.summary.total_tickets,
          totalRevenue:
            payload.summary.totalRevenue ?? payload.summary.total_revenue,
          averageBookingValue:
            payload.summary.averageBookingValue ??
            payload.summary.average_booking_value,
          averageAvailableSeats:
            payload.summary.averageAvailableSeats ??
            payload.summary.average_available_seats,
          averageOccupancy:
            payload.summary.averageOccupancy ??
            payload.summary.average_occupancy,
          soldOutRoutes:
            payload.summary.soldOutRoutes ?? payload.summary.sold_out_routes,
          busiestRoute: mapBus(
            payload.summary.busiestRoute ?? payload.summary.busiest_route,
          ),
          recentBooking: mapBookingGroup(
            payload.summary.recentBooking ?? payload.summary.recent_booking,
          ),
          highestRevenueRoute:
            payload.summary.highestRevenueRoute ??
            payload.summary.highest_revenue_route ??
            null,
          topRoutes:
            payload.summary.topRoutes ?? payload.summary.top_routes ?? [],
        }
      : null,
  }));

