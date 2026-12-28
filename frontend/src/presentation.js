const levels = ["Low", "Moderate", "High", "Severe", "No Travel"],
  colors = ["#eee", "#bbb", "#888", "#444", "#080808"],
  inks = ["#111", "#555", "#777"],
  patterns = [null, "12 7", "2 7"];
const time = (t) =>
  new Date(t * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const duration = (s) =>
  Math.floor(Math.round(s / 60) / 60) + "h " + (Math.round(s / 60) % 60) + "m";

export { levels, colors, inks, patterns, time, duration };
