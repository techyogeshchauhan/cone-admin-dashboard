import { BrandingProvider } from "./components/Branding";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import { ConfirmProvider } from "./ui/ConfirmDialog";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/features.css";
import "./styles/signin.css";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrandingProvider>
      <ConfirmProvider>
        <App />
      </ConfirmProvider>
    </BrandingProvider>
  </React.StrictMode>,
);
