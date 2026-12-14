const FIFTEEN_MIN_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const STARTING_CREDITS = 10;
export const SCHEMA_VERSION = 1;

export const CATEGORIES = [
  'Programming',
  'Design & Craft',
  'Languages',
  'Music & Audio',
  'Data & Math',
  'Writing & Rhetoric',
];

function roundTo15Min(ts) {
  return Math.round(ts / FIFTEEN_MIN_MS) * FIFTEEN_MIN_MS;
}

/**
 * Build deterministic-relative seed data anchored to `now` so all future
 * slots (rounded to 15-minute marks), 1h/5h refund test slots, overlapping
 * slots, and past-start completable bookings remain valid.
 */
export function createSeedState(now = Date.now()) {
  const members = [
    { id: 'm1', name: 'Aarav Mehta', avatar: 'AM' },
    { id: 'm2', name: 'Maya Lin', avatar: 'ML' },
    { id: 'm3', name: 'Rohan Kulkarni', avatar: 'RK' },
    { id: 'm4', name: 'Elena Rostova', avatar: 'ER' },
    { id: 'm5', name: 'Tariq Hassan', avatar: 'TH' },
    { id: 'm6', name: 'Priya Nair', avatar: 'PN' },
  ];

  // Past-start booked sessions so mentors can immediately test "Mark Completed"
  const pastSlot1Start = roundTo15Min(now - 2 * HOUR_MS);
  const pastSlot2Start = roundTo15Min(now - 1 * HOUR_MS);

  // Guaranteed ~1h (< 2h) and ~5h (> 2h) rounded anchors for refund & overlap tests
  const soon1h = roundTo15Min(now + 1 * HOUR_MS);
  const later5h = roundTo15Min(now + 5 * HOUR_MS);

  const offers = [
    {
      id: 'off-1',
      title: 'React Hooks & State Architecture',
      mentorId: 'm2',
      category: 'Programming',
      level: 'Intermediate',
      durationMin: 60,
      cost: 3,
      ratings: [5, 5, 4],
      slots: [
        { id: 'slot-1-past', startTs: pastSlot1Start, bookingId: 'SS-104A2' },
        { id: 'slot-1-1h', startTs: soon1h, bookingId: null },
        { id: 'slot-1-5h', startTs: later5h, bookingId: null },
        { id: 'slot-1-d1', startTs: roundTo15Min(now + 1 * DAY_MS + 2 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-2',
      title: 'Editorial Typography & Grid Systems',
      mentorId: 'm4',
      category: 'Design & Craft',
      level: 'Beginner',
      durationMin: 60,
      cost: 2,
      ratings: [5, 4],
      slots: [
        // Overlaps with off-1's 1h and 5h slots for overlap testing
        { id: 'slot-2-1h', startTs: soon1h + FIFTEEN_MIN_MS, bookingId: null },
        { id: 'slot-2-5h', startTs: later5h, bookingId: null },
        { id: 'slot-2-d2', startTs: roundTo15Min(now + 2 * DAY_MS + 3 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-3',
      title: 'Conversational Japanese: Ordering & Travel',
      mentorId: 'm2',
      category: 'Languages',
      level: 'Beginner',
      durationMin: 30,
      cost: 2,
      ratings: [5],
      slots: [
        { id: 'slot-3-d1', startTs: roundTo15Min(now + 1 * DAY_MS + 4 * HOUR_MS), bookingId: null },
        { id: 'slot-3-d3', startTs: roundTo15Min(now + 3 * DAY_MS + 1 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-4',
      title: 'Fingerstyle Acoustic Guitar Basics',
      mentorId: 'm3',
      category: 'Music & Audio',
      level: 'Beginner',
      durationMin: 60,
      cost: 3,
      ratings: [4, 5, 5],
      slots: [
        { id: 'slot-4-1h', startTs: soon1h + 2 * FIFTEEN_MIN_MS, bookingId: null },
        { id: 'slot-4-d2', startTs: roundTo15Min(now + 2 * DAY_MS + 6 * HOUR_MS), bookingId: null },
        { id: 'slot-4-d5', startTs: roundTo15Min(now + 5 * DAY_MS + 2 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-5',
      title: 'SQL Query Tuning & Indexing',
      mentorId: 'm1',
      category: 'Programming',
      level: 'Advanced',
      durationMin: 30,
      cost: 3,
      ratings: [5, 5],
      slots: [
        { id: 'slot-5-past', startTs: pastSlot2Start, bookingId: 'SS-208B4' },
        { id: 'slot-5-5h', startTs: later5h + 2 * FIFTEEN_MIN_MS, bookingId: null },
        { id: 'slot-5-d2', startTs: roundTo15Min(now + 2 * DAY_MS + 1 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-6',
      title: 'Linear Algebra for Machine Learning',
      mentorId: 'm6',
      category: 'Data & Math',
      level: 'Intermediate',
      durationMin: 60,
      cost: 4,
      ratings: [4, 4, 5],
      slots: [
        { id: 'slot-6-d1', startTs: roundTo15Min(now + 1 * DAY_MS + 6 * HOUR_MS), bookingId: null },
        { id: 'slot-6-d4', startTs: roundTo15Min(now + 4 * DAY_MS + 2 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-7',
      title: 'Technical Writing & RFC Reviews',
      mentorId: 'm5',
      category: 'Writing & Rhetoric',
      level: 'Intermediate',
      durationMin: 30,
      cost: 1,
      ratings: [5],
      slots: [
        { id: 'slot-7-d1', startTs: roundTo15Min(now + 1 * DAY_MS + 8 * HOUR_MS), bookingId: null },
        { id: 'slot-7-d3', startTs: roundTo15Min(now + 3 * DAY_MS + 5 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-8',
      title: 'Bookbinding & Zine Construction',
      mentorId: 'm4',
      category: 'Design & Craft',
      level: 'Beginner',
      durationMin: 60,
      cost: 2,
      ratings: [],
      slots: [
        { id: 'slot-8-d2', startTs: roundTo15Min(now + 2 * DAY_MS + 8 * HOUR_MS), bookingId: null },
        { id: 'slot-8-d6', startTs: roundTo15Min(now + 6 * DAY_MS + 1 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-9',
      title: 'Python Data Cleaning with Pandas',
      mentorId: 'm6',
      category: 'Data & Math',
      level: 'Beginner',
      durationMin: 60,
      cost: 3,
      ratings: [5, 4],
      slots: [
        { id: 'slot-9-d3', startTs: roundTo15Min(now + 3 * DAY_MS + 2 * HOUR_MS), bookingId: null },
        { id: 'slot-9-d5', startTs: roundTo15Min(now + 5 * DAY_MS + 4 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-10',
      title: 'Arabic Script & Calligraphy Intro',
      mentorId: 'm5',
      category: 'Languages',
      level: 'Beginner',
      durationMin: 30,
      cost: 2,
      ratings: [4, 5],
      slots: [
        { id: 'slot-10-d1', startTs: roundTo15Min(now + 1 * DAY_MS + 10 * HOUR_MS), bookingId: null },
        { id: 'slot-10-d4', startTs: roundTo15Min(now + 4 * DAY_MS + 4 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-11',
      title: 'Podcast Mixing & Vocal EQ',
      mentorId: 'm3',
      category: 'Music & Audio',
      level: 'Intermediate',
      durationMin: 60,
      cost: 4,
      ratings: [5],
      slots: [
        { id: 'slot-11-d2', startTs: roundTo15Min(now + 2 * DAY_MS + 10 * HOUR_MS), bookingId: null },
        { id: 'slot-11-d6', startTs: roundTo15Min(now + 6 * DAY_MS + 3 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-12',
      title: 'Systems Debugging in Linux & C',
      mentorId: 'm1',
      category: 'Programming',
      level: 'Advanced',
      durationMin: 60,
      cost: 5,
      ratings: [5, 5, 5],
      slots: [
        { id: 'slot-12-d3', startTs: roundTo15Min(now + 3 * DAY_MS + 7 * HOUR_MS), bookingId: null },
        { id: 'slot-12-d6', startTs: roundTo15Min(now + 6 * DAY_MS + 5 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-13',
      title: 'Persuasive Essay Structure',
      mentorId: 'm5',
      category: 'Writing & Rhetoric',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      ratings: [4],
      slots: [
        { id: 'slot-13-d4', startTs: roundTo15Min(now + 4 * DAY_MS + 6 * HOUR_MS), bookingId: null },
        { id: 'slot-13-d7', startTs: roundTo15Min(now + 6 * DAY_MS + 20 * HOUR_MS), bookingId: null },
      ],
    },
    {
      id: 'off-14',
      title: 'Probability & Bayes Theorem Intuition',
      mentorId: 'm6',
      category: 'Data & Math',
      level: 'Intermediate',
      durationMin: 30,
      cost: 2,
      ratings: [5, 4],
      slots: [
        { id: 'slot-14-d1', startTs: roundTo15Min(now + 1 * DAY_MS + 12 * HOUR_MS), bookingId: null },
        { id: 'slot-14-d5', startTs: roundTo15Min(now + 5 * DAY_MS + 6 * HOUR_MS), bookingId: null },
      ],
    },
  ];

  // Two past-start bookings with matching ledger deductions so balances reconcile
  const bookings = [
    {
      id: 'SS-104A2',
      offerId: 'off-1',
      slotId: 'slot-1-past',
      learnerId: 'm1',
      mentorId: 'm2',
      offerTitle: 'React Hooks & State Architecture',
      category: 'Programming',
      durationMin: 60,
      cost: 3,
      startTs: pastSlot1Start,
      status: 'Booked',
      createdTs: now - 6 * HOUR_MS,
      completedTs: null,
      cancelledTs: null,
      ratedStars: null,
    },
    {
      id: 'SS-208B4',
      offerId: 'off-5',
      slotId: 'slot-5-past',
      learnerId: 'm3',
      mentorId: 'm1',
      offerTitle: 'SQL Query Tuning & Indexing',
      category: 'Programming',
      durationMin: 30,
      cost: 3,
      startTs: pastSlot2Start,
      status: 'Booked',
      createdTs: now - 5 * HOUR_MS,
      completedTs: null,
      cancelledTs: null,
      ratedStars: null,
    },
  ];

  const ledger = [
    {
      id: 'led-seed-1',
      memberId: 'm1',
      type: 'booking',
      amount: -3,
      ts: now - 6 * HOUR_MS,
      bookingId: 'SS-104A2',
      offerTitle: 'React Hooks & State Architecture',
    },
    {
      id: 'led-seed-2',
      memberId: 'm3',
      type: 'booking',
      amount: -3,
      ts: now - 5 * HOUR_MS,
      bookingId: 'SS-208B4',
      offerTitle: 'SQL Query Tuning & Indexing',
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    activeMemberId: 'm1',
    members,
    offers,
    bookings,
    ledger,
  };
}
