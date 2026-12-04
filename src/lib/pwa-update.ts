export const PWA_UPDATE_EVENT = "campusos:pwa-update";

export function activateWaitingServiceWorker(
  registration: Pick<ServiceWorkerRegistration, "waiting"> | null,
  serviceWorkerContainer: Pick<ServiceWorkerContainer, "addEventListener">,
  reload: () => void,
): boolean {
  const waiting = registration?.waiting;
  if (!waiting) return false;

  serviceWorkerContainer.addEventListener("controllerchange", reload, { once: true });
  waiting.postMessage("skip-waiting");
  return true;
}
