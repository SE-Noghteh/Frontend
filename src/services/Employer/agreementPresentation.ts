// Presentation-only display data (e.g. applicant match and progress).
// Real agreement and payment status always come from the backend.
export function presentationEnabled(): boolean {
  return typeof window !== "undefined" && import.meta.env.DEV && import.meta.env.VITE_PRESENTATION_MODE === "true"
    && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
}
