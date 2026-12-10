import assert from 'node:assert/strict';
import test from 'node:test';
import { advancePilot, createPilot, dwellMinutes, dwellReference, getScene, matchesBay } from '../lib/pilot.js';
import { findOperators, operators } from '../lib/operators.js';

function atStep(index) {
  let pilot = createPilot();
  for (let count = 0; count < index; count++) pilot = advancePilot(pilot);
  return pilot;
}

test('search finds the active placard route and the physical bay', () => {
  const pilot = createPilot();
  assert.equal(pilot.bays.filter(bay => matchesBay(bay, 'PITX–ACTEX')).length, 1);
  assert.equal(pilot.bays.filter(bay => matchesBay(bay, 'bay 02'))[0].number, 2);
  assert.equal(pilot.bays.filter(bay => matchesBay(bay, 'Interior')).length, 0);
  assert.equal(pilot.bays.filter(bay => matchesBay(bay, 'N. Dela Rosa'))[0].number, 1);
});

test('operator directory keeps city and terminal listings distinct and accepts abbreviations', () => {
  assert.equal(findOperators('').length, 11);
  assert.equal(findOperators('BSC')[0][1].name, operators.bsc.name);
  assert.equal(findOperators('DLTB Co.')[0][1].name, operators.dltb.name);
  assert.equal(findOperators('Goldstar')[0][1].name, operators.goldstar.name);
  assert.deepEqual(findOperators('nonexistent'), []);
});

test('verifying and occupied without a route are distinct from empty', () => {
  assert.equal(atStep(1).bays[1].state, 'verifying');
  const bay = atStep(2).bays[1];
  assert.equal(bay.state, 'unknown');
  assert.equal(bay.route, null);
  assert.equal(dwellMinutes(bay, getScene(atStep(2)).time), 1);
});

test('placard swap preserves the vehicle visit and changes the history reference', () => {
  const pilot = atStep(3);
  const bay = pilot.bays[0];
  assert.equal(bay.route, 'interior');
  assert.equal(bay.since, createPilot().bays[0].since);
  assert.equal(dwellMinutes(bay, getScene(pilot).time), 19);
  assert.equal(dwellReference(bay).average, 23);
  assert.equal(pilot.events[0].type, 'Route changed');
});

test('outage freezes the reading and replay uses the original departure timestamp once', () => {
  const offline = atStep(4);
  const buffered = advancePilot(offline);
  const synced = advancePilot(buffered);
  assert.equal(buffered.bays[0].online, false);
  assert.equal(dwellMinutes(buffered.bays[0], getScene(buffered).time), 22);
  assert.equal(buffered.events.length, offline.events.length);
  assert.equal(synced.bays[0].state, 'empty');
  assert.equal(synced.bays[0].online, true);
  assert.equal(synced.queued, null);
  assert.equal(synced.events[0].time, getScene(buffered).time);
  assert.equal(synced.events[0].route, 'interior');
  assert.equal(advancePilot(synced).events.filter(event => event.synced).length, 1);
});

test('unknown vehicle leaves a bay event without a route and sparse history has no average', () => {
  assert.equal(atStep(7).bays[1].state, 'departing');
  assert.equal(atStep(8).events[0].route, null);
  const finished = atStep(10);
  assert.equal(finished.bays[1].route, 'cubao');
  assert.equal(dwellReference(finished.bays[1]).average, null);
  assert.equal(getScene(finished).canAdvance, false);
  assert.strictEqual(advancePilot(finished), finished);
});
