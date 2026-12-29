import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getInitialMonth, initializeHomeCalendar, renderCalendar } from '../assets/js/pages/homeCalendar.js';

const event = (id, start, end = start) => ({
  id,
  title: `Event ${id}`,
  track_name: 'Track',
  start_date: `${start}T00:00:00`,
  end_date: `${end}T23:59:59`
});

const events = [event('span', '2027-02-27', '2027-03-02'), event('later', '2027-04-10')];
const title = () => document.querySelector('h3').textContent;
const links = () => [...document.querySelectorAll('.calendar-event')].map((a) => a.textContent);

describe('home page calendar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 29, 12));
    document.body.innerHTML = '<div id="home-calendar"></div>';
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => events });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('should open on the month of the next event', async () => {
    await initializeHomeCalendar();
    expect(title()).toBe('February 2027');
    expect(links()).toEqual(['Event span', 'Event span']);
  });

  it('should open on the current month when an event is in progress or none remain', () => {
    expect(getInitialMonth(events, new Date(2027, 2, 1)).getMonth()).toBe(2);
    expect(getInitialMonth(events, new Date(2028, 5, 15))).toEqual(new Date(2028, 5, 1));
  });

  it('should move between months and keep focus on the button used', async () => {
    await initializeHomeCalendar();
    document.querySelector('[data-nav="next"]').click();
    expect(title()).toBe('March 2027');
    expect(links()).toEqual(['Event span', 'Event span']);
    expect(document.activeElement.dataset.nav).toBe('next');

    document.querySelector('[data-nav="previous"]').click();
    document.querySelector('[data-nav="previous"]').click();
    expect(title()).toBe('January 2027');
    expect(document.getElementById('home-calendar').textContent).toContain('No events this month.');
  });

  it('should jump to the current month from the Today button', async () => {
    await initializeHomeCalendar();
    document.querySelector('[data-nav="today"]').click();
    expect(title()).toBe('December 2026');
    expect(document.querySelector('[aria-current="date"] .calendar-day').textContent).toBe('29');
    expect(document.activeElement.dataset.nav).toBe('today');
  });

  it('should mark today and link events to their detail page', () => {
    const container = document.getElementById('home-calendar');
    renderCalendar(container, new Date(2027, 3, 1), events, { now: new Date(2027, 3, 10, 15) });

    const today = container.querySelector('[aria-current="date"]');
    expect(today.querySelector('.calendar-day').textContent).toBe('10');
    expect(today.querySelector('a').getAttribute('href')).toBe('event.html?id=later');
    expect(container.querySelectorAll('.list-group-item')).toHaveLength(1);
    container.querySelector('[data-nav="next"]').click();
  });

  it('should color XRP green and Texas Motorplex red', () => {
    const container = document.getElementById('home-calendar');
    const at = (id, track_name) => ({ ...event(id, '2027-04-10'), track_name });
    renderCalendar(container, new Date(2027, 3, 1), [
      at('xrp', 'Xtreme Raceway Park'),
      at('tmp', 'Texas Motorplex'),
      at('other', 'Little River Dragway')
    ]);

    const classes = (selector) => [...container.querySelectorAll(selector)].map((node) => node.className);
    expect(classes('.calendar-event')).toEqual([
      'calendar-event calendar-event-success',
      'calendar-event calendar-event-danger',
      'calendar-event'
    ]);
    expect(classes('.list-group-item')).toEqual([
      'list-group-item list-group-item-action list-group-item-success',
      'list-group-item list-group-item-action list-group-item-danger',
      'list-group-item list-group-item-action'
    ]);
  });

  it('should show a message when events cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
    await initializeHomeCalendar();
    expect(document.getElementById('home-calendar').textContent).toContain('could not be loaded');
  });

  it('should do nothing on pages without a calendar', async () => {
    document.body.innerHTML = '';
    await initializeHomeCalendar();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
