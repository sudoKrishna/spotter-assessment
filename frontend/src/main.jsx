import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "./styles/style.css";
import App from "./App";
createRoot(document.querySelector("#root")).render(<App />);
