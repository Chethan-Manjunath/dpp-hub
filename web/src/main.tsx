import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { Passport } from "./Passport";

const id = new URLSearchParams(location.search).get("p");

createRoot(document.getElementById("root")!).render(
  <StrictMode>{id ? <Passport id={id} /> : <App />}</StrictMode>,
);