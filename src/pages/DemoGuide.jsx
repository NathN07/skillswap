import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';

export default function DemoGuide() {
  const { state, setActiveMember, isGoogleSignedIn, signInWithGoogle } = useStore();
  const navigate = useNavigate();
  const [checked, setChecked] = useState({});

  const memberName = (id) => state.members.find((m) => m.id === id)?.name || id;
  const offerTitle = (id) => state.offers.find((o) => o.id === id)?.title || id;
  const selfMember = state.members.find((m) => m.isSelf);

  const off1 = offerTitle('off-1'); // React Hooks & State Architecture (cost 3, mentor m2)
  const off2 = offerTitle('off-2'); // Editorial Typography & Grid Systems (mentor m4)
  const off4 = offerTitle('off-4'); // Fingerstyle Acoustic Guitar Basics (cost 3, mentor m3)
  const off12 = offerTitle('off-12'); // Systems Debugging in Linux & C (cost 5, mentor m1)
  const off11 = offerTitle('off-11'); // Podcast Mixing & Vocal EQ (cost 4, mentor m3)

  const seedPast1 = state.bookings.find((b) => b.id === 'SS-104A2');
  const seedPast2 = state.bookings.find((b) => b.id === 'SS-208B4');

  const scenarios = [
    {
      id: 's0',
      scenario: '0. Sign in with Google to get your own member',
      memberDisplay: selfMember ? `You: ${selfMember.name}` : 'Your Google account',
      target: 'Your personal 10-credit wallet & punch card',
      action: 'Click "Sign in with Google" in the sidebar or top bar',
      expected: 'Signed-in users get 10 starting credits and their own wallet.',
      isGoogleRow: true,
    },
    {
      id: 's1',
      scenario: '1. Book with 10 credits gives balance 7',
      memberId: 'm2',
      target: `${off4} (cost 3)`,
      action: 'Marketplace -> Choose slot -> Confirm booking',
      expected: 'Booking ticket created; balance drops from 10 to 7.',
      route: '/marketplace',
    },
    {
      id: 's2',
      scenario: '2. Block booking with insufficient credits',
      memberId: 'm4',
      target: `${off12} (5) + ${off11} (4), then ${off4} (3)`,
      action: 'Marketplace -> book cost 5 & 4, then try cost 3',
      expected: 'Error: "Insufficient credits..." in modal and toast.',
      route: '/marketplace',
    },
    {
      id: 's3',
      scenario: '3. Block booking your own offer',
      memberId: 'm2',
      target: off1,
      action: 'Marketplace -> click "Your offer" button',
      expected: 'Error toast: "You cannot book your own offer."',
      route: '/marketplace',
    },
    {
      id: 's4',
      scenario: '4. Block booking an already taken slot',
      memberId: 'm4',
      target: `${off1} (any booked slot)`,
      action: 'Marketplace -> Choose slot -> select a Taken slot -> Confirm',
      expected: 'Error: "This time slot is already taken."',
      route: '/marketplace',
    },
    {
      id: 's5',
      scenario: '5. Block 4th active booking',
      memberId: 'm5',
      target: 'Any 4 non-overlapping offers (cost <= 2 each)',
      action: 'Marketplace -> book 3 slots, then try booking a 4th',
      expected: 'Error: "You already have 3 active bookings..."',
      route: '/marketplace',
    },
    {
      id: 's6',
      scenario: '6. Block overlapping session booking',
      memberId: 'm5',
      target: `${off1} (~1h slot) then ${off2} (~1h15m slot)`,
      action: 'Marketplace -> book ~1h slot on first offer, then ~1h slot on second',
      expected: 'Error: "This slot overlaps with your booked session..."',
      route: '/marketplace',
    },
    {
      id: 's7',
      scenario: '7. Cancel at >= 2h (5h) gives full refund',
      memberId: 'm5',
      target: `${off1} (~5h slot, cost 3)`,
      action: 'Book ~5h slot -> My Sessions -> Cancel session -> Confirm',
      expected: 'Preview & toast show full refund of 3 credits.',
      route: '/marketplace',
    },
    {
      id: 's8',
      scenario: '8. Cancel at < 2h (1h) with cost 3 gives refund of 1',
      memberId: 'm5',
      target: `${off1} (~1h slot, cost 3)`,
      action: 'Book ~1h slot -> My Sessions -> Cancel session -> Confirm',
      expected: 'Preview & toast show 50% refund of 1 credit.',
      route: '/marketplace',
    },
    {
      id: 's9',
      scenario: '9. Block cancelling a Completed session',
      memberId: 'm1',
      target: seedPast1 ? `${seedPast1.offerTitle} (${seedPast1.id})` : off1,
      action: 'First have mentor m2 complete it, then My Sessions -> Cancel session',
      expected: 'Error toast: "Cannot cancel a booking with status \\"Completed\\"."',
      route: '/sessions',
    },
    {
      id: 's10',
      scenario: '10. Block completing a booking before start time',
      memberId: 'm2',
      target: `${off1} (any future Booked session)`,
      action: 'Mentor Desk -> Bookings on my offers -> Mark completed',
      expected: 'Error toast: "Cannot mark a session completed before its scheduled start time."',
      route: '/mentor',
    },
    {
      id: 's11',
      scenario: '11. Complete after start time credits the mentor',
      memberId: 'm1',
      target: seedPast2 ? `${seedPast2.offerTitle} (${seedPast2.id})` : 'Past-start booking',
      action: 'Mentor Desk -> Bookings on my offers -> Mark completed',
      expected: 'Status becomes Completed; mentor balance increases by 3.',
      route: '/mentor',
    },
    {
      id: 's12',
      scenario: '12. Block rating a Completed session twice',
      memberId: 'm1',
      target: 'Any Completed session in My Sessions',
      action: 'My Sessions -> Submit rating -> click "Rate again"',
      expected: 'Error toast: "You have already rated this session."',
      route: '/sessions',
    },
    {
      id: 's13',
      scenario: '13. Reject creating an offer with no valid future slot',
      memberId: 'm1',
      target: 'Create an offer form',
      action: 'Mentor Desk -> remove all slots (or use past time) -> Publish offer',
      expected: 'Inline & toast error: "Please provide at least one valid future time slot."',
      route: '/mentor',
    },
    {
      id: 's14',
      scenario: '14. Ledger reconciliation across all members',
      memberId: 'm1',
      target: 'Passbook & Ledger check badge',
      action: 'Wallet -> inspect reconciliation line and "Ledger check" badge',
      expected: '10 + (ledger sum) = balance, and Ledger check shows green check.',
      route: '/wallet',
    },
  ];

  function toggleRow(id) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleSwitch(memberId, route) {
    setActiveMember(memberId);
    navigate(route);
  }

  const completedCount = Object.values(checked).filter(Boolean).length;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Demo guide</h1>
        <span className="mono" style={{ fontSize: '0.88rem' }}>
          {completedCount} / {scenarios.length} checked
        </span>
      </div>

      <article className="index-card" style={{ transform: 'none' }}>
        <span className="index-card-tab">14 self-test scenarios</span>
        <div className="card-header">
          <p style={{ margin: 0 }}>
            Use this checklist to walk through every SkillSwap rule. Checkbox state is local to this session.
          </p>
        </div>

        <table className="passbook-table">
          <thead>
            <tr>
              <th>Done</th>
              <th>Scenario</th>
              <th>Demo member</th>
              <th>Offer / session</th>
              <th>Where to click</th>
              <th>Expected result</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map((row) => (
              <tr key={row.id}>
                <td data-label="Done">
                  <input
                    id={`check-${row.id}`}
                    type="checkbox"
                    aria-label={`Mark ${row.scenario} complete`}
                    checked={Boolean(checked[row.id])}
                    onChange={() => toggleRow(row.id)}
                    style={{ width: '20px', height: '20px', accentColor: '#1F5C4D', cursor: 'pointer' }}
                  />
                </td>
                <td data-label="Scenario">
                  <label htmlFor={`check-${row.id}`} style={{ fontWeight: 600, cursor: 'pointer' }}>
                    {row.scenario}
                  </label>
                </td>
                <td data-label="Demo member">
                  {row.memberDisplay || memberName(row.memberId)}
                </td>
                <td data-label="Offer / session">{row.target}</td>
                <td data-label="Where to click">{row.action}</td>
                <td data-label="Expected result">{row.expected}</td>
                <td data-label="Action">
                  {row.isGoogleRow ? (
                    isGoogleSignedIn && selfMember ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleSwitch(selfMember.id, '/wallet')}
                      >
                        Switch to this member
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={signInWithGoogle}
                      >
                        Sign in with Google
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSwitch(row.memberId, row.route)}
                    >
                      Switch to this member
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </div>
  );
}
