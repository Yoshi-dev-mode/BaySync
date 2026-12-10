import { operators, operatorTerms } from './operators.js';

export const routes = {
  actex: { name: 'PITX via ACTEX', operator: 'delarosa' },
  interior: { name: 'PITX via Interior', operator: 'delarosa' },
  cubao: { name: 'Cubao', operator: 'alps' },
};

export const statuses = {
  empty: 'Empty', verifying: 'Verifying', tagged: 'Route confirmed',
  unknown: 'Route unknown', departing: 'Departing',
};

const at = (hour, minute) => hour * 60 + minute;
const firstArrival = at(17, 0);
const scenes = [
  { time: at(17, 14), label: 'Two pilot bays online', detail: 'Bay 1 has a verified PITX via ACTEX bus. Bay 2 is empty.' },
  { time: at(17, 15), bay: 2, patch: { state: 'verifying', since: at(17, 15) }, label: 'Vehicle detected', detail: 'The rangefinder sees a vehicle at Bay 2. The node is checking its placard.' },
  { time: at(17, 16), bay: 2, patch: { state: 'unknown' }, label: 'Occupied · Route unknown', detail: 'Bay 2 is occupied. The node could not verify a route from its placard.' },
  { time: at(17, 19), bay: 1, patch: { route: 'interior' }, event: 'Route changed', label: 'Placard swapped', detail: 'Bay 1 now serves PITX via Interior. The same bus is parked, so its dwell clock continues.' },
  { time: at(17, 22), bay: 1, patch: { online: false }, label: 'Bay 1 connection interrupted', detail: 'The app keeps the last verified reading visible and pauses the displayed dwell clock.' },
  { time: at(17, 24), bay: 1, bufferDeparture: true, label: 'Departure queued at the bay', detail: 'The offline node confirms the departure and buffers its timestamp. The app is still showing the last verified reading.' },
  { time: at(17, 27), bay: 1, reconnect: true, label: 'Bay 1 reconnected', detail: 'The queued departure appears with its original 5:24 PM timestamp. Bay 1 is now empty.' },
  { time: at(17, 29), bay: 2, patch: { state: 'departing' }, label: 'Bay 2 clearance in progress', detail: 'Bay 2 waits for a stable clear reading before it records a departure.' },
  { time: at(17, 30), bay: 2, depart: true, label: 'Bay 2 clear', detail: 'The unverified bus has left. With no verified route, the app records the bay event without a route alert.' },
  { time: at(17, 31), bay: 2, patch: { state: 'verifying', since: at(17, 31) }, label: 'Another vehicle detected', detail: 'Bay 2 detects a vehicle and starts verifying its placard.' },
  { time: at(17, 32), bay: 2, patch: { state: 'tagged', route: 'cubao' }, event: 'Arrived', label: 'Cubao route confirmed', detail: 'The placard is verified at Bay 2. Riders following Cubao get a demo arrival alert.' },
];

const emptyBay = number => ({ number, state: 'empty', route: null, since: null, online: true, lastSeen: null });

export function createPilot() {
  return {
    index: 0,
    bays: [{ ...emptyBay(1), state: 'tagged', route: 'actex', since: firstArrival }, emptyBay(2)],
    events: [{ id: 'start', type: 'Arrived', bay: 1, route: 'actex', time: firstArrival }],
    queued: null,
  };
}

export function getScene(pilot) {
  const { time, label, detail } = scenes[pilot.index];
  const nextTime = scenes[pilot.index + 1]?.time ?? null;
  return { time, label, detail, nextTime, canAdvance: nextTime !== null };
}

export function advancePilot(pilot) {
  const next = scenes[pilot.index + 1];
  if (!next) return pilot;
  const previous = pilot.bays.find(bay => bay.number === next.bay);
  const result = { ...pilot, index: pilot.index + 1 };
  let bay = { ...previous, ...next.patch };
  let event = null;

  if (next.patch?.online === false) bay.lastSeen = next.time;
  if (next.event) event = { type: next.event, route: bay.route, time: next.time };

  if (next.bufferDeparture) {
    result.queued = { type: 'Departed', route: previous.route, time: next.time };
  }

  if (next.reconnect || next.depart) {
    bay = emptyBay(previous.number);
    event = next.reconnect
      ? { ...pilot.queued, synced: true }
      : { type: 'Departed', route: previous.route, time: next.time };
    result.queued = null;
  }

  result.bays = pilot.bays.map(item => item.number === next.bay ? bay : item);
  if (event) result.events = [{ ...event, bay: next.bay, id: result.index }, ...pilot.events];
  return result;
}

export function dwellMinutes(bay, now) {
  return bay.since === null ? null : Math.max(0, (bay.online ? now : bay.lastSeen) - bay.since);
}

const sampleHistory = {
  actex: { 17: [18, 20, 22, 19, 21] },
  interior: { 17: [21, 24, 22, 23] },
  cubao: { 17: [16, 18] },
};

export function dwellReference(bay) {
  if (!bay.route) return null;
  const hour = Math.floor(bay.since / 60);
  const samples = sampleHistory[bay.route]?.[hour] ?? [];
  return {
    hour,
    count: samples.length,
    average: samples.length >= 3 ? Math.round(samples.reduce((sum, duration) => sum + duration, 0) / samples.length) : null,
  };
}

export function matchesBay(bay, input) {
  const route = routes[bay.route];
  const operator = route && operators[route.operator];
  const keywords = [`bay ${bay.number}`, `bay 0${bay.number}`, route?.name, operator && operatorTerms(operator)].filter(Boolean).join(' ').toLowerCase();
  return input.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).every(term => keywords.includes(term));
}

export function formatTime(minutes) {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
