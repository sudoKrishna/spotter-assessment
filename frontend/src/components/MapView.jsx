import { useState, useEffect, useRef } from "react";
import L from "leaflet";
import { Layers, Scan, Plus, Minus, Play, Pause } from "lucide-react";
import {
  levels,
  colors,
  inks,
  patterns,
  time,
  duration,
} from "../presentation";
const ll = ([x, y]) => [y, x];
export default function MapView({ data, index, select, focus }) {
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
      "z-index:350;pointer-events:none;filter:blur(14px);opacity:.58";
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
      L.polyline(path, {
        weight: i === index ? 8 : 6,
        color: "white",
        interactive: false,
      }).addTo(group);
      L.polyline(path, {
        weight: i === index ? 4 : 3,
        color: i === index ? "#111" : inks[i],
        dashArray: patterns[i],
      })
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
        const size = i === index ? 14 : 10;
        L.marker(pos, {
          title: `Route ${i + 1} · Mile ${p.mile} · ${levels[p.risk]}`,
          zIndexOffset: i === index ? 500 : 0,
          icon: L.divIcon({
            className: "checkpoint",
            iconSize: [size, size],
            html: `<i class="symbol risk-${p.risk}"></i>`,
          }),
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
        zIndexOffset: 1000,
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
            <i className={`symbol risk-${i}`} />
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
