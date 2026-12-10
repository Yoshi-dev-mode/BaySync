'use client';

import { useEffect, useRef, useState } from 'react';
import { advancePilot, createPilot, dwellMinutes, dwellReference, formatTime, getScene, matchesBay, routes, statuses } from '../lib/pilot';
import { findOperators, operators } from '../lib/operators';

const icons = {
  bus: <><rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18v3m8-3v3M8 14.5h.01m8 0h.01M9 6h6"/></>,
  pin: <><path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  bookmark: <path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z"/>,
  activity: <path d="M3 12h5l3-7 3 14 3-7h4"/>,
  operators: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h.01M7 14h.01M10 10h7m-7 4h7"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>,
  check: <path d="m5 12 4 4 10-10"/>,
  play: <path d="m8 5 12 7-12 7V5Z"/>,
  tag: <><path d="m3 12 9 9 9-9V3h-9Z"/><circle cx="16.5" cy="7.5" r="1"/></>,
  clock: <><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></>,
  wifi: <path d="M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 3a4.5 4.5 0 0 1 6 0m-3 3h.01"/>,
  battery: <><rect x="2" y="7" width="18" height="10" rx="2"/><path d="M23 10v4M5 10h12v4H5Z" fill="currentColor"/></>,
};

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">{icons[name]}</svg>;
}

const navigation = [['board', 'bus', 'Bus board'], ['operators', 'operators', 'Operators'], ['saved', 'bookmark', 'Saved'], ['activity', 'activity', 'Activity']];
const statusHelp = {
  empty: 'The sensor confirmed that the bay is clear.',
  verifying: 'A vehicle is present. The node is verifying its destination placard.',
  tagged: 'The vehicle and its active route were verified at this bay.',
  unknown: 'A vehicle is present. Its destination could not be verified.',
  departing: 'The node is waiting for the bay to stay clear before confirming departure.',
};

function readPreference(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value.filter(id => Object.hasOwn(routes, id)) : [];
  } catch { return []; }
}

function togglePreference(key, items, route, setter) {
  const updated = items.includes(route) ? items.filter(item => item !== route) : [...items, route];
  setter(updated);
  try { localStorage.setItem(key, JSON.stringify(updated)); } catch { /* preferences work in memory */ }
}

function BayCard({ bay, time, onOpen }) {
  const route = routes[bay.route];
  const dwell = dwellMinutes(bay, time);
  const reference = dwellReference(bay);
  const title = route ? route.name : bay.state === 'empty' ? 'Bay is clear' : 'Route unverified';
  return (
    <button type="button" className="bay-card" onClick={() => onOpen({ bay: bay.number })}>
      <span className="bay-top"><span className="bay-id"><Icon name="bus" /> Bay {bay.number}</span><span className={`badge ${bay.state}`}><span className="dot" />{statuses[bay.state]}</span></span>
      <span className="bay-title">{title}<Icon name="chevron" /></span>
      {route && <span className="bay-sub">{operators[route.operator].name}</span>}
      {bay.state === 'unknown' && <span className="bay-sub">Vehicle detected</span>}
      {bay.state === 'verifying' && <span className="bay-sub">Checking placard</span>}
      {!bay.online && <span className="stale-note">Status stale · Last verified {formatTime(bay.lastSeen)}</span>}
      {dwell !== null && bay.state !== 'verifying' && <span className="bay-foot"><span><Icon name="clock" />{dwell} min at bay</span>{reference && <span className="reference">{reference.average === null ? 'Limited history' : `Typical at ${reference.hour % 12 || 12} ${reference.hour < 12 ? 'AM' : 'PM'} · ${reference.average} min`}</span>}</span>}
    </button>
  );
}

function EventList({ events, empty }) {
  if (!events.length) return <p className="quiet">{empty}</p>;
  return <ul className="events">{events.map(event => (
    <li key={event.id}><span><strong>{event.type} · Bay {event.bay}</strong><small>{routes[event.route]?.name ?? 'Route unknown'}{event.synced ? ' · Synced after outage' : ''}</small></span><time>{formatTime(event.time)}</time></li>
  ))}</ul>;
}

function DemoControls({ className, canAdvance, onNext, onReset }) {
  return <div className={`demo-controls ${className}`}>
    <button type="button" className="action" onClick={onNext} disabled={!canAdvance}><Icon name="play" /> Next event</button>
    <button type="button" className="action secondary" onClick={onReset}>Reset</button>
  </div>;
}

function StartupSplash() {
  return <div className="startup" role="status" aria-label="Loading BaySync">
    <div className="startup-center" aria-hidden="true">
      <div className="startup-brand">
        <span className="startup-mark"><Icon name="bus" /></span>
        <span className="startup-word-mask"><span>BaySync</span></span>
      </div>
      <div className="startup-loading"><span className="startup-orbit" /> Loading</div>
    </div>
  </div>;
}

export function DemoPage() {
  const [starting, setStarting] = useState(true);
  const [pilot, setPilot] = useState(createPilot);
  const [tab, setTab] = useState('board');
  const [query, setQuery] = useState('');
  const [operatorQuery, setOperatorQuery] = useState('');
  const [saved, setSaved] = useState([]);
  const [following, setFollowing] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [detail, setDetail] = useState(null);
  const [clock, setClock] = useState(0);
  const [notice, setNotice] = useState('');
  const scroll = useRef(null);
  const phoneScreen = useRef(null);
  const dialog = useRef(null);
  const screenTitle = useRef(null);
  const dialogTitle = useRef(null);
  const scene = getScene(pilot);
  const shown = pilot.bays.filter(bay => matchesBay(bay, query));
  const selectedBay = pilot.bays.find(bay => bay.number === detail?.bay);
  const selectedRoute = selectedBay?.route ?? detail?.route;
  const reference = selectedBay && dwellReference(selectedBay);
  const time = scene.time + clock;
  const stepLimit = scene.canAdvance ? scene.nextTime - scene.time - 1 : 60;
  const matchingOperators = findOperators(operatorQuery);

  useEffect(() => {
    setSaved(readPreference('baysync-pilot-saved'));
    setFollowing(readPreference('baysync-pilot-following'));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reveal = window.setTimeout(() => setStarting(false), reducedMotion ? 150 : 4000);
    return () => window.clearTimeout(reveal);
  }, []);

  useEffect(() => {
    if (stepLimit < 1) return;
    const timer = window.setInterval(() => setClock(value => Math.min(value + 1, stepLimit)), 60000);
    return () => window.clearInterval(timer);
  }, [pilot.index, stepLimit]);

  useEffect(() => {
    if (!detail) return;
    const screen = phoneScreen.current;
    const panel = dialog.current;
    function positionPanel() {
      const { left, bottom, width, height } = screen.getBoundingClientRect();
      panel.style.setProperty('--panel-x', `${left + width / 2}px`);
      panel.style.setProperty('--panel-y', `${bottom - 15}px`);
      panel.style.setProperty('--panel-width', `${width - 24}px`);
      panel.style.setProperty('--panel-height', `${height - 30}px`);
    }
    positionPanel();
    panel.showModal();
    dialogTitle.current?.focus();
    window.addEventListener('resize', positionPanel);
    return () => window.removeEventListener('resize', positionPanel);
  }, [detail]);

  function go(next, fromPage = false) {
    setTab(next);
    scroll.current?.scrollTo({ top: 0 });
    if (fromPage) window.requestAnimationFrame(() => screenTitle.current?.focus({ preventScroll: true }));
  }

  function nextEvent() {
    if (!scene.canAdvance) return;
    const next = advancePilot(pilot);
    const event = next.events[0];
    if (event.id === next.index && following.includes(event.route) && ['Arrived', 'Departed'].includes(event.type)) {
      setAlerts(items => [event, ...items]);
    }
    setPilot(next);
    setClock(0);
    setNotice(getScene(next).label);
  }

  function reset() {
    setPilot(createPilot());
    setClock(0);
    setAlerts([]);
    setQuery('');
    setNotice('Demo restarted. Saved routes and alert preferences are kept.');
  }

  return (
    <>
      {starting ? <StartupSplash /> : <a href="#demo" className="skip">Skip to app demo</a>}
      <main className="stage wrap" inert={starting}>
        <section className="company" aria-labelledby="pitch">
          <p className="place"><Icon name="pin" /> Batangas City Grand Terminal</p>
          <h1 id="pitch">Send riders to<br className="wide-break" /> the <em>right bay.</em></h1>
          <p className="lead">Give passengers a clear view of which buses are at the terminal, where to board, and which route the bus is serving.</p>
          <DemoControls className="desktop-controls" canAdvance={scene.canAdvance} onNext={nextEvent} onReset={reset} />
          <div className="scope" id="scope">
            <h2>Built around your terminal routine</h2>
            <div className="value-row"><span className="value-icon"><Icon name="tag" /></span><div><h3>Keep the placards crews already use</h3><p>Attach passive tags to existing destination signs. Swapping a placard updates the verified route without rewiring the bus.</p></div></div>
            <div className="value-row"><span className="value-icon"><Icon name="clock" /></span><div><h3>Give riders context during puno-alis</h3><p>Show actual time at the bay and typical dwell from completed visits. Dispatch stays with your crew.</p></div></div>
            <p className="scope-note"><span className="dot" /> Proposed pilot across two bays with one or two operators</p>
          </div>
        </section>
        <section className="showcase" id="demo" aria-label="Interactive BaySync Android app mockup" tabIndex={-1}>
          <div className="phone">
            <div className="phone-screen" ref={phoneScreen}>
              <div className="device-status" aria-hidden="true"><span>{formatTime(time).split(' ')[0]}</span><span className="notch"><i /><b /></span><span className="device-icons"><Icon name="wifi" /><Icon name="battery" /></span></div>
              <header className="app-header"><span className="app-name"><span className="mini-mark"><Icon name="bus" /></span> BaySync</span><span className="app-badge">Demo</span></header>
              <div className="app-scroll" ref={scroll}>
                {tab === 'board' && <div className="app-content">
                  <div className="app-intro"><p><Icon name="pin" /> Batangas City Grand Terminal</p><h2 ref={screenTitle} tabIndex={-1}>Find your bus</h2><span>Two monitored bays · Simulated data</span></div>
                  <label className="search-label" htmlFor="route-search">Search destination, operator, or bay</label>
                  <div className="search-field"><Icon name="search" /><input id="route-search" type="search" placeholder="Try PITX, Cubao, or Bay 2" value={query} onChange={event => setQuery(event.target.value)} /></div>
                  <div className="board-head"><h3>Pilot bays</h3><span>Demo time {formatTime(time)}</span></div>
                  <div className="bay-list">{shown.map(bay => <BayCard key={bay.number} bay={bay} time={time} onOpen={setDetail} />)}</div>
                  {shown.length === 0 && <div className="empty-view"><strong>No matching pilot bay</strong><p>Check all pilot bays or browse the terminal operator directory.</p><div className="actions"><button className="action secondary" onClick={() => setQuery('')}>Show all bays</button><button className="action secondary" onClick={() => { setOperatorQuery(''); go('operators', true); }}>View operators</button></div></div>}
                </div>}
                {tab === 'operators' && <div className="app-content inner-page">
                  <h2 ref={screenTitle} tabIndex={-1}>Bus operators</h2><p className="quiet">Terminal directory · Bay labels show simulated pilot activity.</p>
                  <label className="search-label" htmlFor="operator-search">Search bus companies</label>
                  <div className="search-field"><Icon name="search" /><input id="operator-search" type="search" placeholder="Try ALPS, DLTB, or BSC" value={operatorQuery} onChange={event => setOperatorQuery(event.target.value)} /></div>
                  <p className="operator-count" role="status">{matchingOperators.length} {matchingOperators.length === 1 ? 'operator' : 'operators'} listed</p>
                  {matchingOperators.length ? <ul className="operator-list">{matchingOperators.map(([id, operator]) => {
                    const bay = pilot.bays.find(item => routes[item.route]?.operator === id && item.online);
                    return <li key={id}>{bay ? <button type="button" className="operator-row operator-button" onClick={() => setDetail({ bay: bay.number })}><Icon name="bus" /><span>{operator.name}</span><strong>Bay {bay.number}</strong></button> : <div className="operator-row"><Icon name="bus" /><span>{operator.name}</span></div>}</li>;
                  })}</ul> : <div className="empty-view"><strong>No matching operator</strong><p>Try another company name or abbreviation.</p></div>}
                </div>}
                {tab === 'saved' && <div className="app-content inner-page">
                  <h2 ref={screenTitle} tabIndex={-1}>Saved routes</h2><p className="quiet">Your routes, saved on this device.</p>
                  {saved.length ? <div className="bay-list">{saved.map(id => {
                    const bay = pilot.bays.find(item => item.route === id && item.online);
                    return <button type="button" key={id} className="saved-row" onClick={() => setDetail(bay ? { bay: bay.number } : { route: id })}><span><strong>{routes[id].name}</strong><small>{bay ? `Bay ${bay.number} · ${statuses[bay.state]}` : 'No current confirmed bay'}</small></span><Icon name="chevron" /></button>;
                  })}</div> : <div className="empty-view"><strong>No saved routes yet</strong><p>Open a confirmed route on the bus board and tap Save route.</p></div>}
                </div>}
                {tab === 'activity' && <div className="app-content inner-page">
                  <h2 ref={screenTitle} tabIndex={-1}>Activity</h2><p className="quiet">See what riders get when the bay status changes.</p>
                  <div className="scenario"><span className="scenario-time">{formatTime(scene.time)} · Simulated event</span><h3>{scene.label}</h3><p>{scene.detail}</p><DemoControls className="mobile-controls" canAdvance={scene.canAdvance} onNext={nextEvent} onReset={reset} /></div>
                  <section className="activity-block"><h3>Route alerts</h3><p className="quiet">{following.length ? `Following ${following.map(id => routes[id].name).join(', ')}.` : 'Follow a verified route to receive its simulated arrival and departure alerts.'}</p><EventList events={alerts} empty="No demo alerts yet." /></section>
                  <section className="activity-block"><h3>Bay event history</h3><EventList events={pilot.events} empty="No confirmed events." /></section>
                </div>}
              </div>
              <nav className="phone-nav" aria-label="App navigation">{navigation.map(([id, icon, title]) => <button type="button" key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon name={icon} />{title}</button>)}</nav>
              <div className="device-home" aria-hidden="true"><span /></div>
              <dialog className="bay-dialog" ref={dialog} onClose={() => setDetail(null)} aria-labelledby="dialog-title">{detail && <>
                <div className="detail-head"><div><p>{selectedBay ? `Bay ${selectedBay.number}` : 'Saved route'}</p><h2 id="dialog-title" ref={dialogTitle} tabIndex={-1}>{routes[selectedRoute]?.name ?? (selectedBay?.state === 'empty' ? 'Bay is clear' : 'Route unverified')}</h2></div><button className="close" aria-label="Close bay details" onClick={() => dialog.current.close()}><Icon name="close" /></button></div>
                {selectedBay && <div className="detail-section"><strong>{statuses[selectedBay.state]}</strong><p>{statusHelp[selectedBay.state]}</p>{!selectedBay.online && <p className="stale-note">Status stale · Last verified {formatTime(selectedBay.lastSeen)}</p>}{selectedBay.since !== null && <p><strong>Time at bay</strong> · {dwellMinutes(selectedBay, time)} min</p>}</div>}
                {reference && <div className="detail-section"><strong>Historical dwell reference</strong><p>{reference.average === null ? 'Insufficient history' : `${reference.average} min average · ${reference.count} simulated completed visits`} for this route in the arrival hour.</p></div>}
                {selectedRoute && <div className="actions"><button className="action secondary" aria-pressed={saved.includes(selectedRoute)} onClick={() => togglePreference('baysync-pilot-saved', saved, selectedRoute, setSaved)}><Icon name="bookmark" />{saved.includes(selectedRoute) ? 'Saved' : 'Save route'}</button><button className="action secondary" aria-pressed={following.includes(selectedRoute)} onClick={() => togglePreference('baysync-pilot-following', following, selectedRoute, setFollowing)}><Icon name="bell" />{following.includes(selectedRoute) ? 'Following' : 'Follow alerts'}</button></div>}
                {selectedBay && <div className="detail-section"><strong>Bay event history</strong><EventList events={pilot.events.filter(event => event.bay === selectedBay.number)} empty="No confirmed events yet." /></div>}
              </>}</dialog>
            </div>
          </div>
          <p className="preview-caption"><span className="dot" /> Interactive Android app concept</p>
        </section>
        <p className="sr-only" role="status">{notice}</p>
      </main>
    </>
  );
}
