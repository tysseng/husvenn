import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("../public/payout-sw.js", import.meta.url), "utf8");

function worker() {
  const listeners = {};
  const shown = [];
  const messages = [];
  let focused = 0;
  const client = {
    url: "https://example.test/",
    postMessage: (message) => messages.push(message),
    focus: () => { focused++; },
  };
  const self = {
    location: { origin: "https://example.test" },
    addEventListener: (type, handler) => { listeners[type] = handler; },
    registration: {
      scope: "https://example.test/",
      showNotification: async (...args) => { shown.push(args); },
    },
    clients: {
      matchAll: async () => [client],
      openWindow: async () => { throw new Error("Existing window should be focused"); },
    },
  };
  vm.runInNewContext(source, { self, URL, console });
  return { listeners, shown, messages, get focused() { return focused; } };
}

test("displays an FCM data push and tells open app windows to refresh", async () => {
  const app = worker();
  let pending;
  app.listeners.push({
    data: { json: () => ({ data: { title: "Husvenn", body: "Utbetalt!" } }) },
    waitUntil: (promise) => { pending = promise; },
  });
  await pending;
  assert.equal(app.shown[0][0], "Husvenn");
  assert.equal(app.shown[0][1].body, "Utbetalt!");
  assert.equal(app.messages[0].type, "payout");
});

test("forwards approval pushes to open app windows but not scheduled reminders", async () => {
  const app = worker();
  let pending;
  app.listeners.push({
    data: { json: () => ({ data: { type: "approval", title: "Ny oppgave", body: "Maja har sendt inn Dishes." } }) },
    waitUntil: (promise) => { pending = promise; },
  });
  await pending;
  assert.equal(app.messages[0].type, "approval");
  assert.equal(app.messages[0].body, "Maja har sendt inn Dishes.");

  app.listeners.push({
    data: { json: () => ({ data: { type: "reminder", title: "Husvenn", body: "Husk dagens oppgaver!" } }) },
    waitUntil: (promise) => { pending = promise; },
  });
  await pending;
  assert.equal(app.messages.length, 1);
});

test("displays a test push without triggering an approval or payout refresh", async () => {
  const app = worker();
  let pending;
  app.listeners.push({
    data: { json: () => ({ data: { type: "test", title: "Testvarsel fra Husvenn", body: "Pushvarsler fungerer på denne enheten." } }) },
    waitUntil: (promise) => { pending = promise; },
  });
  await pending;
  assert.equal(app.shown.length, 1);
  assert.equal(app.shown[0][0], "Testvarsel fra Husvenn");
  assert.equal(app.messages.length, 0);
});

test("notification click closes the notification and focuses the app", async () => {
  const app = worker();
  let pending;
  let closed = false;
  app.listeners.notificationclick({
    notification: { close: () => { closed = true; } },
    waitUntil: (promise) => { pending = promise; },
  });
  await pending;
  assert.equal(closed, true);
  assert.equal(app.focused, 1);
});
