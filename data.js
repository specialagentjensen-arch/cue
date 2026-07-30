/* ============================================================
   Cue — mock data
   Stands in for the magic-link-resolved attendee record.
   No backend yet; this is what a real API would hydrate.
   ============================================================ */

window.CUE = {
  attendee: {
    name: 'Alayna Reyes',
    initials: 'AR',
    firstName: 'Alayna',
    email: 'alayna@meter.com',
    role: 'VP Marketing',
    company: 'Meter',
    day: 'Thursday',
    status: '2 meetings · 3 sessions · on track',
    boss: { name: 'Marcus', role: 'CFO' },
    mailProvider: 'Outlook',
    shields: [
      { label: 'Staffing agencies', on: true },
      { label: 'Consultants', on: true },
      { label: 'Payment vendors', on: false },
    ],
  },

  // Ordered agenda blocks. `variant` drives the timeline styling.
  agenda: [
    { time: '9:00',  variant: 'past',    title: 'Opening keynote', sub: 'Main stage · done' },
    { time: 'Now',   variant: 'now',     title: 'Coffee with Priya', sub: 'Peer match · lobby cafe', action: 'Go' },
    { time: '1:00',  variant: 'session', title: 'Rosa Lin · Keynote', sub: 'Ballroom L2 · you starred her', nudge: '25 min away', route: 'rosa' },
    { time: '2:30',  variant: 'sponsor', title: 'Meet Dana · DataStitch', sub: 'You said yes · coffee bar · 15 min', eyebrow: 'Sponsor meeting' },
    { time: '4:15',  variant: 'open',    title: 'Open block', sub: "2 vendors you're evaluating are free" },
  ],

  // Inbound requests waiting on her.
  requests: [
    {
      id: '8x4',
      sponsor: { name: 'Dana Lee', company: 'DataStitch', initials: 'DL', role: 'Solutions lead', booth: 'booth 214', fit: '96 fit' },
      message: 'You mentioned needing pricing and migration answers before Q4 — that’s exactly what we untangle. 15 minutes?',
      slot: { time: '2:30', why: 'Coffee bar · between your panel and 3:15' },
      shares: ['Your name', 'Your title', 'Your tools answer'],
      shielded: ['Email', 'Phone', 'Everything else'],
      status: 'pending',
    },
  ],

  // Vendors she is evaluating, present today.
  evaluating: [
    { name: 'Loop',      slots: '3 slots open', next: '9:30 next',  status: 'requested' },
    { name: 'Verve',     slots: '4 slots open', next: '10:15 next', status: 'requested' },
    { name: 'Kindling',  slots: '2 slots open', next: '1:30 fits you', status: 'open' },
    { name: 'Northbeam', slots: '1 slot open',  next: '3:00 fits you', status: 'open' },
  ],

  // Venue floors for the map.
  venue: {
    floors: [
      { id: 'L1', label: 'Level 1', hasStops: true },
      { id: 'L2', label: 'Level 2', hasStops: true },
      { id: 'L3', label: 'Level 3', hasStops: true },
    ],
    // Level 1 zones, laid out on a 3-col grid (screenshot F9).
    plan: {
      title: 'Level 1 · Exhibit',
      entrance: 'Howard St entrance',
      zones: [
        { name: 'Exhibit Hall', pins: ['214 DataStitch', '306 Kindling'] },
        { name: 'ESC', sub: 'to L2 / L3', circ: true },
        { name: 'Now', now: true, lines: ['Lobby cafe', 'Priya'] },
        { name: 'Lobby', sub: 'Registration · coffee bar · 2:30 Dana', wide: false },
        { name: 'Howard Street', circ: true, wide: true },
      ],
    },
    nextThree: [
      { time: '1:00', title: 'Attribution panel', sub: 'L3 · Room 3014 · 6 min walk' },
      { time: '2:30', title: 'Dana · DataStitch',  sub: 'L1 · coffee bar · 2 min walk' },
      { time: '4:15', title: 'Keynote · Rosa Lin',  sub: 'L2 · Ballroom · you starred her' },
    ],
  },

  // Route to Rosa Lin's keynote (screens A6 nudge + A7 route).
  route: {
    talk: 'Rosa Lin · Keynote',
    when: '1:00 PM · Ballroom, Level 2',
    minutesAway: '25 minutes away',
    leaveBy: 'Leave by 12:40 to be seated',
    from: 'From L1 lobby',
    floorLabel: 'Level 2 · Your route',
    zones: [
      { name: '2001' },
      { name: '2004' },
      { name: 'ESC', sub: 'you exit here', circ: true },
    ],
    segment: 'West concourse → walk left, 90 m',
    destination: { room: 'Ballroom · Door C', seat: 'Reserved section, rows 4–9' },
    advisories: [
      'West escalators to L2 — the north ones are closed for load-in.',
      'Door C is closest to your seats. Doors close at 1:00 sharp.',
      'Tap the door on your way in to save the transcript.',
    ],
  },

  // My record — the wrap-up.
  record: {
    eyebrow: 'EventCon 2026 · Wrapped',
    headline: 'Congratulations — that one paid off.',
    scoreHeadline: 'You went to answer one question. You came back with the answer.',
    scores: [
      { num: '4', txt: 'vendor conversations, all on your terms' },
      { num: '3', txt: 'pricing and migration answers in writing' },
      { num: '2', txt: 'session transcripts, searchable' },
      { num: '0', txt: 'hours in booth lines' },
    ],
    writeup: {
      recommendation: 'DataStitch, with the Q4 migration path',
      lines: ['Recommendation: DataStitch with the Q4 migration path', 'Quotes from 3 vendors, side by side', 'Your notes, cleaned up — who owes you what'],
    },
    syncNote: 'Also syncs 4 contacts to your CRM',
  },
};
