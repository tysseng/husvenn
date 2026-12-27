import assert from "node:assert/strict";
import test from "node:test";
import { newPendingPayableTaskTitles, parentApprovalPushPayload } from "../lib/pushNotifications.js";

test("selects only newly submitted, pending, payable tasks for the submitting child", () => {
  const current = {
    completions: [{ id: "existing", childId: "child", status: "pending", paid: false }],
    chores: [],
  };
  const updated = {
    chores: [
      { id: "paid", title: "Dishes", price: 20 },
      { id: "free", title: "Free task", price: 0 },
    ],
    completions: [
      ...current.completions,
      { id: "paid-task", childId: "child", choreId: "paid", status: "pending", paid: false },
      { id: "free-task", childId: "child", choreId: "free", status: "pending", paid: false },
      { id: "approved-task", childId: "child", choreId: "paid", status: "approved", paid: false },
      { id: "other-child-task", childId: "sibling", choreId: "paid", status: "pending", paid: false },
    ],
  };

  assert.deepEqual(newPendingPayableTaskTitles(current, updated, "child"), ["Dishes"]);
});

test("formats a parent approval push for one or multiple submitted tasks", () => {
  assert.deepEqual(parentApprovalPushPayload("Maja", ["Dishes"]), {
    title: "Ny oppgave til godkjenning",
    body: "Maja har sendt inn «Dishes» til godkjenning.",
  });
  assert.deepEqual(parentApprovalPushPayload("Maja", ["Dishes", "Laundry"]), {
    title: "Ny oppgave til godkjenning",
    body: "Maja har sendt inn 2 oppgaver til godkjenning.",
  });
});
