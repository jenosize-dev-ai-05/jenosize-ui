import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ThemeProvider } from "../src";

import { App } from "./App";
import "./styles.css";

createRoot(document.querySelector("#root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system" storageKey="jz-theme">
      <App />
    </ThemeProvider>
  </StrictMode>
);
