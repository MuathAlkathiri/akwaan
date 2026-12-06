import { describe, expect, it } from "vitest";
import { encodeWav } from "@/features/content-engine-review/audio-clip-to-wav";

describe("encodeWav (D-130)", () => {
  it("writes a 16-bit PCM mono WAV the server accepts", async () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1, -1, 2]);
    const blob = encodeWav([samples], 48000);
    expect(blob.type).toBe("audio/wav");
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    const view = new DataView(bytes);
    const ascii = (at: number) =>
      String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)));
    expect(ascii(0)).toBe("RIFF");
    expect(ascii(8)).toBe("WAVE");
    expect(ascii(12)).toBe("fmt ");
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(48000);
    expect(view.getUint16(34, true)).toBe(16);
    expect(ascii(36)).toBe("data");
    expect(view.getUint32(40, true)).toBe(samples.length * 2);
    expect(blob.size).toBe(44 + samples.length * 2);
    // Clipped, not wrapped.
    expect(view.getInt16(44 + 5 * 2, true)).toBe(0x7fff);
    expect(view.getInt16(44 + 4 * 2, true)).toBe(-0x8000);
  });
});
