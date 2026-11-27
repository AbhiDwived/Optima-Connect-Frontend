"use client";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100vh",
            backgroundColor: "#f3f4f6",
            textAlign: "center",
            padding: "1.5rem",
            fontFamily:
              "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          }}
        >
          <h1 style={{ fontSize: "2rem", fontWeight: 700, color: "#1f2937" }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: "1.125rem", color: "#4b5563", marginTop: "0.5rem" }}>
            {"We're working on it. Please try again in a moment"}
            {error.digest ? ` (reference: ${error.digest})` : ""}.
          </p>
          <button
            onClick={() => reset()}
            style={{
              marginTop: "1.5rem",
              backgroundColor: "#ea580c",
              color: "#fff",
              padding: "0.5rem 1.5rem",
              borderRadius: "0.5rem",
              border: "none",
              cursor: "pointer",
            }}
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
