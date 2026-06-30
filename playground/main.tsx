import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ThemeProvider, ToastProvider } from "../src";

import { App } from "./App";
import "./styles.css";

createRoot(document.querySelector("#root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system" storageKey="jz-theme">
      <ToastProvider>
        <App />
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>
);
