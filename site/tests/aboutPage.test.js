import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initializeDatasetStats } from '../assets/js/pages/aboutPage.js';

const text = (stat) => document.querySelector(`[data-stat="${stat}"]`).textContent;

describe('about page dataset statistics', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 5, 12));
    document.body.innerHTML = `
      <span data-stat="total">1</span><span data-stat="upcoming">1</span>
      <span data-stat="tracks">1</span><span data-stat="date">2020-01-01</span>
      <span data-stat="unknown">keep</span>
    `;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('should fill statistics from the event data', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { track_id: 'a', track_name: 'A', start_date: '2026-12-01T00:00:00', end_date: '2026-12-01T23:59:59' },
        { track_id: 'a', track_name: 'A', start_date: '2027-01-04T00:00:00', end_date: '2027-01-06T23:59:59' },
        { track_id: 'b', track_name: 'B', start_date: '2027-03-01T00:00:00', end_date: '2027-03-01T23:59:59' }
      ]
    });

    await initializeDatasetStats();

    expect([text('total'), text('upcoming'), text('tracks'), text('date')]).toEqual(['3', '2', '2', '2027-01-05']);
    expect(text('unknown')).toBe('keep');
  });

  it('should keep the fallback text when the data cannot be loaded', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    await initializeDatasetStats();

    expect([text('total'), text('date')]).toEqual(['1', '2020-01-01']);
    expect(consoleError).toHaveBeenCalledWith(expect.any(Error));
  });

  it.each(['about.html', 'about-technical.html'])('should have live statistics wired up in %s', (page) => {
    const html = readFileSync(page, 'utf8');
    for (const stat of ['total', 'upcoming', 'tracks', 'date']) {
      expect(html).toContain(`data-stat="${stat}"`);
    }
    expect(html).toContain('src="assets/js/app.js"');
  });
});
