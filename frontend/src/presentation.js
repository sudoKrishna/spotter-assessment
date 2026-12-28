const levels = ["Low", "Moderate", "High", "Severe", "No Travel"],
  colors = ["#119970", "#e8a11b", "#ed692d", "#db3345", "#782e95"],
  inks = ["#315ff4", "#8871cc", "#59778f"];
const time = (t) =>
  new Date(t * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const duration = (s) =>
  Math.floor(Math.round(s / 60) / 60) + "h " + (Math.round(s / 60) % 60) + "m";

export { levels, colors, inks, time, duration };
