// The plugin's own settings (src/server/settings.ts): what a stored section
// reads as, and what a saved form changes.

import { expect, test } from "bun:test";
import { DraftError, normalizeActivityWatchUrl, normalizeLmStudioUrl, settingsOf, settingsPatch } from "../src/server/settings";
import { DEFAULT_SETTINGS } from "../src/shared";

test("an address is kept as its origin, without the API path people paste with it", () => {
  expect(normalizeLmStudioUrl("http://localhost:1234/v1")).toBe("http://localhost:1234");
  expect(normalizeLmStudioUrl("http://localhost:1234/v1/")).toBe("http://localhost:1234");
  expect(normalizeLmStudioUrl("http://localhost:1234/api/v0")).toBe("http://localhost:1234");
  expect(normalizeLmStudioUrl("192.168.1.20:1234")).toBe("http://192.168.1.20:1234");
  expect(normalizeLmStudioUrl("https://lm.example.com/studio/v1")).toBe("https://lm.example.com/studio");
  expect(normalizeActivityWatchUrl("http://localhost:5600/api/0/")).toBe("http://localhost:5600");
  expect(normalizeActivityWatchUrl(" localhost:5600 ")).toBe("http://localhost:5600");
  for (const bad of ["", "   ", "ftp://localhost:5600", "http://", "http://user:pw@localhost:5600", "not a url"]) {
    expect(normalizeActivityWatchUrl(bad)).toBeNull();
  }
});

test("a stored section reads as a full set, the default for whatever it lacks or garbles", () => {
  expect(settingsOf({})).toEqual(DEFAULT_SETTINGS);
  expect(DEFAULT_SETTINGS).toEqual({
    activityWatchUrl: "http://localhost:5600",
    lmStudioUrl: "http://localhost:1234",
    model: "",
    minSeconds: 60,
  });
  expect(settingsOf({ activityWatchUrl: "http://localhost:5666", lmStudioUrl: "http://box:1234/v1", model: " qwen ", minSeconds: 30.4 })).toEqual({
    activityWatchUrl: "http://localhost:5666",
    lmStudioUrl: "http://box:1234",
    model: "qwen",
    minSeconds: 30,
  });
  expect(settingsOf({ activityWatchUrl: 5600, lmStudioUrl: "ftp://x", model: null, minSeconds: -1 })).toEqual(DEFAULT_SETTINGS);
});

test("a saved form changes only what it carries, and a default is kept by not keeping it", () => {
  expect(settingsPatch({})).toEqual({});
  expect(settingsPatch({ lmStudioUrl: "box:1234/v1", model: " qwen3 ", minSeconds: 120 })).toEqual({
    lmStudioUrl: "http://box:1234",
    model: "qwen3",
    minSeconds: 120,
  });
  // Emptied, or set to the default, the key goes: the plugin follows the default from then on.
  expect(settingsPatch({ activityWatchUrl: "", lmStudioUrl: "http://localhost:1234/v1", model: "" })).toEqual({
    activityWatchUrl: null,
    lmStudioUrl: null,
    model: null,
  });
  expect(settingsPatch({ minSeconds: 0 })).toEqual({ minSeconds: 0 });
});

test("what cannot be kept is refused in words", () => {
  const refusal = (body: unknown) => {
    try {
      settingsPatch(body);
      return null;
    } catch (e) {
      expect(e).toBeInstanceOf(DraftError);
      return (e as Error).message;
    }
  };
  expect(refusal(null)).toBe("The request needs a JSON object.");
  expect(refusal(["x"])).toBe("The request needs a JSON object.");
  expect(refusal({ activityWatchUrl: "ftp://localhost" })).toBe("Enter ActivityWatch's address as a url, like http://localhost:5600.");
  expect(refusal({ lmStudioUrl: 1234 })).toBe("LM Studio's address must be text.");
  expect(refusal({ lmStudioUrl: "http://" })).toBe("Enter LM Studio's address as a url, like http://localhost:1234.");
  expect(refusal({ model: 7 })).toBe("The model is its id in LM Studio.");
  expect(refusal({ minSeconds: 3601 })).toBe("The shortest activity listed is a number of seconds from 0 to 3600.");
  expect(refusal({ minSeconds: "60" })).toBe("The shortest activity listed is a number of seconds from 0 to 3600.");
});
