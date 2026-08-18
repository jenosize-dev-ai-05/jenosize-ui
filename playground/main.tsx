import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ThemeProvider } from "../src";

import { App } from "./App";
import { repairEncodedFragment } from "./router";
import "./styles.css";

// Before the first render: a client that percent-encoded `#story` into the path gets it put back,
// so a mangled permalink still lands on the story. See `router.tsx`.
repairEncodedFragment();

createRoot(document.querySelector("#root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system" storageKey="jz-theme">
      <App />
    </ThemeProvider>
  </StrictMode>
);
