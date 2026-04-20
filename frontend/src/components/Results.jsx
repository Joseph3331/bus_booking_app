import Card from "./ui/Card";
import Button from "./ui/Button";

function Results({ buses, setSelectedBus, setPage }) {
  return (
    <div className="container">
      <h2>Available Buses</h2>

      {buses.length === 0 ? (
        <p>No buses found</p>
      ) : (
        buses.map((bus) => (
          <Card key={bus[0]}>
            <h3>{bus[1]} → {bus[2]}</h3>
            <p>{bus[3]}</p>
            <p>Seats Left: {bus[5]}</p>

            <Button
              text="Book Now"
              onClick={() => {
                setSelectedBus(bus);
                setPage("booking");
              }}
            />
          </Card>
        ))
      )}
    </div>
  );
}

export default Results;