import assert from "node:assert/strict";
import test from "node:test";
import { parseChildLoginQr } from "../src/childLoginQr.ts";

const token = "a".repeat(43);
const origin = "https://husvenn.example";
const loginUrl = `${origin}/#childLogin=${token}&familyUid=family_1&childId=child-1`;

test("parses a QR login link for the same Husvenn origin", () => {
  assert.deepEqual(parseChildLoginQr(loginUrl, origin), {
    familyUid: "family_1",
    childId: "child-1",
    token,
  });
});

test("rejects QR links from another origin and invalid login tokens", () => {
  assert.throws(() => parseChildLoginQr(loginUrl.replace(origin, "https://attacker.example"), origin), /tilhører ikke Husvenn/);
  assert.throws(() => parseChildLoginQr(`${origin}/#childLogin=short&familyUid=family_1&childId=child-1`, origin), /ugyldig eller utløpt/);
});
