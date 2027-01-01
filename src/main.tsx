import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/global.css";
import { ready } from "./auth";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, gcTime: 0, networkMode: "always" },
    mutations: { retry: false, networkMode: "always", gcTime: 0 },
  },
});

void ready.then((ok) =>
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={client}>
        {!ok && (
          <p role="alert">
            Sign-in was cancelled or expired. Please sign in again.
          </p>
        )}
        <App />
      </QueryClientProvider>
    </StrictMode>,
  ),
);
