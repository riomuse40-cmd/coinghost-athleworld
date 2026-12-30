import { spaceQueryClient } from "@hatch/space-sdk/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./theme.css";

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// cg-whitescreen-1224: a render throw anywhere in the
// tree used to unmount the whole root and leave an
// all-white page (user 2026-12-24 12:57「すべて白」).
// The boundary keeps a dark, readable panel with a
// reload entry instead; the save itself is untouched.
class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error("render failed", error);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        style={{
          minHeight: "100dvh", display: "flex",
          alignItems: "center", justifyContent: "center",
          background: "#0d1230", color: "#f4ecd8",
          padding: 24, textAlign: "center",
          fontFamily: "sans-serif",
        }}
      >
        <div>
          <p style={{ fontSize: "1.25rem", fontWeight: 900, lineHeight: 1.6 }}>
            画面の表示でつまずいたよ。
            <br />
            セーブは消えていないから、開き直してね。
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              marginTop: 18, padding: "12px 28px", fontSize: "1.125rem",
              fontWeight: 900, color: "#fff8e1",
              background: "#6e5510", border: "1px solid #e3c565",
              borderRadius: 999, cursor: "pointer",
            }}
          >
            開き直す
          </button>
        </div>
      </div>
    );
  }
}

// If you edit this file: keep `<QueryClientProvider client={spaceQueryClient}>`
// wrapping the app (every space shares the SDK's QueryClient), and keep
// BOTH the `hatch-space-root` class AND the `data-hatch-space-root`
// attribute on the outer div. The SDK styles select on
// `.hatch-space-root[data-hatch-space-root]` to apply mobile safe-area
// insets (notches, gesture bars, etc.), correct viewport sizing, and the
// hosting header/chrome offsets — dropping either breaks layout silently.
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </div>
    </QueryClientProvider>
  </StrictMode>,
);
