import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Truck,
  ArrowRight,
  ArrowUpDown,
  ShieldCheck,
  Layers,
  CloudSun,
  Scan,
  Plus,
  Minus,
  Play,
  Pause,
  Route,
  MapPin,
  CircleDot,
  ChevronDown,
} from "lucide-react";
import "./style.css";

const levels = ["Low", "Moderate", "High", "Severe", "No Travel"],
  colors = ["#119970", "#e8a11b", "#ed692d", "#db3345", "#782e95"],
  inks = ["#315ff4", "#8871cc", "#59778f"];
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
const time = (t) =>
  new Date(t * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const duration = (s) =>
  Math.floor(Math.round(s / 60) / 60) + "h " + (Math.round(s / 60) % 60) + "m";
const ll = ([x, y]) => [y, x];
function MapView({ data, index, select, focus }) {
  const node = useRef(),
    map = useRef(),
    heat = useRef();
  const [hour, setHour] = useState(0),
    [show, toggle] = useState(true),
    [playing, play] = useState(false);
  function fit() {
    map.current.fitBounds(
      data.routes.flatMap((r) => r.line.map(ll)),
      {
        paddingTopLeft: [52, 96],
        paddingBottomRight: [52, 175],
        animate: false,
      },
    );
  }
  useEffect(() => {
    const m = (map.current = L.map(node.current, {
      zoomControl: false,
      zoomSnap: 0.1,
      preferCanvas: true,
    }).setView([42, -85], 7));
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
      maxZoom: 19,
    }).addTo(m);
    m.createPane("weather").style.cssText =
      "z-index:350;pointer-events:none;filter:blur(16px);opacity:.42";
    const obs = new ResizeObserver(() => m.invalidateSize());
    obs.observe(node.current);
    return () => {
      obs.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    fit();
    setHour(0);
    play(false);
  }, [data]);
  useEffect(() => {
    if (playing) {
      let id = setInterval(() => setHour((h) => (h + 1) % 49), 700);
      return () => clearInterval(id);
    }
  }, [playing]);
  useEffect(() => {
    const m = map.current,
      g = L.layerGroup().addTo(m);
    const renderer = L.canvas({ pane: "weather", padding: 0.4 }).addTo(m);
    heat.current = [];
    const sets = [];
    data.routes.forEach((r, i) => {
      const path = r.line.map(ll);
      const group = L.featureGroup();
      L.polyline(path, { weight: 9, color: "white" }).addTo(group);
      L.polyline(path, { weight: i === index ? 5 : 4, color: inks[i] })
        .bindTooltip("Route " + (i + 1) + " · " + duration(r.seconds))
        .on("click", () => select(i))
        .addTo(group);
      r.points.forEach((p, k) => {
        const pos = ll(p.xy);
        heat.current.push([
          L.circleMarker(pos, {
            renderer,
            radius: 45,
            stroke: false,
            fillOpacity: 0.9,
          }).addTo(g),
          p,
        ]);
        if (!k || k === r.points.length - 1) return;
        const [w, rain, snow] = p.weather;
        L.circleMarker(pos, {
          radius: i === index ? 6 : 4,
          color: "white",
          weight: 2,
          fillOpacity: 1,
          fillColor: colors[p.risk],
        })
          .bindPopup(
            "<b>Route " +
              (i + 1) +
              " · Mile " +
              p.mile +
              " · " +
              levels[p.risk] +
              "</b><br>" +
              time(data.start + p.seconds) +
              "<br>Wind " +
              w.toFixed(1) +
              " mph<br>Rain " +
              rain.toFixed(2) +
              " in/h · Snow " +
              snow.toFixed(2) +
              " in/h",
          )
          .addTo(group);
      });
      sets.push(group.addTo(g));
    });
    sets[index].bringToFront();
    const pts = data.routes[index].points;
    [pts[0], pts.at(-1)].forEach((p, i) =>
      L.marker(ll(p.xy), {
        icon: L.divIcon({
          className: "pin",
          html: i ? "B" : "A",
          iconSize: [30, 30],
        }),
      })
        .bindPopup(levels[p.risk] + " · " + time(data.start + p.seconds))
        .addTo(g),
    );
    return () => {
      g.remove();
      renderer.remove();
    };
  }, [data, index]);
  useEffect(() => {
    heat.current.forEach(([layer, p]) =>
      layer.setStyle({ fillColor: colors[p.hours[hour]] }),
    );
    map.current.getPane("weather").style.display = show ? "" : "none";
  }, [data, index, hour, show]);
  useEffect(() => {
    if (focus) map.current.flyTo(ll(focus.xy), 9, { duration: 0.45 });
  }, [focus]);
  return (
    <main>
      <div ref={node} id="map" />
      <div className="legend box">
        {levels.map((s, i) => (
          <span key={s}>
            <i style={{ background: colors[i] }} />
            {s}
          </span>
        ))}
      </div>
      <div className="controls box">
        {[
          [Plus, () => map.current.zoomIn(), "Zoom in"],
          [Minus, () => map.current.zoomOut(), "Zoom out"],
          [Scan, fit, "Fit routes"],
        ].map(([Icon, fn, title]) => (
          <button key={title} title={title} onClick={fn}>
            <Icon size={18} />
          </button>
        ))}
      </div>
      <section className="slider box">
        <div>
          <Layers size={18} /> Weather heatmap{" "}
          <small>{time(data.start + hour * 3600)}</small>
          <button
            aria-label="Toggle heatmap"
            aria-pressed={show}
            className={"switch " + (show ? "on" : "")}
            onClick={() => {
              toggle(!show);
              play(false);
            }}
          />
        </div>
        {show && (
          <article>
            <button
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => play(!playing)}
            >
              {playing ? <Pause size={16} /> : <Play size={16} fill="white" />}
            </button>
            <div>
              <input
                aria-label="Forecast hour"
                type="range"
                min="0"
                max="48"
                value={hour}
                onChange={(e) => {
                  play(false);
                  setHour(+e.target.value);
                }}
              />
              <footer>
                {["Departure", "+12h", "+24h", "+36h", "+48h"].map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </footer>
            </div>
          </article>
        )}
      </section>
    </main>
  );
}
function App() {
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
createRoot(document.querySelector("#root")).render(<App />);
