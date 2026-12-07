export function scrollAuthForm() {
  const panel = document.querySelector<HTMLElement>("[data-auth-scroll]");
  if (panel) panel.scrollTo({ top: 0, behavior: "smooth" });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
