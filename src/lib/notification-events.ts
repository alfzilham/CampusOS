export const notificationsChangedEvent = "campusos:notifications-changed";

export function dispatchNotificationsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(notificationsChangedEvent));
}
