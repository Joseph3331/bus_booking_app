from __future__ import annotations

import os
import re
import sqlite3
import tempfile
import uuid
from collections import Counter, defaultdict
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"
DEFAULT_DATABASE_PATH = BASE_DIR / "bus_booking.db"
ACTIVE_DATABASE_PATH = Path(os.environ.get("BUS_BOOKING_DB_PATH", DEFAULT_DATABASE_PATH))

ADMIN_USERNAME = os.environ.get("BUS_BOOKING_ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.environ.get("BUS_BOOKING_ADMIN_PASSWORD", "admin123")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ROUTE_BASE_FARES = {
    ("Bangalore", "Chennai"): 760,
    ("Bangalore", "Hyderabad"): 890,
    ("Bangalore", "Mysore"): 420,
    ("Chennai", "Bangalore"): 780,
    ("Chennai", "Coimbatore"): 690,
    ("Chennai", "Hyderabad"): 980,
    ("Chennai", "Madurai"): 620,
    ("Chennai", "Pondicherry"): 360,
    ("Coimbatore", "Chennai"): 710,
    ("Hyderabad", "Bangalore"): 910,
    ("Hyderabad", "Chennai"): 1_000,
    ("Hyderabad", "Vijayawada"): 540,
    ("Madurai", "Chennai"): 640,
    ("Pondicherry", "Chennai"): 340,
    ("Trichy", "Chennai"): 470,
}

app = Flask(__name__, static_folder=str(FRONTEND_DIST_DIR), static_url_path="/")
CORS(app, resources={r"/api/*": {"origins": "*"}})


def get_database_path() -> Path:
    return ACTIVE_DATABASE_PATH


def set_database_path(path: Path):
    global ACTIVE_DATABASE_PATH
    ACTIVE_DATABASE_PATH = Path(path)


def get_db_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(get_database_path())
    connection.row_factory = sqlite3.Row
    return connection


def json_error(message: str, status_code: int = 400):
    return jsonify({"status": "error", "message": message}), status_code


def normalize_city(value: str) -> str:
    words = [word for word in value.strip().split() if word]
    return " ".join(word.capitalize() for word in words)


def normalize_phone(value: str) -> str:
    return "".join(character for character in value if character.isdigit())


def is_valid_email(value: str) -> bool:
    return bool(EMAIL_PATTERN.match(value.strip()))


def add_column_if_missing(cursor: sqlite3.Cursor, table_name: str, column_name: str, definition: str):
    cursor.execute(f"PRAGMA table_info({table_name})")
    existing_columns = {row["name"] for row in cursor.fetchall()}
    if column_name not in existing_columns:
        cursor.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}")


def default_fare_for_route(source: str, destination: str, bus_id: int):
    base_fare = ROUTE_BASE_FARES.get((source, destination), 520)
    fare_adjustment = ((bus_id * 35) % 140) - 35
    return max(base_fare + fare_adjustment, 260)


def format_route_label(source: str | None, destination: str | None):
    if not source or not destination:
        return ""
    return f"{source} to {destination}"


def bus_to_dict(row: sqlite3.Row | dict | None):
    if row is None:
        return None

    if isinstance(row, sqlite3.Row):
        row = dict(row)

    total_seats = row["total_seats"]
    available_seats = row["available_seats"]
    booked_seats = max(total_seats - available_seats, 0)
    occupancy = round((booked_seats / total_seats) * 100) if total_seats else 0

    return {
        "id": row["id"],
        "source": row["source"],
        "destination": row["destination"],
        "departure_time": row["time"],
        "total_seats": total_seats,
        "available_seats": available_seats,
        "booked_seats": booked_seats,
        "occupancy": occupancy,
        "fare": row.get("fare", 0) or 0,
    }


def booking_to_dict(row: sqlite3.Row | dict | None):
    if row is None:
        return None

    if isinstance(row, sqlite3.Row):
        row = dict(row)

    booking = {
        "id": row["id"],
        "name": row["name"],
        "phone": row.get("phone"),
        "email": row.get("email"),
        "seat_number": row.get("seat_number"),
        "bus_id": row["bus_id"],
        "created_at": row.get("created_at"),
        "booking_reference": row.get("booking_reference"),
        "seat_count": row.get("seat_count"),
        "ticket_price": row.get("ticket_price"),
        "total_price": row.get("total_price"),
    }

    if "source" in row:
        booking["source"] = row.get("source")
    if "destination" in row:
        booking["destination"] = row.get("destination")
    if "time" in row:
        booking["departure_time"] = row.get("time")
    if "fare" in row and row.get("fare") is not None:
        booking["fare"] = row.get("fare")

    return booking


def get_explicit_seat_numbers(bookings: list[sqlite3.Row | dict], total_seats: int):
    seat_numbers: set[int] = set()
    for booking in bookings:
        seat_number = booking["seat_number"]
        if isinstance(seat_number, int) and 1 <= seat_number <= total_seats:
            seat_numbers.add(seat_number)
    return seat_numbers


def derive_taken_seat_numbers(total_seats: int, available_seats: int, explicit_seat_numbers: set[int]):
    occupied_count = max(total_seats - available_seats, 0)
    target_count = min(total_seats, max(occupied_count, len(explicit_seat_numbers)))
    taken = set(explicit_seat_numbers)

    for seat_number in range(1, total_seats + 1):
        if len(taken) >= target_count:
            break
        if seat_number not in taken:
            taken.add(seat_number)

    return sorted(taken)


def serialize_bus_with_seats(bus_row: sqlite3.Row | dict, booking_rows: list[sqlite3.Row | dict]):
    bus = bus_to_dict(bus_row)
    if bus is None:
        return None

    explicit_seat_numbers = get_explicit_seat_numbers(booking_rows, bus["total_seats"])
    taken_seat_numbers = derive_taken_seat_numbers(
        bus["total_seats"],
        bus["available_seats"],
        explicit_seat_numbers,
    )

    bus.update(
        {
            "taken_seat_numbers": taken_seat_numbers,
            "tracked_booking_count": len(booking_rows),
            "locked_seed_seat_count": max(len(taken_seat_numbers) - len(explicit_seat_numbers), 0),
        }
    )
    return bus


def build_booking_groups(booking_rows: list[sqlite3.Row | dict]):
    grouped: dict[str, dict] = {}
    order: list[str] = []

    for row in booking_rows:
        booking = booking_to_dict(row)
        if booking is None:
            continue

        booking_reference = booking.get("booking_reference") or f"LEGACY-{booking['bus_id']}-{booking['id']}"
        group = grouped.get(booking_reference)

        if group is None:
            group = {
                "id": booking["id"],
                "booking_reference": booking_reference,
                "name": booking["name"],
                "phone": booking.get("phone") or "",
                "email": booking.get("email") or "",
                "bus_id": booking["bus_id"],
                "created_at": booking.get("created_at") or "",
                "seat_numbers": [],
                "seat_count": int(booking.get("seat_count") or 0),
                "ticket_price": int(booking.get("ticket_price") or booking.get("fare") or 0),
                "total_price": int(booking.get("total_price") or 0),
                "source": booking.get("source") or "",
                "destination": booking.get("destination") or "",
                "departure_time": booking.get("departure_time") or "",
                "fare": int(booking.get("fare") or booking.get("ticket_price") or 0),
            }
            grouped[booking_reference] = group
            order.append(booking_reference)

        seat_number = booking.get("seat_number")
        if isinstance(seat_number, int):
            group["seat_numbers"].append(seat_number)

        group["seat_count"] = max(group["seat_count"], int(booking.get("seat_count") or 0))
        group["ticket_price"] = max(group["ticket_price"], int(booking.get("ticket_price") or 0))
        group["total_price"] = max(group["total_price"], int(booking.get("total_price") or 0))

        if booking.get("source") and not group["source"]:
            group["source"] = booking["source"]
        if booking.get("destination") and not group["destination"]:
            group["destination"] = booking["destination"]
        if booking.get("departure_time") and not group["departure_time"]:
            group["departure_time"] = booking["departure_time"]
        if booking.get("created_at") and not group["created_at"]:
            group["created_at"] = booking["created_at"]

    booking_groups: list[dict] = []
    for booking_reference in order:
        group = grouped[booking_reference]
        group["seat_numbers"] = sorted(set(group["seat_numbers"]))
        if group["seat_count"] <= 0:
            group["seat_count"] = max(len(group["seat_numbers"]), 1)
        if group["ticket_price"] <= 0 and group["fare"] > 0:
            group["ticket_price"] = group["fare"]
        if group["total_price"] <= 0 and group["ticket_price"] > 0:
            group["total_price"] = group["ticket_price"] * group["seat_count"]
        group["route"] = format_route_label(group["source"], group["destination"])
        booking_groups.append(group)

    return booking_groups


def get_bus_or_none(cursor: sqlite3.Cursor, bus_id: int):
    cursor.execute("SELECT * FROM buses WHERE id = ?", (bus_id,))
    return cursor.fetchone()


def get_booking_rows_for_bus(cursor: sqlite3.Cursor, bus_id: int):
    cursor.execute(
        """
        SELECT
            id,
            name,
            phone,
            email,
            seat_number,
            bus_id,
            created_at,
            booking_reference,
            seat_count,
            ticket_price,
            total_price
        FROM bookings
        WHERE bus_id = ?
        ORDER BY seat_number ASC, id ASC
        """,
        (bus_id,),
    )
    return cursor.fetchall()


def normalize_existing_booking_rows(connection: sqlite3.Connection):
    cursor = connection.cursor()
    cursor.execute("SELECT id, total_seats FROM buses ORDER BY id ASC")
    buses = cursor.fetchall()

    for bus in buses:
        bus_id = bus["id"]
        total_seats = bus["total_seats"]
        cursor.execute(
            """
            SELECT id, seat_number, created_at
            FROM bookings
            WHERE bus_id = ?
            ORDER BY id ASC
            """,
            (bus_id,),
        )
        booking_rows = cursor.fetchall()

        used_seats: set[int] = set()
        for booking in booking_rows:
            seat_number = booking["seat_number"]
            if not isinstance(seat_number, int) or seat_number < 1 or seat_number > total_seats or seat_number in used_seats:
                cursor.execute("UPDATE bookings SET seat_number = NULL WHERE id = ?", (booking["id"],))
            else:
                used_seats.add(seat_number)

        next_available_seat = 1
        cursor.execute(
            """
            SELECT id, created_at
            FROM bookings
            WHERE bus_id = ? AND seat_number IS NULL
            ORDER BY id ASC
            """,
            (bus_id,),
        )
        bookings_without_seat = cursor.fetchall()

        for booking in bookings_without_seat:
            while next_available_seat in used_seats and next_available_seat <= total_seats:
                next_available_seat += 1

            if next_available_seat <= total_seats:
                cursor.execute(
                    "UPDATE bookings SET seat_number = ? WHERE id = ?",
                    (next_available_seat, booking["id"]),
                )
                used_seats.add(next_available_seat)
                next_available_seat += 1

            if booking["created_at"] is None:
                cursor.execute(
                    "UPDATE bookings SET created_at = CURRENT_TIMESTAMP WHERE id = ?",
                    (booking["id"],),
                )

    cursor.execute("UPDATE bookings SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL")
    connection.commit()


def backfill_bus_fares(connection: sqlite3.Connection):
    cursor = connection.cursor()
    cursor.execute("SELECT id, source, destination, fare FROM buses ORDER BY id ASC")

    for bus in cursor.fetchall():
        fare = bus["fare"]
        if not isinstance(fare, int) or fare <= 0:
            cursor.execute(
                "UPDATE buses SET fare = ? WHERE id = ?",
                (default_fare_for_route(bus["source"], bus["destination"], bus["id"]), bus["id"]),
            )

    connection.commit()


def backfill_booking_order_metadata(connection: sqlite3.Connection):
    cursor = connection.cursor()
    cursor.execute("SELECT id, fare FROM buses ORDER BY id ASC")
    bus_fares = {row["id"]: row["fare"] for row in cursor.fetchall()}

    cursor.execute(
        """
        SELECT
            id,
            bus_id,
            booking_reference,
            seat_count,
            ticket_price,
            total_price
        FROM bookings
        ORDER BY id ASC
        """
    )
    booking_rows = cursor.fetchall()

    for booking in booking_rows:
        bus_fare = int(bus_fares.get(booking["bus_id"], 0) or 0)
        booking_reference = booking["booking_reference"] or f"LEGACY-{booking['bus_id']}-{booking['id']}"
        seat_count = booking["seat_count"] if isinstance(booking["seat_count"], int) and booking["seat_count"] > 0 else 1
        ticket_price = booking["ticket_price"] if isinstance(booking["ticket_price"], int) and booking["ticket_price"] > 0 else bus_fare
        total_price = booking["total_price"] if isinstance(booking["total_price"], int) and booking["total_price"] > 0 else ticket_price * seat_count

        cursor.execute(
            """
            UPDATE bookings
            SET booking_reference = ?, seat_count = ?, ticket_price = ?, total_price = ?
            WHERE id = ?
            """,
            (booking_reference, seat_count, ticket_price, total_price, booking["id"]),
        )

    connection.commit()


def build_summary(buses: list[dict], booking_groups: list[dict]):
    sold_out_routes = sum(1 for bus in buses if bus["available_seats"] == 0)
    average_available = round(
        sum(bus["available_seats"] for bus in buses) / len(buses),
    ) if buses else 0
    average_occupancy = round(
        sum(bus["occupancy"] for bus in buses) / len(buses),
    ) if buses else 0
    busiest_route = max(buses, key=lambda bus: bus["occupancy"], default=None)

    route_counts = Counter()
    route_seat_counts = Counter()
    route_revenue = Counter()

    total_revenue = 0
    total_tickets = 0
    for booking_group in booking_groups:
        total_revenue += int(booking_group.get("total_price") or 0)
        total_tickets += int(booking_group.get("seat_count") or 0)

        route_label = booking_group.get("route")
        if route_label:
            route_counts[route_label] += 1
            route_seat_counts[route_label] += int(booking_group.get("seat_count") or 0)
            route_revenue[route_label] += int(booking_group.get("total_price") or 0)

    top_routes = [
        {
            "route": route,
            "count": route_counts[route],
            "seats": route_seat_counts[route],
            "revenue": route_revenue[route],
        }
        for route, _ in sorted(
            route_counts.items(),
            key=lambda item: (
                -item[1],
                -route_seat_counts[item[0]],
                -route_revenue[item[0]],
                item[0],
            ),
        )[:5]
    ]

    highest_revenue_route = None
    if route_revenue:
        route = max(route_revenue, key=route_revenue.get)
        highest_revenue_route = {
            "route": route,
            "count": route_counts[route],
            "seats": route_seat_counts[route],
            "revenue": route_revenue[route],
        }

    average_booking_value = round(total_revenue / len(booking_groups)) if booking_groups else 0

    return {
        "total_bookings": len(booking_groups),
        "total_buses": len(buses),
        "total_tickets": total_tickets,
        "total_revenue": total_revenue,
        "average_booking_value": average_booking_value,
        "average_available_seats": average_available,
        "average_occupancy": average_occupancy,
        "sold_out_routes": sold_out_routes,
        "busiest_route": busiest_route,
        "recent_booking": booking_groups[0] if booking_groups else None,
        "top_routes": top_routes,
        "highest_revenue_route": highest_revenue_route,
    }


def init_db():
    connection = get_db_connection()
    cursor = connection.cursor()
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS buses (
            id INTEGER PRIMARY KEY,
            source TEXT NOT NULL,
            destination TEXT NOT NULL,
            time TEXT NOT NULL,
            total_seats INTEGER NOT NULL CHECK(total_seats >= 0),
            available_seats INTEGER NOT NULL CHECK(available_seats >= 0),
            fare INTEGER NOT NULL DEFAULT 0 CHECK(fare >= 0)
        )
        """,
    )
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT,
            email TEXT,
            seat_number INTEGER,
            bus_id INTEGER NOT NULL,
            created_at TEXT,
            booking_reference TEXT,
            seat_count INTEGER,
            ticket_price INTEGER,
            total_price INTEGER,
            FOREIGN KEY (bus_id) REFERENCES buses (id)
        )
        """,
    )
    add_column_if_missing(cursor, "buses", "fare", "INTEGER NOT NULL DEFAULT 0")
    add_column_if_missing(cursor, "bookings", "phone", "TEXT")
    add_column_if_missing(cursor, "bookings", "email", "TEXT")
    add_column_if_missing(cursor, "bookings", "seat_number", "INTEGER")
    add_column_if_missing(cursor, "bookings", "created_at", "TEXT")
    add_column_if_missing(cursor, "bookings", "booking_reference", "TEXT")
    add_column_if_missing(cursor, "bookings", "seat_count", "INTEGER")
    add_column_if_missing(cursor, "bookings", "ticket_price", "INTEGER")
    add_column_if_missing(cursor, "bookings", "total_price", "INTEGER")
    connection.commit()
    connection.close()


def seed_data():
    connection = get_db_connection()
    cursor = connection.cursor()
    cursor.execute("SELECT COUNT(*) AS total FROM buses")
    count = cursor.fetchone()["total"]

    if count == 0:
        seed_buses = [
            ("Chennai", "Bangalore", "06:00 AM", 40, 35),
            ("Chennai", "Bangalore", "10:00 AM", 40, 40),
            ("Chennai", "Hyderabad", "02:00 PM", 30, 25),
            ("Chennai", "Coimbatore", "06:00 PM", 35, 30),
            ("Chennai", "Madurai", "09:00 PM", 40, 20),
            ("Bangalore", "Chennai", "07:00 AM", 40, 32),
            ("Bangalore", "Hyderabad", "01:00 PM", 35, 28),
            ("Bangalore", "Mysore", "05:00 PM", 30, 22),
            ("Hyderabad", "Chennai", "08:00 AM", 40, 33),
            ("Hyderabad", "Bangalore", "03:00 PM", 35, 30),
            ("Hyderabad", "Vijayawada", "07:00 PM", 25, 18),
            ("Coimbatore", "Chennai", "06:30 AM", 35, 27),
            ("Madurai", "Chennai", "08:30 AM", 40, 34),
            ("Trichy", "Chennai", "11:00 AM", 30, 26),
            ("Chennai", "Pondicherry", "07:30 AM", 25, 15),
            ("Pondicherry", "Chennai", "06:00 PM", 25, 10),
            ("Bangalore", "Chennai", "09:00 PM", 40, 12),
            ("Chennai", "Bangalore", "11:30 PM", 40, 5),
        ]
        buses = [
            (
                source,
                destination,
                time,
                total_seats,
                available_seats,
                default_fare_for_route(source, destination, index + 1),
            )
            for index, (source, destination, time, total_seats, available_seats) in enumerate(seed_buses)
        ]
        cursor.executemany(
            """
            INSERT INTO buses (source, destination, time, total_seats, available_seats, fare)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            buses,
        )
        connection.commit()

    connection.close()


def migrate_existing_data():
    connection = get_db_connection()
    backfill_bus_fares(connection)
    normalize_existing_booking_rows(connection)
    backfill_booking_order_metadata(connection)
    cursor = connection.cursor()
    cursor.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_bus_seat_unique
        ON bookings (bus_id, seat_number)
        WHERE seat_number IS NOT NULL
        """
    )
    cursor.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_bookings_bus
        ON bookings (bus_id)
        """
    )
    cursor.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_bookings_reference
        ON bookings (booking_reference)
        """
    )
    connection.commit()
    connection.close()


def initialize_database():
    preferred_path = Path(os.environ.get("BUS_BOOKING_DB_PATH", DEFAULT_DATABASE_PATH))
    using_env_override = "BUS_BOOKING_DB_PATH" in os.environ
    set_database_path(preferred_path)

    try:
        init_db()
        seed_data()
        migrate_existing_data()
    except sqlite3.OperationalError as exc:
        if using_env_override:
            raise

        recovered_path = Path(tempfile.gettempdir()) / "bus_booking_app_runtime.db"
        set_database_path(recovered_path)
        init_db()
        seed_data()
        migrate_existing_data()
        print(
            f"Falling back to recovered database at {recovered_path.name} "
            f"because {preferred_path.name} could not be updated: {exc}"
        )


initialize_database()


@app.get("/api/health")
def health():
    return jsonify(
        {
            "status": "success",
            "message": "Bus booking API is ready.",
            "api_base": "/api",
            "database": get_database_path().name,
        }
    )


@app.get("/api/meta")
def meta():
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        SELECT DISTINCT city
        FROM (
            SELECT source AS city FROM buses
            UNION
            SELECT destination AS city FROM buses
        )
        ORDER BY city
        """
    )
    cities = [row["city"] for row in cursor.fetchall()]

    cursor.execute(
        """
        SELECT
            source,
            destination,
            COUNT(*) AS trips,
            SUM(available_seats) AS available_seats
        FROM buses
        GROUP BY source, destination
        ORDER BY trips DESC, available_seats DESC, source ASC, destination ASC
        LIMIT 6
        """
    )
    featured_routes = [dict(row) for row in cursor.fetchall()]
    connection.close()

    return jsonify(
        {
            "status": "success",
            "cities": cities,
            "featured_routes": featured_routes,
        }
    )


@app.post("/login")
@app.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}
    role = data.get("role", "user")

    if role not in {"user", "admin"}:
        return json_error("Role must be either 'user' or 'admin'.")

    if role == "admin":
        if data.get("username") == ADMIN_USERNAME and data.get("password") == ADMIN_PASSWORD:
            return jsonify(
                {
                    "status": "success",
                    "role": "admin",
                    "message": "Admin access granted.",
                }
            )

        return json_error("Invalid admin credentials.", 401)

    return jsonify(
        {
            "status": "success",
            "role": "user",
            "message": "Traveler mode enabled.",
        }
    )


@app.post("/search")
@app.post("/api/search")
def search():
    data = request.get_json(silent=True) or {}
    source = normalize_city(data.get("source", ""))
    destination = normalize_city(data.get("destination", ""))

    if not source or not destination:
        return json_error("Source and destination are required.")

    if source == destination:
        return json_error("Source and destination must be different.")

    connection = get_db_connection()
    cursor = connection.cursor()
    cursor.execute(
        """
        SELECT *
        FROM buses
        WHERE LOWER(source) = LOWER(?) AND LOWER(destination) = LOWER(?)
        ORDER BY id ASC
        """,
        (source, destination)
    )
    buses = [bus_to_dict(row) for row in cursor.fetchall()]
    connection.close()

    return jsonify(
        {
            "status": "success",
            "route": {
                "source": source,
                "destination": destination,
            },
            "count": len(buses),
            "buses": buses,
        }
    )


@app.get("/api/buses/<int:bus_id>")
def bus_details(bus_id: int):
    connection = get_db_connection()
    cursor = connection.cursor()
    bus_row = get_bus_or_none(cursor, bus_id)

    if bus_row is None:
        connection.close()
        return json_error("The selected bus could not be found.", 404)

    booking_rows = get_booking_rows_for_bus(cursor, bus_id)
    bus = serialize_bus_with_seats(bus_row, booking_rows)
    bookings = [booking_to_dict(row) for row in booking_rows]
    booking_groups = build_booking_groups(booking_rows)
    connection.close()

    return jsonify(
        {
            "status": "success",
            "bus": bus,
            "bookings": bookings,
            "booking_groups": booking_groups,
        }
    )


@app.post("/book")
@app.post("/api/book")
def book():
    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = normalize_phone(data.get("phone", ""))
    bus_id = data.get("bus_id")
    seat_numbers_input = data.get("seat_numbers")

    if seat_numbers_input is None and data.get("seat_number") is not None:
        seat_numbers_input = [data.get("seat_number")]

    if not name:
        return json_error("Passenger name is required.")
    if not email or not is_valid_email(email):
        return json_error("A valid passenger email is required.")
    if len(phone) < 10:
        return json_error("A valid passenger phone number is required.")

    try:
        bus_id = int(bus_id)
    except (TypeError, ValueError):
        return json_error("A valid bus_id is required.")

    if not isinstance(seat_numbers_input, (list, tuple, set)) or not seat_numbers_input:
        return json_error("Select at least one seat before confirming the booking.")

    seat_numbers: list[int] = []
    seen_seats: set[int] = set()
    try:
        for seat_number in seat_numbers_input:
            normalized_seat = int(seat_number)
            if normalized_seat in seen_seats:
                return json_error("Choose each seat only once per booking.")
            seen_seats.add(normalized_seat)
            seat_numbers.append(normalized_seat)
    except (TypeError, ValueError):
        return json_error("Each selected seat must be a valid number.")

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("BEGIN IMMEDIATE")
        bus_row = get_bus_or_none(cursor, bus_id)

        if bus_row is None:
            connection.rollback()
            connection.close()
            return json_error("The selected bus could not be found.", 404)

        booking_rows = get_booking_rows_for_bus(cursor, bus_id)
        bus = serialize_bus_with_seats(bus_row, booking_rows)
        selected_seat_count = len(seat_numbers)

        invalid_seats = sorted(
            seat_number
            for seat_number in seat_numbers
            if seat_number < 1 or seat_number > bus["total_seats"]
        )
        if invalid_seats:
            connection.rollback()
            connection.close()
            return json_error("One or more selected seats are outside the valid seat range.")

        if bus["available_seats"] < selected_seat_count:
            connection.rollback()
            connection.close()
            return json_error("There are not enough seats left on this departure.", 409)

        taken_seats = set(bus["taken_seat_numbers"])
        unavailable_seats = sorted(seat_number for seat_number in seat_numbers if seat_number in taken_seats)
        if unavailable_seats:
            connection.rollback()
            connection.close()
            locked_label = ", ".join(str(seat_number) for seat_number in unavailable_seats)
            return json_error(f"Seats {locked_label} are no longer available.", 409)

        ticket_price = int(bus["fare"])
        total_price = ticket_price * selected_seat_count
        booking_reference = f"BK-{bus_id}-{uuid.uuid4().hex[:8].upper()}"

        for seat_number in seat_numbers:
            cursor.execute(
                """
                INSERT INTO bookings (
                    name,
                    phone,
                    email,
                    seat_number,
                    bus_id,
                    created_at,
                    booking_reference,
                    seat_count,
                    ticket_price,
                    total_price
                )
                VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?)
                """,
                (
                    name,
                    phone,
                    email,
                    seat_number,
                    bus_id,
                    booking_reference,
                    selected_seat_count,
                    ticket_price,
                    total_price,
                ),
            )

        cursor.execute(
            """
            UPDATE buses
            SET available_seats = available_seats - ?
            WHERE id = ? AND available_seats >= ?
            """,
            (selected_seat_count, bus_id, selected_seat_count),
        )

        if cursor.rowcount == 0:
            connection.rollback()
            connection.close()
            return json_error("This departure became unavailable before confirmation.", 409)

        updated_bus_row = get_bus_or_none(cursor, bus_id)
        updated_booking_rows = get_booking_rows_for_bus(cursor, bus_id)
        updated_bus = serialize_bus_with_seats(updated_bus_row, updated_booking_rows)

        cursor.execute(
            """
            SELECT
                bookings.id,
                bookings.name,
                bookings.phone,
                bookings.email,
                bookings.seat_number,
                bookings.bus_id,
                bookings.created_at,
                bookings.booking_reference,
                bookings.seat_count,
                bookings.ticket_price,
                bookings.total_price,
                buses.source,
                buses.destination,
                buses.time,
                buses.fare
            FROM bookings
            LEFT JOIN buses ON buses.id = bookings.bus_id
            WHERE bookings.booking_reference = ?
            ORDER BY bookings.seat_number ASC, bookings.id ASC
            """,
            (booking_reference,),
        )
        inserted_rows = cursor.fetchall()
        bookings = [booking_to_dict(row) for row in inserted_rows]
        booking_group = build_booking_groups(inserted_rows)[0]
        connection.commit()
    except sqlite3.IntegrityError:
        connection.rollback()
        connection.close()
        return json_error("One of the selected seats has already been booked.", 409)
    except sqlite3.DatabaseError:
        connection.rollback()
        connection.close()
        return json_error("Booking could not be completed because of a database error.", 500)

    connection.close()
    seat_label = ", ".join(str(seat_number) for seat_number in booking_group["seat_numbers"])
    return jsonify(
        {
            "status": "success",
            "message": f"Booking confirmed for seats {seat_label}. Total fare is {total_price}.",
            "bookings": bookings,
            "booking_group": booking_group,
            "bus": updated_bus,
        }
    )


@app.post("/cancel")
@app.post("/api/cancel")
def cancel():
    data = request.get_json(silent=True) or {}
    booking_ref = data.get("booking_reference")
    user_email = data.get("email", "").strip().lower()

    if not booking_ref or not user_email:
        return json_error("Valid booking_reference and user email required for cancellation.", 400)

    connection = get_db_connection()
    cursor = connection.cursor()
    
    try:
        cursor.execute("BEGIN IMMEDIATE")
        
        cursor.execute(
            """
            SELECT bus_id, seat_count, COUNT(*) as row_count
            FROM bookings 
            WHERE booking_reference = ? AND LOWER(email) = LOWER(?)
            GROUP BY bus_id, seat_count
            """,
            (booking_ref, user_email)
        )
        group = cursor.fetchone()
        
        if not group:
            connection.rollback()
            connection.close()
            return json_error("No matching booking found for this email.", 404)
        
        cursor.execute(
            "DELETE FROM bookings WHERE booking_reference = ? AND LOWER(email) = LOWER(?)",
            (booking_ref, user_email)
        )
        deleted_rows = cursor.rowcount
        
        if deleted_rows == 0:
            connection.rollback()
            connection.close()
            return json_error("No matching bookings found to cancel.", 404)
        
        cursor.execute(
            """
            UPDATE buses 
            SET available_seats = available_seats + ?
            WHERE id = ?
            """,
            (group["seat_count"], group["bus_id"])
        )
        
        if cursor.rowcount == 0:
            connection.rollback()
            connection.close()
            return json_error("Bus not found for seat restoration.", 500)
        
        connection.commit()
        
        return jsonify({
            "status": "success",
            "message": f"Cancelled {deleted_rows} booking row(s). Restored {group['seat_count']} seats on bus {group['bus_id']}.",
            "deleted_rows": deleted_rows,
            "restored_seats": group["seat_count"],
            "bus_id": group["bus_id"]
        })
        
    except sqlite3.Error as e:
        connection.rollback()
        connection.close()
        return json_error(f"Database error during cancellation: {str(e)}", 500)
    finally:
        connection.close()


@app.get("/admin-data")
@app.get("/api/admin-data")
def admin_data():
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("SELECT * FROM buses ORDER BY id ASC")
    bus_rows = cursor.fetchall()

    cursor.execute(
        """
        SELECT
            bookings.id,
            bookings.name,
            bookings.phone,
            bookings.email,
            bookings.seat_number,
            bookings.bus_id,
            bookings.created_at,
            bookings.booking_reference,
            bookings.seat_count,
            bookings.ticket_price,
            bookings.total_price,
            buses.source,
            buses.destination,
            buses.time,
            buses.fare
        FROM bookings
        LEFT JOIN buses ON buses.id = bookings.bus_id
        ORDER BY bookings.created_at DESC, bookings.id DESC
        """
    )
    booking_rows = cursor.fetchall()
    connection.close()

    bookings = [booking_to_dict(row) for row in booking_rows]
    booking_groups = build_booking_groups(booking_rows)
    bookings_by_bus = defaultdict(list)
    for row in booking_rows:
        bookings_by_bus[row["bus_id"]].append(row)

    buses = [
        serialize_bus_with_seats(bus_row, bookings_by_bus.get(bus_row["id"], []))
        for bus_row in bus_rows
    ]

    return jsonify(
        {
            "status": "success",
            "buses": buses,
            "bookings": bookings,
            "booking_groups": booking_groups,
            "total": len(booking_groups),
            "summary": build_summary(buses, booking_groups),
        }
    )


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path: str):
    if path.startswith("api/"):
        return json_error("API route not found.", 404)

    if path:
        requested_file = FRONTEND_DIST_DIR / path
        if requested_file.exists() and requested_file.is_file():
            return send_from_directory(FRONTEND_DIST_DIR, path)

    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.exists():
        return send_from_directory(FRONTEND_DIST_DIR, "index.html")

    return json_error(
        "Frontend build not found. Run the Vite build in the frontend directory first.",
        404,
    )


if __name__ == "__main__":
    app.run(debug=True)

    