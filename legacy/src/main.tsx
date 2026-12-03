import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const container = document.getElementById("root");
if (!container) throw new Error("Root element #root is missing from index.html");
const root = createRoot(container);

/**
 * `/#/generate` opens the problem generator. It exists only in the dev server:
 * `import.meta.env.DEV` is false in a build, so this branch, the screen and its
 * chunk are dropped from the production bundle.
 */
if (import.meta.env.DEV && window.location.hash.startsWith("#/generate")) {
  void import("./generate/GenerateScreen").then(({ GeneratePage }) => {
    root.render(
      <StrictMode>
        <GeneratePage />
      </StrictMode>,
    );
  });
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
