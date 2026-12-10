import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { KelpPage } from "./components/KelpPage";
import "./index.css";
import "./kelp.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <KelpPage />
  </StrictMode>,
);
