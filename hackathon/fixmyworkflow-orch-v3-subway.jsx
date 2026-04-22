import React, { useState, useEffect } from 'react';

export default function FixMyWorkflowOrch() {
  const [stage, setStage] = useState('idle');
  const [userMessage, setUserMessage] = useState('');
  const [orchMessage, setOrchMessage] = useState("Hey. I'm Orch. Tell me about your business — what do you do, where, and who's it for?");
  const [cards, setCards] = useState([]);
  const [searchStatus, setSearchStatus] = useState(null);
  const [orchMood, setOrchMood] = useState('idle');

  const ACCENT = '#ff5722';
  const LINE_COLORS = {
    ops:       '#e5e5e5',  // white-ish (our accent reserved for Orch + priority)
    finance:   '#e5e5e5',
    marketing: '#e5e5e5',
    cx:        '#e5e5e5',
    tech:      '#e5e5e5',
  };
  // All lines monochrome in the base state; priority stations glow accent

  // Subway-map style: each line has a series of waypoints (turns and stations)
  // Coordinates in a 1200x800 viewBox centered at (0,0)
  // Lines travel outward from center with 90/45 degree angles only
  const lineRoutes = {
    ops: {
      label: 'OPS LINE',
      // Route goes up and slightly right
      waypoints: [
        { x: 0, y: 0 },        // Orch terminal
        { x: 0, y: -120 },     // straight up
        { x: 80, y: -200 },    // 45 degree
        { x: 80, y: -300 },    // up again
      ],
      stations: [
        // station slot positions (cards snap here)
        { pct: 0.65, offsetX: 0, offsetY: -240, cardSide: 'right' },
        { pct: 0.9,  offsetX: 180, offsetY: -300, cardSide: 'right' },
      ],
    },
    finance: {
      label: 'FINANCE LINE',
      // Route goes right and slightly up
      waypoints: [
        { x: 0, y: 0 },
        { x: 120, y: 0 },
        { x: 220, y: -80 },
        { x: 380, y: -80 },
      ],
      stations: [
        { pct: 0.5, offsetX: 220, offsetY: -80, cardSide: 'right' },
        { pct: 0.9, offsetX: 380, offsetY: -80, cardSide: 'right' },
      ],
    },
    marketing: {
      label: 'MARKETING LINE',
      // Route goes right and down
      waypoints: [
        { x: 0, y: 0 },
        { x: 140, y: 0 },
        { x: 240, y: 100 },
        { x: 380, y: 100 },
        { x: 380, y: 220 },
      ],
      stations: [
        { pct: 0.55, offsetX: 240, offsetY: 100, cardSide: 'right' },
        { pct: 0.95, offsetX: 380, offsetY: 220, cardSide: 'right' },
      ],
    },
    cx: {
      label: 'CX LINE',
      // Route goes left and down
      waypoints: [
        { x: 0, y: 0 },
        { x: -120, y: 0 },
        { x: -220, y: 80 },
        { x: -380, y: 80 },
      ],
      stations: [
        { pct: 0.55, offsetX: -220, offsetY: 80, cardSide: 'left' },
        { pct: 0.95, offsetX: -380, offsetY: 80, cardSide: 'left' },
      ],
    },
    tech: {
      label: 'TECH LINE',
      // Route goes left and up
      waypoints: [
        { x: 0, y: 0 },
        { x: -140, y: 0 },
        { x: -240, y: -100 },
        { x: -380, y: -100 },
      ],
      stations: [
        { pct: 0.5, offsetX: -240, offsetY: -100, cardSide: 'left' },
        { pct: 0.95, offsetX: -380, offsetY: -100, cardSide: 'left' },
      ],
    },
  };

  const script = [
    { t: 500, user: "I run a dental clinic in Makati, Manila. Three dentists, one receptionist. Mostly young professionals.", mood: 'listening' },
    { t: 2200, mood: 'thinking', search: { status: 'searching', label: 'Checking "dental clinic Makati" online' } },
    { t: 3400, search: { status: 'flag', label: 'Weak online footprint' } },
    { t: 4200, orch: "Hmm, I can't find much about your clinic online. That's a finding, not a search problem. We'll come back to it.", mood: 'speaking', cards: [{ id: 1, cat: 'marketing', title: 'Weak digital footprint', sub: 'No site · stale FB · partial GMaps', priority: 'high' }] },
    { t: 6500, orch: "Quick one — what's the biggest thing eating your week right now?", mood: 'speaking' },
    { t: 8500, user: "Scheduling. Patients call all day. My receptionist is drowning. We still use a paper calendar.", mood: 'listening' },
    { t: 10500, cards: [
      { id: 2, cat: 'ops', title: 'Paper scheduling', sub: 'Everything on one calendar', priority: 'high' },
      { id: 3, cat: 'cx', title: 'Receptionist saturated', sub: 'Call volume = bottleneck', priority: 'high' },
    ], mood: 'thinking' },
    { t: 12000, orch: "Tracks. Revenue ballpark — and is it growing?", mood: 'speaking' },
    { t: 14500, user: "Around 400K pesos a month. We're maxed on appointments so growth is stuck.", mood: 'listening' },
    { t: 16500, cards: [{ id: 4, cat: 'finance', title: '₱400K MRR', sub: 'Capacity-bound growth', priority: 'high' }], mood: 'thinking' },
    { t: 18000, orch: "What tools are you already paying for, even if you barely use them?", mood: 'speaking' },
    { t: 20000, user: "Facebook Messenger for bookings. WhatsApp with staff. That's about it.", mood: 'listening' },
    { t: 22000, cards: [{ id: 5, cat: 'tech', title: 'FB + WhatsApp', sub: 'No CRM, no booking system' }], mood: 'thinking' },
    { t: 23500, orch: "Last one — who's the dream patient? Who do you wish walked in every week?", mood: 'speaking' },
    { t: 25500, user: "Busy professionals 25-40, preventive and aesthetic work, can pay cash.", mood: 'listening' },
    { t: 27500, cards: [{ id: 6, cat: 'marketing', title: 'Niche: Makati pros 25-40', sub: 'Preventive + aesthetic · cash' }], mood: 'thinking' },
    { t: 29500, orch: "Alright, I see it. Pulling my team for the report now.", mood: 'speaking' },
    { t: 32000, stage: 'done' },
  ];

  const runDemo = () => {
    setStage('running');
    setCards([]);
    setUserMessage('');
    setSearchStatus(null);
    setOrchMessage("Hey. I'm Orch. Tell me about your business — what do you do, where, and who's it for?");
    setOrchMood('idle');

    script.forEach(step => {
      setTimeout(() => {
        if (step.user) setUserMessage(step.user);
        if (step.orch) setOrchMessage(step.orch);
        if (step.mood) setOrchMood(step.mood);
        if (step.search) setSearchStatus(step.search);
        if (step.cards) setCards(prev => [...prev, ...step.cards]);
        if (step.stage) setStage(step.stage);
      }, step.t);
    });
  };

  const reset = () => {
    setStage('idle');
    setCards([]);
    setUserMessage('');
    setSearchStatus(null);
    setOrchMessage("Hey. I'm Orch. Tell me about your business — what do you do, where, and who's it for?");
    setOrchMood('idle');
  };

  // Build SVG path from waypoints
  const buildPath = (waypoints) => {
    return waypoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  };

  // Check which lines have at least one card revealed
  const activeLines = new Set(cards.map(c => c.cat));

  // Map card to its station position
  const getCardStation = (card, allCards) => {
    const route = lineRoutes[card.cat];
    const sameCat = allCards.filter(c => c.cat === card.cat);
    const idx = sameCat.findIndex(c => c.id === card.id);
    return route.stations[idx] || route.stations[0];
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0a0a0a',
      color: 'white',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        padding: '20px 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'relative',
        zIndex: 50,
      }}>
        <div>
          <div style={{ fontSize: '10px', letterSpacing: '0.4em', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase' }}>
            fixmyworkflow.today
          </div>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', marginTop: '2px' }}>
            An honest AI consultant for every small business on earth.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: stage === 'running' ? ACCENT : 'rgba(255,255,255,0.2)',
              animation: stage === 'running' ? 'fmw-pulse 1.4s ease-in-out infinite' : 'none',
            }} />
            {stage === 'idle' && 'READY'}
            {stage === 'running' && 'SESSION LIVE'}
            {stage === 'done' && 'REPORT READY'}
          </div>
          {stage !== 'running' && (
            <button
              onClick={stage === 'done' ? reset : runDemo}
              style={{
                padding: '8px 16px',
                fontSize: '11px',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                border: '1px solid rgba(255,255,255,0.4)',
                background: 'transparent',
                color: 'white',
                cursor: 'pointer',
                borderRadius: '2px',
                fontFamily: 'inherit',
              }}
            >
              {stage === 'done' ? 'RUN AGAIN' : 'PLAY DEMO'}
            </button>
          )}
        </div>
      </div>

      <div style={{
        position: 'relative',
        height: 'calc(100vh - 73px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {/* Subtle grid background like a map */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
        }} />

        {/* Center ambient glow */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          marginTop: '-300px', marginLeft: '-300px',
          width: '600px', height: '600px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,87,34,0.06) 0%, transparent 65%)',
          pointerEvents: 'none',
          filter: 'blur(40px)',
        }} />

        {/* SVG transit map */}
        <svg
          style={{
            position: 'absolute',
            top: 0, left: 0,
            width: '100%', height: '100%',
            pointerEvents: 'none',
            zIndex: 4,
          }}
          viewBox="-600 -400 1200 800"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <filter id="station-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Draw each line's track */}
          {Object.entries(lineRoutes).map(([key, route]) => {
            const isActive = activeLines.has(key);
            return (
              <g key={key}>
                {/* Base track — always drawn but very dim if line has no stops yet */}
                <path
                  d={buildPath(route.waypoints)}
                  stroke={isActive ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.06)'}
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  style={{
                    transition: 'stroke 1s ease',
                  }}
                />
                
                {/* Animated pulse traveling down line when active */}
                {isActive && (
                  <path
                    d={buildPath(route.waypoints)}
                    stroke={ACCENT}
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="square"
                    strokeDasharray="4 400"
                    opacity="0.8"
                    style={{
                      animation: `fmw-trainRun-${key} 4s linear infinite`,
                    }}
                  />
                )}

                {/* Line label at the end of the track */}
                <text
                  x={route.waypoints[route.waypoints.length - 1].x + (route.waypoints[route.waypoints.length - 1].x > 0 ? 12 : -12)}
                  y={route.waypoints[route.waypoints.length - 1].y + 5}
                  fill={isActive ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.15)'}
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                  letterSpacing="2"
                  textAnchor={route.waypoints[route.waypoints.length - 1].x > 0 ? 'start' : 'end'}
                  style={{ transition: 'fill 1s ease' }}
                >
                  {route.label}
                </text>
              </g>
            );
          })}

          {/* Draw station stops for revealed cards */}
          {cards.map(card => {
            const station = getCardStation(card, cards);
            const isHigh = card.priority === 'high';
            return (
              <g key={`station-${card.id}`} style={{ animation: 'fmw-stationIn 0.6s ease-out' }}>
                {/* Outer ring */}
                <circle
                  cx={station.offsetX}
                  cy={station.offsetY}
                  r="7"
                  fill="#0a0a0a"
                  stroke={isHigh ? ACCENT : 'rgba(255,255,255,0.7)'}
                  strokeWidth={isHigh ? 2 : 1.5}
                  filter={isHigh ? "url(#station-glow)" : "none"}
                />
                {/* Inner fill */}
                <circle
                  cx={station.offsetX}
                  cy={station.offsetY}
                  r="2.5"
                  fill={isHigh ? ACCENT : 'rgba(255,255,255,0.9)'}
                  style={{ animation: 'fmw-pulse 2.5s ease-in-out infinite' }}
                />
              </g>
            );
          })}

          {/* Center Orch station (terminal) */}
          <g>
            <circle cx="0" cy="0" r="14" fill="#0a0a0a" stroke={ACCENT} strokeWidth="2" />
            <circle cx="0" cy="0" r="6" fill={ACCENT} filter="url(#station-glow)" style={{ animation: 'fmw-pulse 2s ease-in-out infinite' }} />
          </g>
        </svg>

        {/* Cards positioned near their stations */}
        {cards.map(card => {
          const station = getCardStation(card, cards);
          const isHigh = card.priority === 'high';
          const isLeft = station.cardSide === 'left';
          
          // Card sits next to station, offset by ~100px in the direction
          const cardX = station.offsetX + (isLeft ? -120 : 20);
          const cardY = station.offsetY - 32;
          
          return (
            <div
              key={card.id}
              style={{
                position: 'absolute',
                top: '50%', left: '50%',
                marginLeft: cardX,
                marginTop: cardY,
                width: '200px',
                padding: '10px 12px',
                background: 'rgba(0,0,0,0.92)',
                border: isHigh ? `1px solid ${ACCENT}` : '1px solid rgba(255,255,255,0.25)',
                borderRadius: '2px',
                boxShadow: isHigh
                  ? `0 0 20px rgba(255,87,34,0.3), inset 0 0 8px rgba(255,87,34,0.05)`
                  : '0 2px 12px rgba(0,0,0,0.6)',
                animation: 'fmw-cardIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both',
                zIndex: 15,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                <div style={{
                  fontSize: '9px', letterSpacing: '0.25em', textTransform: 'uppercase',
                  color: isHigh ? ACCENT : 'rgba(255,255,255,0.45)',
                }}>
                  {card.cat.toUpperCase()}
                </div>
                {isHigh && (
                  <div style={{
                    marginLeft: 'auto', fontSize: '8px',
                    color: ACCENT, letterSpacing: '0.15em',
                    padding: '1px 5px',
                    border: `1px solid ${ACCENT}60`,
                    borderRadius: '2px',
                  }}>
                    PRIORITY
                  </div>
                )}
              </div>
              <div style={{ fontSize: '13px', color: 'white', fontWeight: 400, lineHeight: 1.3 }}>
                {card.title}
              </div>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.45)', marginTop: '3px' }}>
                {card.sub}
              </div>
            </div>
          );
        })}

        {/* Center cluster: Orch + prompt */}
        <div style={{
          position: 'relative',
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginTop: '220px', // push down so Orch sits below the transit map center
        }}>
          <OrchCharacter mood={orchMood} accent={ACCENT} />

          <div style={{
            marginTop: '24px',
            width: cards.length === 0 ? '420px' : cards.length < 4 ? '480px' : '540px',
            background: 'rgba(0,0,0,0.92)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: '4px',
            overflow: 'hidden',
            transition: 'width 0.8s ease',
            boxShadow: orchMood === 'speaking' ? `0 0 40px rgba(255,87,34,0.3)` : '0 8px 32px rgba(0,0,0,0.6)',
          }}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '9px', letterSpacing: '0.3em', textTransform: 'uppercase', color: ACCENT }}>
                  ORCH
                </div>
                {orchMood === 'thinking' && (
                  <div style={{ display: 'flex', gap: '3px' }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{
                        width: '3px', height: '3px', borderRadius: '50%', background: ACCENT,
                        animation: `fmw-pulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                      }} />
                    ))}
                  </div>
                )}
                {searchStatus && (
                  <div style={{
                    marginLeft: 'auto', fontSize: '9px', letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: searchStatus.status === 'flag' ? '#f59e0b' : 'rgba(255,255,255,0.6)',
                    display: 'flex', alignItems: 'center', gap: '6px',
                  }}>
                    {searchStatus.status === 'searching' && (
                      <div style={{
                        width: '8px', height: '8px', border: '1px solid rgba(255,255,255,0.6)',
                        borderTopColor: 'transparent', borderRadius: '50%',
                        animation: 'fmw-spin 0.8s linear infinite',
                      }} />
                    )}
                    {searchStatus.status === 'flag' && (
                      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f59e0b' }} />
                    )}
                    {searchStatus.label}
                  </div>
                )}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.92)', fontWeight: 300, lineHeight: 1.6, fontSize: '15px' }}>
                {orchMessage}
              </div>
            </div>

            <div style={{ padding: '14px 20px', background: 'rgba(255,255,255,0.02)' }}>
              {userMessage ? (
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{
                    fontSize: '9px', letterSpacing: '0.3em', textTransform: 'uppercase',
                    color: 'rgba(255,255,255,0.4)', paddingTop: '2px',
                  }}>
                    YOU
                  </div>
                  <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.75)', fontStyle: 'italic', flex: 1 }}>
                    "{userMessage}"
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="type, or speak..."
                    disabled
                    style={{
                      flex: 1, background: 'transparent', border: 'none',
                      borderBottom: '1px solid rgba(255,255,255,0.1)',
                      color: 'white', fontSize: '13px', padding: '4px 0',
                      outline: 'none', fontFamily: 'inherit',
                    }}
                  />
                  <button style={{
                    fontSize: '10px', padding: '4px 8px',
                    border: '1px solid rgba(255,255,255,0.2)', borderRadius: '2px',
                    background: 'transparent', color: 'white', cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}>
                    MIC
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Report overlay */}
        {stage === 'done' && (
          <div style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.94)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 50,
            animation: 'fmw-fadeIn 0.5s ease-out',
            padding: '40px',
          }}>
            <div style={{
              maxWidth: '640px', width: '100%',
              padding: '40px',
              background: '#0a0a0a',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '4px',
            }}>
              <div style={{
                fontSize: '10px', letterSpacing: '0.4em', textTransform: 'uppercase',
                color: ACCENT, marginBottom: '12px',
              }}>
                AI FIT REPORT · PREVIEW
              </div>
              <h2 style={{ fontSize: '28px', fontWeight: 300, margin: '0 0 24px', lineHeight: 1.2 }}>
                Three highest-leverage moves for your clinic.
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {[
                  { num: '01', cat: 'Ops', title: 'Deploy a conversational booking agent on Messenger', detail: 'Est. ₱0 self-host / ₱1,200/mo hosted · recovers ~15h/wk' },
                  { num: '02', cat: 'Finance', title: 'Add evening slots to capture captive demand', detail: 'Projected ₱80-120K/mo uplift at current utilization' },
                  { num: '03', cat: 'Marketing', title: 'Rebuild minimal digital presence: GMaps + one-page site', detail: '2-3 hours setup · drives high-intent Makati searches' },
                ].map(item => (
                  <div key={item.num} style={{ borderLeft: `2px solid ${ACCENT}`, paddingLeft: '16px' }}>
                    <div style={{
                      fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: ACCENT,
                    }}>
                      {item.num} · {item.cat}
                    </div>
                    <div style={{ color: 'white', fontWeight: 300, marginTop: '6px', fontSize: '15px' }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>
                      {item.detail}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{
                marginTop: '28px', paddingTop: '24px',
                borderTop: '1px solid rgba(255,255,255,0.1)',
                fontSize: '11px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.6,
              }}>
                If you want someone to actually build this, Capt. (the AI architect behind Orch) does this work. Otherwise the full report has a DIY path for each move.
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fmw-cardIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes fmw-stationIn {
          from { opacity: 0; transform: scale(0); transform-origin: center; }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes fmw-pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        @keyframes fmw-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes fmw-fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        /* Train pulse animations per line — simple stroke-dashoffset animation */
        @keyframes fmw-trainRun-ops {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -600; }
        }
        @keyframes fmw-trainRun-finance {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -600; }
        }
        @keyframes fmw-trainRun-marketing {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -600; }
        }
        @keyframes fmw-trainRun-cx {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -600; }
        }
        @keyframes fmw-trainRun-tech {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -600; }
        }
      `}</style>
    </div>
  );
}

function OrchCharacter({ mood, accent }) {
  const eyeHeight = mood === 'thinking' ? 2 : 10;
  const scale = mood === 'speaking' ? 1.08 : mood === 'thinking' ? 0.94 : 1;
  const glowSize = mood === 'speaking' ? 60 : mood === 'thinking' ? 20 : 35;

  return (
    <div style={{ position: 'relative' }}>
      <div style={{
        width: '100px', height: '100px', borderRadius: '50%',
        background: `radial-gradient(circle at 35% 30%, ${accent}ff 0%, ${accent}cc 40%, ${accent}77 75%, ${accent}33 100%)`,
        boxShadow: `0 0 ${glowSize}px ${accent}aa, inset 0 0 20px rgba(0,0,0,0.35)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: `scale(${scale})`,
        transition: 'all 0.5s ease',
      }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{
            width: '10px', height: `${eyeHeight}px`,
            background: 'white', borderRadius: '100px',
            transition: 'height 0.3s ease',
          }} />
          <div style={{
            width: '10px', height: `${eyeHeight}px`,
            background: 'white', borderRadius: '100px',
            transition: 'height 0.3s ease',
          }} />
        </div>
        {mood === 'speaking' && (
          <div style={{
            position: 'absolute',
            bottom: '24px',
            width: '20px', height: '5px',
            background: 'rgba(255,255,255,0.85)',
            borderRadius: '100px',
            animation: 'fmw-pulse 0.45s ease-in-out infinite',
          }} />
        )}
      </div>
      <div style={{
        position: 'absolute',
        bottom: '-10px', left: '50%',
        marginLeft: '-32px',
        width: '64px', textAlign: 'center',
        padding: '3px 0',
        background: 'black',
        border: `1px solid ${accent}80`,
        borderRadius: '2px',
        fontSize: '9px',
        letterSpacing: '0.3em',
        textTransform: 'uppercase',
        color: accent,
      }}>
        ORCH
      </div>
    </div>
  );
}
