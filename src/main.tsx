import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./index.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("#root mancante in index.html");

ReactDOM.createRoot(rootEl).render(<App />);
