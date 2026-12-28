import { useState, useEffect } from "react";
import {
  Truck,
  ArrowRight,
  ArrowUpDown,
  ShieldCheck,
  CloudSun,
  Route,
  MapPin,
  CircleDot,
  ChevronDown,
} from "lucide-react";
import MapView from "./components/MapView";
import { levels, colors, inks, time, duration } from "./presentation";
const date = new Date(Date.now() + 3600000);
const initial = {
  origin: "Chicago, IL",
  destination: "Detroit, MI",
  step: 25,
  load: 32000,
  start: new Date(+date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16),
};
export default function App() {
  const [form, set] = useState(initial),
    [data, result] = useState(),
    [index, select] = useState(0),
    [error, warn] = useState(""),
    [busy, loading] = useState(false),
    [focus, zoom] = useState();
  const field = (k) => ({
    value: form[k],
    onChange: (e) => set({ ...form, [k]: e.target.value }),
    required: true,
  });
  async function submit(demo) {
    loading(true);
    warn("");
    const trip = demo ? initial : form,
      start = Date.parse(trip.start) / 1000;
    try {
      const res = await fetch(
        "/api?" + new URLSearchParams({ ...trip, start, demo }),
      );
      const d = await res.json();
      if (!res.ok) throw Error(d.error);
      result({ ...d, start, trip, demo });
      select(0);
    } catch (e) {
      warn(e.message);
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    submit(true);
  }, []);
  const r = data?.routes[index];
  return (
    <>
      <header>
        <b>
          <Truck />
          Haulcast
        </b>
        <strong>
          <Route size={18} />
          Route planner
        </strong>
        <span>
          <CloudSun size={19} /> Weather-aware routing
        </span>
      </header>
      <div className="layout">
        <aside>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(false);
            }}
          >
            <h2>Trip details</h2>
            <div className="places">
              <label>
                <CircleDot />{" "}
                <input
                  placeholder="Origin"
                  aria-label="Origin"
                  {...field("origin")}
                />
              </label>
              <label>
                <MapPin />
                <input
                  placeholder="Destination"
                  aria-label="Destination"
                  {...field("destination")}
                />
              </label>
              <button
                type="button"
                title="Swap locations"
                onClick={() =>
                  set({
                    ...form,
                    origin: form.destination,
                    destination: form.origin,
                  })
                }
              >
                <ArrowUpDown size={16} />
              </button>
            </div>
            <div className="row">
              <label>
                Departure · local
                <input type="datetime-local" {...field("start")} />
              </label>
              <label>
                Load (lb)
                <input type="number" min="0" {...field("load")} />
              </label>
            </div>
            <div className="row">
              Checkpoint spacing
              <div className="steps">
                {[10, 25, 50].map((step) => (
                  <button
                    type="button"
                    className={form.step === step ? "active" : ""}
                    key={step}
                    onClick={() => set({ ...form, step })}
                  >
                    {step} mi
                  </button>
                ))}
              </div>
            </div>
            <button className="primary" disabled={busy}>
              {busy ? "Checking routes…" : "Find routes"}
              <ArrowRight size={18} />
            </button>
            {error && <p role="alert">{error} Previous results unchanged.</p>}
          </form>
          {data && (
            <section key={data.start + "-" + data.demo}>
              <h2>
                Route options{" "}
                <small>
                  {data.demo ? "Sample trip · simulated" : "Forecast at ETA"}
                </small>
              </h2>
              <small>
                {data.trip.origin} → {data.trip.destination} · {data.trip.load}{" "}
                lb · {data.trip.step} mi
                <br />
                {time(data.start)} · Browser local time
              </small>
              {!data.recommended && <p>All routes blocked. Do not travel.</p>}
              {data.routes.map((route, i) => (
                <button
                  className={"card " + (i === index ? "chosen" : "")}
                  key={i}
                  onClick={() => select(i)}
                >
                  <div>
                    <em style={{ background: inks[i] }} /> Route {i + 1}
                    {!i && data.recommended && (
                      <b>
                        <ShieldCheck size={14} />
                        Recommended
                      </b>
                    )}
                    <small style={{ color: colors[route.worst] }}>
                      {levels[route.worst]}
                    </small>
                  </div>
                  <div>
                    {duration(route.seconds)} · {Math.round(route.miles)} mi{" "}
                    <small>ETA {time(data.start + route.seconds)}</small>
                  </div>
                  <div className="bar">
                    {route.exposure.map((n, j) => (
                      <span
                        key={j}
                        style={{
                          width: (n / route.miles) * 100 + "%",
                          background: colors[j],
                        }}
                      />
                    ))}
                  </div>
                </button>
              ))}
              <details key={index}>
                <summary>
                  Route {index + 1} · {r.points.length} checkpoints{" "}
                  <ChevronDown size={16} />
                </summary>
                <small>
                  {r.exposure
                    .map((n, i) => levels[i] + " " + n.toFixed(1) + " mi")
                    .join(" · ")}{" "}
                  · Avg {r.average.toFixed(2)}/4
                </small>
                {r.points.map((p) => (
                  <button
                    className="point"
                    key={p.mile}
                    onClick={() => zoom({ ...p })}
                  >
                    <div>
                      {Math.round(p.mile)} mi · {time(data.start + p.seconds)}{" "}
                      <small style={{ color: colors[p.risk] }}>
                        {levels[p.risk]}
                      </small>
                    </div>
                    <small>
                      Wind {p.weather[0].toFixed(1)} mph · Rain{" "}
                      {p.weather[1].toFixed(2)} · Snow {p.weather[2].toFixed(2)}{" "}
                      in/h
                    </small>
                  </button>
                ))}
              </details>
              <small>
                Driving routes only. Verify truck restrictions and closures.
                Dots show ETA risk. Heatmap shows risk at the selected hour.
                OSRM · Photon · Open-Meteo
              </small>
            </section>
          )}
        </aside>
        {data && <MapView {...{ data, index, select, focus }} />}
      </div>
    </>
  );
}
