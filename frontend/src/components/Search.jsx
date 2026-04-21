import { useEffect, useMemo, useState } from "react";
import { getSearchMeta, searchBuses } from "../utils/api";
import GradientText from "./bits/GradientText";
import Card from "./ui/Card";
import Button from "./ui/Button";
import SelectField from "./ui/SelectField";

const fallbackPopularRoutes = [
  ["Chennai", "Bangalore"],
  ["Hyderabad", "Chennai"],
  ["Bangalore", "Mysore"],
  ["Chennai", "Pondicherry"],
];

function normalizeCity(value) {
  return value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function Search({
  role,
  searchDraft,
  setSearchDraft,
  setBuses,
  setPage,
  setLoginMode,
  setNotice,
}) {
  const [source, setSource] = useState(searchDraft.source);
  const [destination, setDestination] = useState(searchDraft.destination);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState({ cities: [], featuredRoutes: [] });

  useEffect(() => {
    let isMounted = true;

    getSearchMeta()
      .then((response) => {
        if (!isMounted) {
          return;
        }

        setMeta({
          cities: response.cities || [],
          featuredRoutes:
            (response.featuredRoutes || []).map((route) => [
              route.source,
              route.destination,
            ]) || [],
        });
      })
      .catch(() => {
        if (!isMounted) {
          return;
        }

        setMeta({
          cities: [],
          featuredRoutes: fallbackPopularRoutes,
        });
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingMeta(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const routeLabel = useMemo(() => {
    if (!source || !destination) {
      return "Search routes across your connected city network.";
    }

    return `Looking for departures between ${normalizeCity(source)} and ${normalizeCity(destination)}.`;
  }, [destination, source]);

  const handleSearch = async () => {
    const normalizedSource = normalizeCity(source);
    const normalizedDestination = normalizeCity(destination);

    if (!normalizedSource || !normalizedDestination) {
      setError("Enter both cities before searching.");
      return;
    }

    if (normalizedSource === normalizedDestination) {
      setError("Choose two different cities for this route search.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const response = await searchBuses({
        source: normalizedSource,
        destination: normalizedDestination,
      });

      setSearchDraft({
        source: normalizedSource,
        destination: normalizedDestination,
      });
      setBuses(response.buses || []);
      setPage("results");
      setNotice({
        type: "info",
        message: `Loaded ${(response.buses || []).length} departures for ${normalizedSource} to ${normalizedDestination}.`,
      });
    } catch (searchError) {
      setError(searchError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const applyPopularRoute = ([nextSource, nextDestination]) => {
    setSource(nextSource);
    setDestination(nextDestination);
    setError("");
  };

  const popularRoutes =
    meta.featuredRoutes.length > 0 ? meta.featuredRoutes : fallbackPopularRoutes;
  const cityOptions = useMemo(() => {
    const uniqueCities = new Set(
      (meta.cities.length > 0 ? meta.cities : popularRoutes.flat()).filter(Boolean),
    );
    return [...uniqueCities].sort((left, right) => left.localeCompare(right));
  }, [meta.cities, popularRoutes]);

  const openAdminAccess = () => {
    if (role === "admin") {
      setPage("admin");
      return;
    }

    setLoginMode("admin");
    setPage("login");
    setNotice({
      type: "info",
      message: "Switch to admin access to open the operations dashboard.",
    });
  };

  return (
    <section className="page page--search">
      <div className="hero-panel">
        <div className="hero-panel__copy">
          <span className="eyebrow">Trip planner</span>
          <h1 className="section-title">
            Find the next departure with
            <GradientText
              className="section-title__gradient"
              colors={["#7ad3ff", "#34d0b6", "#ffb84d"]}
              animationSpeed={7}
            >
              live seat context
            </GradientText>
          </h1>
          <p className="section-lead">{routeLabel}</p>
        </div>

        <Card className="planner-card">
          <div className="planner-card__header">
            <div>
              <span className="eyebrow">Route search</span>
              <h2>Build your trip</h2>
            </div>
            <button
              type="button"
              className="swap-button"
              onClick={() => {
                setSource(destination);
                setDestination(source);
              }}
            >
              Swap
            </button>
          </div>

          <SelectField
            label="From"
            placeholder="Choose departure city"
            value={source}
            onChange={(event) => setSource(event.target.value)}
            options={cityOptions}
          />
          <SelectField
            label="To"
            placeholder="Choose arrival city"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            options={cityOptions}
          />

          <Button onClick={handleSearch} disabled={isLoading}>
            {isLoading ? "Searching departures..." : "Find departures"}
          </Button>

          {error && <p className="form-message form-message--error">{error}</p>}
        </Card>
      </div>

      <div className="content-grid content-grid--two-up">
        <Card className="info-card" interactive={false}>
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Popular routes</span>
              <h3>{isLoadingMeta ? "Loading route suggestions..." : "Prefill a common trip"}</h3>
            </div>
          </div>

          <div className="route-chip-list">
            {popularRoutes.map((route) => (
              <button
                key={route.join("-")}
                type="button"
                className="route-chip"
                onClick={() => applyPopularRoute(route)}
              >
                {route[0]} to {route[1]}
              </button>
            ))}
          </div>
        </Card>

        <Card className="info-card" interactive={false}>
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Operations access</span>
              <h3>{role === "admin" ? "Open the admin dashboard" : "Need the admin panel?"}</h3>
            </div>
          </div>

          <ul className="feature-list">
            <li>Review all bus inventory and current seat pressure.</li>
            <li>See every passenger booking with contact details and seat numbers.</li>
            <li>Monitor route demand and booking activity in one place.</li>
          </ul>

          <Button variant="secondary" onClick={openAdminAccess}>
            {role === "admin" ? "Go to admin dashboard" : "Admin sign-in"}
          </Button>
        </Card>
      </div>
    </section>
  );
}

export default Search;
