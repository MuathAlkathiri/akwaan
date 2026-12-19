import { afterEach, describe, expect, it, vi } from "vitest";
import { authStorage } from "./auth-storage";

const blocked = () => {
  throw new DOMException("denied", "SecurityError");
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a browser that blocks storage", () => {
  it("reads as signed out when the storage itself is refused", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(blocked);
    expect(authStorage.getToken()).toBeNull();
    expect(authStorage.getUser()).toBeNull();
    expect(() => authStorage.clear()).not.toThrow();
  });

  it("reads as signed out when every read is refused", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    expect(authStorage.getToken()).toBeNull();
    expect(authStorage.getUser()).toBeNull();
  });
});
