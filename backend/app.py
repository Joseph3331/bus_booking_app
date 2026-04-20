from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3 #import all of the requirements

app = Flask(__name__)
CORS(app) #enable CORS for the app

def init_db():
    conn=sqlite3.connect('bus_booking.db')
    c=conn.cursor()
    c.execute('''
    CREATE TABLE IF NOT EXISTS buses (
        id INTEGER PRIMARY KEY,
        source TEXT,
        destination TEXT,
        time TEXT,
        total_seats INTEGER,
        available_seats INTEGER
    )
    ''')

    # Booking table
    c.execute('''
    CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY,
        name TEXT,
        bus_id INTEGER
    )
    ''')
    conn.commit()
    conn.close()
init_db()

def seed_data():
    conn=sqlite3.connect('bus_booking.db')
    c=conn.cursor()
    c.execute("SELECT COUNT(*) FROM buses") 
    count = c.fetchone()[0]

    if count == 0:
        buses = [
            # Chennai Routes
            ("Chennai", "Bangalore", "06:00 AM", 40, 35),
            ("Chennai", "Bangalore", "10:00 AM", 40, 40),
            ("Chennai", "Hyderabad", "02:00 PM", 30, 25),
            ("Chennai", "Coimbatore", "06:00 PM", 35, 30),
            ("Chennai", "Madurai", "09:00 PM", 40, 20),

            # Bangalore Routes
            ("Bangalore", "Chennai", "07:00 AM", 40, 32),
            ("Bangalore", "Hyderabad", "01:00 PM", 35, 28),
            ("Bangalore", "Mysore", "05:00 PM", 30, 22),

            # Hyderabad Routes
            ("Hyderabad", "Chennai", "08:00 AM", 40, 33),
            ("Hyderabad", "Bangalore", "03:00 PM", 35, 30),
            ("Hyderabad", "Vijayawada", "07:00 PM", 25, 18),

            # Tamil Nadu Internal
            ("Coimbatore", "Chennai", "06:30 AM", 35, 27),
            ("Madurai", "Chennai", "08:30 AM", 40, 34),
            ("Trichy", "Chennai", "11:00 AM", 30, 26),

            # Extra variety
            ("Chennai", "Pondicherry", "07:30 AM", 25, 15),
            ("Pondicherry", "Chennai", "06:00 PM", 25, 10),
            ("Bangalore", "Chennai", "09:00 PM", 40, 12),
            ("Chennai", "Bangalore", "11:30 PM", 40, 5),
        ]
        c.executemany(
            "INSERT INTO buses (source, destination, time, total_seats, available_seats) VALUES (?, ?, ?, ?, ?)",
            buses
        )
        conn.commit()
        conn.close()

seed_data()

@app.route('/login', methods=['POST'])
def login():
    data=request.json
    if(data['role'] == "admin"):
        if(data['username'] == "admin" and data['password'] == "admin123"):
            return jsonify({"status": "success", "role": "admin"})
        else:
            return jsonify({"status": "error", "message": "Invalid credentials"}), 
    return jsonify({"status": "success", "role": "user"})


@app.route('/search', methods=['POST'])
def search():
    data = request.json

    source = data['source']
    destination = data['destination']

    conn = sqlite3.connect('bus_booking.db')
    c = conn.cursor()

    c.execute(
        "SELECT * FROM buses WHERE source=? AND destination=?",
        (source, destination)
    )

    buses = c.fetchall()
    conn.close()

    return jsonify({
        "buses": buses
    })

@app.route('/book', methods=['POST'])
def book():
    data = request.json

    name = data['name']
    bus_id = data['bus_id']

    conn = sqlite3.connect('bus_booking.db')
    c = conn.cursor()

    # Save booking
    c.execute(
        "INSERT INTO bookings (name, bus_id) VALUES (?, ?)",
        (name, bus_id)
    )

    # Reduce seats
    c.execute(
        "UPDATE buses SET available_seats = available_seats - 1 WHERE id=?",
        (bus_id,)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "status": "success",
        "message": "Booking confirmed"
    })

@app.route('/admin-data', methods=['GET'])
def admin_data():
    conn = sqlite3.connect('bus_booking.db')
    c = conn.cursor()

    c.execute("SELECT * FROM buses")
    buses = c.fetchall()

    c.execute("SELECT * FROM bookings")
    bookings = c.fetchall()

    conn.close()

    return jsonify({
        "buses": buses,
        "bookings": bookings,
        "total": len(bookings)
    })

if __name__ == '__main__':
    app.run(debug=True)