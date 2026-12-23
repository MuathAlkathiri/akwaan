// The test passes, so Vitest's own JSON report would call this file a success.
describe("proof that the check goes red", () => {
  it("passes and leaves a rejection nobody catches", async () => {
    setTimeout(() => void Promise.reject(new Error("Rejected on purpose.")), 5);
    await new Promise((done) => setTimeout(done, 50));
  });
});
