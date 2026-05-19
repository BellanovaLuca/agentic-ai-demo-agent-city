import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./index.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("#root mancante in index.html");

// NOTA: niente StrictMode in dev: Phaser non gradisce il double-mount.
ReactDOM.createRoot(rootEl).render(<App />);
