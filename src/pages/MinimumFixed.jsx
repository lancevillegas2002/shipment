import { useState } from "react";
import LocationInput, { useLocations } from "../components/LocationInput";
import "../styles/Fixed.css";

const INITIAL_BRACKETS = [
  { id: "b1", min: 1, max: 50, rate: 4800, isFixed: true },
  { id: "b2", min: 51, max: 100, rate: 95, isFixed: false },
  { id: "b3", min: 101, max: 150, rate: 90, isFixed: false },
  { id: "b4", min: 151, max: 500, rate: 85, isFixed: false },
];

const createRoute = (brackets) => ({
  id: crypto.randomUUID(),
  origin: "",
  destination: "",
  rates: brackets.map(({ rate }) => rate),
});

const increaseRate = (rate) => Math.round((Number(rate) * 1.25 + Number.EPSILON) * 100) / 100;

const money = (value) => Number(value).toLocaleString("en-PH", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

function validateBrackets(brackets) {
  for (let i = 0; i < brackets.length; i++) {
    const { min, max } = brackets[i];
    if (min === "" || max === "" || !Number.isSafeInteger(Number(min)) ||
        !Number.isSafeInteger(Number(max)) || Number(min) < 1 || Number(max) < Number(min)) {
      return "Enter valid positive whole-number weight ranges.";
    }
    if (i === 0 && Number(min) !== 1) return "The first bracket must start at 1 kg.";
    if (i > 0 && Number(min) !== Number(brackets[i - 1].max) + 1) {
      return "Weight brackets must be consecutive, without gaps or overlaps.";
    }
  }
  return "";
}

export default function MinimumFixed() {
  const { locations, loading, error } = useLocations();
  const [brackets, setBrackets] = useState(INITIAL_BRACKETS);
  const [routes, setRoutes] = useState(() => [createRoute(INITIAL_BRACKETS)]);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [weight, setWeight] = useState("");
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");

  const bracketError = validateBrackets(brackets);
  const completeRoutes = routes.filter((r) => r.origin && r.destination && r.origin !== r.destination);
  const originOptions = locations.filter((l) => completeRoutes.some((r) => r.origin === l.value));
  const activeOrigin = originOptions.some((l) => l.value === origin) ? origin : "";
  const destinationOptions = locations.filter((l) => completeRoutes.some((r) => r.origin === activeOrigin && r.destination === l.value));
  const activeDestination = destinationOptions.some((l) => l.value === destination) ? destination : "";

  function clearResult() {
    setResult(null);
    setStatus("");
  }

  function updateRoute(id, field, value) {
    setRoutes((current) => current.map((route) => route.id === id ? { ...route, [field]: value } : route));
    if (field === "origin" || field === "destination") {
      setOrigin("");
      setDestination("");
    }
    clearResult();
  }

  function updateRate(id, index, value) {
    setRoutes((current) => current.map((route) => route.id === id ? {
      ...route, rates: route.rates.map((rate, i) => i === index ? value : rate),
    } : route));
    clearResult();
  }

  function updateBracket(index, field, value) {
    setBrackets((current) => current.map((b, i) => i === index ? { ...b, [field]: value } : b));
    clearResult();
  }

  function addBracket() {
    if (bracketError) return;
    // Increase the most recent per-kilogram rate, not a flat charge.
    const previousIndex = brackets.map((b) => b.isFixed).lastIndexOf(false);
    if (previousIndex === -1) {
      return setStatus("Keep at least one per-kilogram bracket before adding a bracket.");
    }
    if (routes.some((route) => {
      const rate = route.rates[previousIndex];
      return rate === "" || !Number.isFinite(Number(rate)) || Number(rate) < 0;
    })) {
      return setStatus("Enter valid previous per-kilogram rates.");
    }
    const max = Number(brackets.at(-1).max);
    setBrackets((current) => [...current, {
      id: crypto.randomUUID(),
      min: max + 1,
      max: max + 250,
      rate: increaseRate(brackets[previousIndex].rate),
      isFixed: false,
    }]);
    setRoutes((current) => current.map((route) => ({
      ...route,
      rates: [...route.rates, increaseRate(route.rates[previousIndex])],
    })));
    clearResult();
  }

  function removeBracket() {
    if (brackets.length <= 1) return;
    setBrackets((current) => current.slice(0, -1));
    setRoutes((current) => current.map((route) => ({ ...route, rates: route.rates.slice(0, -1) })));
    clearResult();
  }

  function removeRoute(id) {
    setRoutes((current) => current.filter((route) => route.id !== id));
    setOrigin("");
    setDestination("");
    clearResult();
  }

  function calculate() {
    clearResult();
    if (bracketError) return setStatus(bracketError);
    if (!activeOrigin || !activeDestination) return setStatus("Select a configured origin and destination.");
    const actualWeight = Number(weight);
    const max = Number(brackets.at(-1).max);
    if (!Number.isFinite(actualWeight) || actualWeight < 1 || actualWeight > max) {
      return setStatus(`Enter a weight from 1 to ${max} kg.`);
    }
    const matching = completeRoutes.filter((r) => r.origin === activeOrigin && r.destination === activeDestination);
    if (matching.length !== 1) return setStatus("Remove duplicate pricing rows for this route.");
    // Use the whole-number portion only to identify the bracket.
    // Keep the original actualWeight for the freight calculation.
    const bracketWeight = Math.round(actualWeight);
    const index = brackets.findIndex(
      (b) => bracketWeight >= Number(b.min) &&
        bracketWeight <= Number(b.max)
    );
    if (index === -1) return setStatus("Weight is outside the configured brackets.");
    const rawRate = matching[0].rates[index];
    const rate = Number(rawRate);
    if (rawRate === "" || !Number.isFinite(rate) || rate < 0) return setStatus("Enter a valid bracket rate.");
    let price;

    // Minimum Fixed Bracket Pricing formula
    if (brackets[index].isFixed === true) {
      price = rate;
    } else {
      price = actualWeight * rate;
    }

    setResult({ weight: actualWeight, bracket: brackets[index], rate, price });
  }

  return (
    <main className="cargo-fixed-page">
      <section className="cargo-fixed-card">
        <h1>Minimum Fixed Bracket Pricing</h1>
        {error && <p className="cargo-error" role="alert">{error} Refresh the page to retry.</p>}
        <div className="cargo-table-wrap">
          <table className="cargo-route-table">
            <thead>
              <tr>
                <th className="cargo-location-col">Origin</th>
                <th className="cargo-location-col">Destination</th>
                {brackets.map((b, i) => (
                  <th key={b.id} className="cargo-rate-col">
                    <div className="cargo-bracket-range">
                      <input type="number" min="1" step="1" aria-label={`Bracket ${i + 1} minimum weight`} value={b.min} onChange={(e) => updateBracket(i, "min", e.target.value)} />
                      <span>–</span>
                      <input type="number" min="1" step="1" aria-label={`Bracket ${i + 1} maximum weight`} value={b.max} onChange={(e) => updateBracket(i, "max", e.target.value)} />
                      <span>kg</span>
                    </div>
                    <label style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 12, textTransform: "none", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={b.isFixed}
                        onChange={(e) => updateBracket(i, "isFixed", e.target.checked)}
                      />
                      Fixed Charge
                    </label>
                  </th>
                ))}
                <th className="cargo-action-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((route) => (
                <tr key={route.id}>
                  <td><LocationInput value={route.origin} placeholder="Origin" options={locations.filter((l) => l.value !== route.destination)} loading={loading} error={error} onChange={(v) => updateRoute(route.id, "origin", v)} /></td>
                  <td><LocationInput value={route.destination} placeholder="Destination" options={locations.filter((l) => l.value !== route.origin)} loading={loading} error={error} onChange={(v) => updateRoute(route.id, "destination", v)} /></td>
                  {route.rates.map((rate, index) => (
                    <td key={brackets[index].id}>
                      <div className="cargo-rate-input"><span>₱</span><input type="number" min="0" step="0.01" aria-label={`Rate for bracket ${index + 1}`} value={rate} onChange={(e) => updateRate(route.id, index, e.target.value)} /></div>
                    </td>
                  ))}
                  <td><button type="button" className="cargo-remove" onClick={() => removeRoute(route.id)} aria-label="Remove pricing row" title="Remove row"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7" /></svg></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="cargo-table-actions">
          <button type="button" className="cargo-outline" onClick={() => { setRoutes((current) => [...current, createRoute(brackets)]); clearResult(); }}>+ Add Row</button>
          <div className="cargo-bracket-actions">
            {brackets.length > 1 && <button type="button" className="cargo-outline" onClick={removeBracket}>− Break Weight</button>}
            <button type="button" className="cargo-outline" disabled={Boolean(bracketError)} onClick={addBracket}>+ Break Weight</button>
          </div>
        </div>
        {bracketError && <p className="cargo-error" role="alert">{bracketError}</p>}
        <div className="cargo-calculator">
          <h2>Freight Calculator</h2>
          <div className="cargo-calculator-fields">
            <div className="cargo-field">
              <label htmlFor="minimum-origin">Origin</label>
              <select id="minimum-origin" value={activeOrigin} onChange={(e) => {
                setOrigin(e.target.value);
                setDestination("");
                clearResult();
              }}>
                <option value="">Select Origin</option>
                {originOptions.map((location) => (
                  <option key={location.value} value={location.value}>{location.label}</option>
                ))}
              </select>
            </div>
            <div className="cargo-field">
              <label htmlFor="minimum-destination">Destination</label>
              <select id="minimum-destination" value={activeDestination} disabled={!activeOrigin} onChange={(e) => {
                setDestination(e.target.value);
                clearResult();
              }}>
                <option value="">Select Destination</option>
                {destinationOptions.map((location) => (
                  <option key={location.value} value={location.value}>{location.label}</option>
                ))}
              </select>
            </div>
            <div className="cargo-field"><label htmlFor="minimum-cargo-weight">Weight (kg)</label><input id="minimum-cargo-weight" type="number" min="1" max={brackets.at(-1).max || undefined} step="0.01" placeholder="0.00" value={weight} onChange={(e) => { setWeight(e.target.value); clearResult(); }} /></div>
            <button type="button" className="cargo-primary" disabled={Boolean(bracketError)} onClick={calculate}>Calculate Price</button>
          </div>
          {status && <p className="cargo-error" role="alert">{status}</p>}
        </div>
        {result && (
          <section className="cargo-result" aria-live="polite">
            <h2>Scenario</h2>
            <p>Client shipped {result.weight} kilos of cargo using Minimum Fixed Bracket Pricing.<br />
              Client's cargo falls in the {result.bracket.min}–{result.bracket.max} kg bracket with a price of Php {money(result.rate)} as {result.bracket.isFixed ? "a fixed base rate" : "base rate per kilo"}.<br />
              The Freight charge for the shipment is Php {money(result.price)}; additional charges are not included in this price.</p>
            <div className="cargo-total"><span>Total :</span><strong>Php {money(result.price)}</strong></div>
          </section>
        )}
      </section>
    </main>
  );
}
