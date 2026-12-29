import { loadEvents } from '../data/eventsRepository.js';
import { formatDateRange } from '../domain/dates.js';
import { normalizeTrackName } from '../domain/tracks.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Bootstrap color names; tracks not listed keep the default color.
const TRACK_COLORS = new Map(
  [['Xtreme Raceway Park', 'success'], ['Texas Motorplex', 'danger']]
    .map(([name, color]) => [normalizeTrackName(name), color])
);

const trackColor = (event) => TRACK_COLORS.get(normalizeTrackName(event.track_name));

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

// Events that touch any day from `first` through `last`, earliest first.
export function getEventsBetween(events, first, last) {
  return events
    .filter((event) => {
      const start = startOfDay(event.start_date);
      const end = startOfDay(event.end_date || event.start_date);
      return start <= last && end >= first;
    })
    .sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
}

// The month of the next event that hasn't ended, so the page never opens on a
// finished month. Falls back to the current month.
export function getInitialMonth(events, now = new Date()) {
  const today = startOfDay(now);
  const next = events
    .filter((event) => startOfDay(event.end_date || event.start_date) >= today)
    .map((event) => startOfDay(event.start_date))
    .sort((a, b) => a - b)[0];
  const date = next && next > today ? next : today;
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function eventLink(event, className, text) {
  const link = element('a', className, text);
  link.href = `event.html?id=${encodeURIComponent(event.id)}`;
  return link;
}

function renderGrid(month, events, today) {
  const table = element('table', 'table table-bordered calendar-grid d-none d-md-table');
  const headRow = table.createTHead().insertRow();
  WEEKDAYS.forEach((day) => headRow.appendChild(element('th', 'text-center', day)));

  const body = table.createTBody();
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = month.getDay();
  const days = new Date(year, index + 1, 0).getDate();
  const cells = Math.ceil((offset + days) / 7) * 7;
  let row;

  for (let i = 0; i < cells; i += 1) {
    if (i % 7 === 0) row = body.insertRow();
    const cell = row.insertCell();
    const day = i - offset + 1;
    if (day < 1 || day > days) {
      cell.className = 'bg-body-tertiary';
      continue;
    }

    const date = new Date(year, index, day);
    const isToday = date.getTime() === today.getTime();
    if (isToday) cell.setAttribute('aria-current', 'date');
    cell.appendChild(element('div', isToday ? 'calendar-day fw-bold text-primary' : 'calendar-day', day));

    getEventsBetween(events, date, date).forEach((event) => {
      const link = eventLink(event, 'calendar-event', event.title);
      link.title = `${event.title} — ${event.track_name}`;
      const color = trackColor(event);
      if (color) link.classList.add(`calendar-event-${color}`);
      cell.appendChild(link);
    });
  }

  return table;
}

function renderAgenda(events) {
  const list = element('div', 'list-group d-md-none');
  events.forEach((event) => {
    const item = eventLink(event, 'list-group-item list-group-item-action');
    const color = trackColor(event);
    if (color) item.classList.add(`list-group-item-${color}`);
    item.appendChild(element('div', 'small text-body-secondary', formatDateRange(event.start_date, event.end_date)));
    item.appendChild(element('div', 'fw-semibold', event.title));
    item.appendChild(element('div', 'small', event.track_name));
    list.appendChild(item);
  });
  return list;
}

export function renderCalendar(container, month, events, { now = new Date(), onNavigate } = {}) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const monthEvents = getEventsBetween(events, first, last);

  const header = element('div', 'd-flex justify-content-between align-items-center mb-3');
  const button = (label, name, step, className = 'btn btn-outline-primary btn-sm') => {
    const node = element('button', className, label);
    node.type = 'button';
    node.dataset.nav = name;
    node.addEventListener('click', () => onNavigate?.(step, name));
    return node;
  };
  const title = element('h3', 'h4 mb-0', first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
  title.setAttribute('aria-live', 'polite');
  const monthsToToday = (now.getFullYear() - first.getFullYear()) * 12 + now.getMonth() - first.getMonth();
  const center = element('div', 'text-center');
  center.append(title, button('Today', 'today', monthsToToday, 'btn btn-link btn-sm p-0'));
  header.append(button('‹ Previous', 'previous', -1), center, button('Next ›', 'next', 1));

  container.replaceChildren(header, renderGrid(first, monthEvents, startOfDay(now)));
  if (monthEvents.length === 0) {
    container.appendChild(element('p', 'text-body-secondary', 'No events this month.'));
  } else {
    container.appendChild(renderAgenda(monthEvents));
  }
}

export async function initializeHomeCalendar() {
  const container = document.getElementById('home-calendar');
  if (!container) return;

  try {
    const events = await loadEvents();
    let month = getInitialMonth(events);

    const show = (focus) => {
      renderCalendar(container, month, events, {
        onNavigate: (step, name) => {
          month = new Date(month.getFullYear(), month.getMonth() + step, 1);
          show(name);
        }
      });
      // Re-rendering replaces the buttons, so keep keyboard focus on the one used
      if (focus) container.querySelector(`[data-nav="${focus}"]`).focus();
    };

    show();
  } catch (e) {
    console.error(e);
    container.replaceChildren(element('p', 'text-body-secondary', 'The calendar could not be loaded.'));
  }
}
