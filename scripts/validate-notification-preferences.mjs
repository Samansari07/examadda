import assert from "node:assert/strict";
import { filterFeedByPreferences, preferenceForFeedItem } from "../lib/notification-preferences.ts";

const items = [
  { stage: "Application Open", title: "SSC CGL application deadline" },
  { stage: "Admit Card", title: "UPSC admit card" },
  { stage: "Answer Key", title: "CTET answer key" },
  { stage: "Result", title: "IBPS result" },
  { stage: "New Vacancy", title: "Railway recruitment vacancy" },
  { stage: "Important Notice", title: "Exam postponement notice" },
];
assert.deepEqual(items.map(preferenceForFeedItem), [
  "application-deadlines", "admit-card", "answer-key", "result", "new-jobs", "important-notice"
]);
assert.equal(filterFeedByPreferences(items, ["result", "admit-card"]).length, 2);
assert.equal(filterFeedByPreferences(items, []).length, 0);
assert.equal(filterFeedByPreferences(items, undefined).length, items.length, "legacy subscriptions retain all updates");
console.log("validate-notification-preferences: OK");
