import { useState } from "react";
import { searchBuses } from "../utils/api";
import Card from "./ui/Card";
import Button from "./ui/Button";
import Input from "./ui/Input";

function Search({ setBuses, setPage }) {
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");

  const handleSearch = async () => {
    const res = await searchBuses({ source, destination });
    setBuses(res.buses);
    setPage("results");
  };

  return (
    <div className="container">
      <Card>
        <h2>Search Buses</h2>

        <Input placeholder="Source" onChange={(e) => setSource(e.target.value)} />
        <Input placeholder="Destination" onChange={(e) => setDestination(e.target.value)} />

        <Button text="Search" onClick={handleSearch} />
      </Card>
    </div>
  );
}

export default Search;