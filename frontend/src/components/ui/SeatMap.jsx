function buildSeatRows(totalSeats) {
  const seatNumbers = Array.from({ length: totalSeats }, (_, index) => index + 1);
  const rows = [];

  for (let index = 0; index < seatNumbers.length; index += 4) {
    const currentRow = seatNumbers.slice(index, index + 4);
    rows.push({
      left: currentRow.slice(0, 2),
      right: currentRow.slice(2, 4),
    });
  }

  return rows;
}

function SeatMap({
  totalSeats,
  takenSeatNumbers = [],
  selectedSeats = [],
  selectedSeat = null,
  onSelect,
  compact = false,
}) {
  const rows = buildSeatRows(totalSeats);
  const takenSeats = new Set(takenSeatNumbers);
  const activeSelection = new Set(
    selectedSeats.length > 0
      ? selectedSeats
      : selectedSeat !== null
        ? [selectedSeat]
        : [],
  );
  const isInteractive = typeof onSelect === "function";

  return (
    <div className={`seat-map ${compact ? "seat-map--compact" : ""}`}>
      {!compact && (
        <div className="seat-map__legend">
          <span className="seat-legend">
            <span className="seat-legend__swatch seat-legend__swatch--available" />
            Available
          </span>
          <span className="seat-legend">
            <span className="seat-legend__swatch seat-legend__swatch--selected" />
            Selected
          </span>
          <span className="seat-legend">
            <span className="seat-legend__swatch seat-legend__swatch--locked" />
            Locked
          </span>
        </div>
      )}

      <div className="seat-map__driver">Driver</div>

      <div className="seat-map__rows">
        {rows.map((row, rowIndex) => (
          <div key={`row-${rowIndex}`} className="seat-map__row">
            <div className="seat-map__group">
              {row.left.map((seatNumber) => {
                const isLocked = takenSeats.has(seatNumber);
                const isSelected = activeSelection.has(seatNumber);

                return (
                  <button
                    key={seatNumber}
                    type="button"
                    className={`seat ${isLocked ? "seat--locked" : ""} ${isSelected ? "seat--selected" : ""} ${!isLocked && !isSelected ? "seat--available" : ""} ${compact ? "seat--compact" : ""}`.trim()}
                    onClick={() => {
                      if (!isLocked && isInteractive) {
                        onSelect(seatNumber);
                      }
                    }}
                    disabled={isLocked || !isInteractive}
                  >
                    {seatNumber}
                  </button>
                );
              })}
            </div>

            <span className="seat-map__aisle" aria-hidden="true" />

            <div className="seat-map__group">
              {row.right.map((seatNumber) => {
                const isLocked = takenSeats.has(seatNumber);
                const isSelected = activeSelection.has(seatNumber);

                return (
                  <button
                    key={seatNumber}
                    type="button"
                    className={`seat ${isLocked ? "seat--locked" : ""} ${isSelected ? "seat--selected" : ""} ${!isLocked && !isSelected ? "seat--available" : ""} ${compact ? "seat--compact" : ""}`.trim()}
                    onClick={() => {
                      if (!isLocked && isInteractive) {
                        onSelect(seatNumber);
                      }
                    }}
                    disabled={isLocked || !isInteractive}
                  >
                    {seatNumber}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default SeatMap;
