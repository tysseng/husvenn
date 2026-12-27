self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload;
  try {
    payload = event.data.json();
  } catch (error) {
    console.error("Could not read push notification.", error);
    return;
  }
  if (!payload.data?.title || !payload.data?.body) return;
  event.waitUntil(Promise.all([
    self.registration.showNotification(payload.data.title, {
      body: payload.data.body,
      icon: new URL("icon-192.png", self.registration.scope).href,
    }),
    (!payload.data.type || payload.data.type === "payout" || payload.data.type === "approval")
      ? self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
        const type = payload.data.type || "payout";
        for (const client of clients) {
          client.postMessage({ type, title: payload.data.title, body: payload.data.body });
        }
      })
      : Promise.resolve(),
  ]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    const client = clients.find((entry) => new URL(entry.url).origin === self.location.origin);
    return client ? client.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
