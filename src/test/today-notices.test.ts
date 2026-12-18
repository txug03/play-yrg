import { describe, expect, it } from "vitest";
import { chestWidgetState, notificationsOn, showInstallNotice, showNotifNotice } from "@/lib/notify-rules";

describe("notifications notice", () => {
  it("counts as on only with master switch, active device and saved subscription", () => {
    expect(notificationsOn({ master: true, deviceActive: true, saved: true })).toBe(true);
    expect(notificationsOn({ master: false, deviceActive: true, saved: true })).toBe(false);
    expect(notificationsOn({ master: true, deviceActive: false, saved: true })).toBe(false);
    // Permission granted but no subscription saved for this device: still off.
    expect(notificationsOn({ master: true, deviceActive: true, saved: false })).toBe(false);
  });
  it("stays hidden while checking, when on, snoozed or unsupported", () => {
    const base = { checking: false, snoozed: false, on: false, supported: true };
    expect(showNotifNotice(base)).toBe(true);
    expect(showNotifNotice({ ...base, checking: true })).toBe(false);
    expect(showNotifNotice({ ...base, on: true })).toBe(false);
    expect(showNotifNotice({ ...base, snoozed: true })).toBe(false);
    expect(showNotifNotice({ ...base, supported: false })).toBe(false);
  });
});

describe("install notice", () => {
  it("shows only after a first completion, when not installed and not snoozed", () => {
    expect(showInstallNotice({ completions: 1, install: "available", snoozed: false })).toBe(true);
    expect(showInstallNotice({ completions: 0, install: "available", snoozed: false })).toBe(false);
    expect(showInstallNotice({ completions: 5, install: "installed", snoozed: false })).toBe(false);
    expect(showInstallNotice({ completions: 5, install: "available", snoozed: true })).toBe(false);
  });
  it("never shows while state is still being checked", () => {
    expect(showInstallNotice({ completions: undefined, install: "available", snoozed: false })).toBe(false);
    expect(showInstallNotice({ completions: 5, install: "checking", snoozed: false })).toBe(false);
    expect(showInstallNotice({ completions: 5, install: "available", snoozed: null })).toBe(false);
  });
});

describe("phone chest widget", () => {
  it("is hidden with no missions done, while loading and once opened", () => {
    expect(chestWidgetState({ loaded: true, opened: false, met: false, done: 0 })).toBe("hidden");
    expect(chestWidgetState({ loaded: false, opened: false, met: true, done: 3 })).toBe("hidden");
    expect(chestWidgetState({ loaded: true, opened: true, met: true, done: 3 })).toBe("hidden");
  });
  it("shows progress from the first mission and ready when the day is met", () => {
    expect(chestWidgetState({ loaded: true, opened: false, met: false, done: 1 })).toBe("progress");
    expect(chestWidgetState({ loaded: true, opened: false, met: true, done: 3 })).toBe("ready");
  });
});
