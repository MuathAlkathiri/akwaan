import { DrawingCanvas, validDrawing } from './eraser-canvas';
import {
  readyDrawingFor,
  readyDrawings,
  readyTimeline,
} from './eraser-ready-drawings';

describe('the character’s own drawings', () => {
  it('finds one by its word, however it is spelled', () => {
    expect(readyDrawingFor('طيّاره')).toBe('plane');
    expect(readyDrawingFor('كاميرا')).toBe('camera');
    expect(readyDrawingFor('هلال')).toBe('moon');
    expect(readyDrawingFor('فانوس')).toBeNull();
  });

  it('draws every one with operations any drawer could have sent', () => {
    for (const { id } of readyDrawings) {
      const canvas = new DrawingCanvas();
      let last = 0;
      for (const { at, op } of readyTimeline(id)) {
        expect(validDrawing(op)).toBe(true);
        expect(at).toBeGreaterThanOrEqual(last);
        last = at;
        canvas.apply(op);
      }
      // Finished while a guess still pays three points.
      expect([id, last > 15_000 && last < 30_000]).toEqual([id, true]);
      expect(canvas.grid.filter((cell) => cell >= 0).length).toBeGreaterThan(
        1_000,
      );
    }
  });

  it('gives each word one drawing', () => {
    const words = readyDrawings.flatMap((drawing) => drawing.words);
    expect(new Set(words).size).toBe(words.length);
  });
});
