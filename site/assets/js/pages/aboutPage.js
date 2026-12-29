import { loadEvents } from '../data/eventsRepository.js';
import { getAvailableTracks } from '../domain/tracks.js';
import { getUpcomingEvents } from '../filters.js';

function formatLocalDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Fill [data-stat] elements from the live dataset. The numbers in the HTML
// are only a fallback for when the data can't be loaded.
export async function initializeDatasetStats() {
  const elements = document.querySelectorAll('[data-stat]');
  if (elements.length === 0) return;

  try {
    const events = await loadEvents();
    const stats = {
      total: events.length,
      upcoming: getUpcomingEvents(events).length,
      tracks: getAvailableTracks(events).length,
      date: formatLocalDate(new Date())
    };

    elements.forEach((element) => {
      const value = stats[element.dataset.stat];
      if (value !== undefined) element.textContent = value;
    });
  } catch (e) {
    console.error(e);
  }
}
