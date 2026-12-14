import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { STARTING_CREDITS } from '../seed.js';
import { assertLedgerReconciles, getBalance } from '../engine.js';
import PunchCard from '../components/PunchCard.jsx';

function formatDateTime(ts) {
  const d = new Date(ts);
  const datePart = d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

function formatTypeLabel(type) {
  if (type === 'booking') return 'Booking';
  if (type === 'refund') return 'Refund';
  if (type === 'earning') return 'Earning';
  return type;
}

function getTypeBadgeClass(type) {
  if (type === 'booking') return 'badge badge-booked';
  if (type === 'refund') return 'badge badge-cancelled';
  if (type === 'earning') return 'badge badge-completed';
  return 'badge';
}

function csvEscape(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function Wallet() {
  const { state, activeMember } = useStore();

  const derivedBalance = getBalance(state, activeMember.id);
  const memberEntriesChrono = state.ledger
    .filter((entry) => entry.memberId === activeMember.id)
    .slice()
    .sort((a, b) => a.ts - b.ts);

  const ledgerSum = memberEntriesChrono.reduce((sum, e) => sum + e.amount, 0);

  const rowsChrono = memberEntriesChrono.reduce((acc, entry) => {
    const prevBalance = acc.length > 0 ? acc[acc.length - 1].runningBalance : STARTING_CREDITS;
    acc.push({
      ...entry,
      runningBalance: prevBalance + entry.amount,
    });
    return acc;
  }, []);

  const running =
    rowsChrono.length > 0 ? rowsChrono[rowsChrono.length - 1].runningBalance : STARTING_CREDITS;

  const rowsNewestFirst = rowsChrono.slice().reverse();

  let reconciles = false;
  try {
    assertLedgerReconciles(state);
    reconciles = running === derivedBalance;
  } catch {
    reconciles = false;
  }

  function handleExportCsv() {
    const header = ['Date', 'Type', 'Session', 'Booking ID', 'Amount', 'Running Balance'];
    const lines = [header.join(',')];
    for (const row of rowsNewestFirst) {
      lines.push(
        [
          csvEscape(new Date(row.ts).toISOString()),
          csvEscape(formatTypeLabel(row.type)),
          csvEscape(row.offerTitle),
          csvEscape(row.bookingId),
          csvEscape(row.amount > 0 ? `+${row.amount}` : `${row.amount}`),
          csvEscape(row.runningBalance),
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${activeMember.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const signedSum = ledgerSum >= 0 ? `+${ledgerSum}` : `${ledgerSum}`;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1 className="page-title">Wallet</h1>
          <span
            className={`ledger-check-badge${reconciles ? '' : ' ledger-check-badge--err'}`}
            title="All members' ledger entries and derived balances reconcile"
          >
            {reconciles ? (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            ) : (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            )}
            Ledger check
          </span>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={handleExportCsv}
          disabled={rowsNewestFirst.length === 0}
        >
          Export CSV
        </button>
      </div>

      <section className="wallet-top-grid" aria-label="Credit balance and reconciliation">
        <PunchCard memberName={activeMember.name} balance={derivedBalance} />

        <div className="card reconcile-card">
          <div>
            <h2 style={{ fontSize: '1.2rem' }}>Passbook balance</h2>
            <p style={{ marginBottom: '0.5rem' }}>
              Numeric balance:{' '}
              <strong className="mono" style={{ fontSize: '1.15rem' }}>
                {derivedBalance} credits
              </strong>
            </p>
          </div>

          <div className={`reconcile-line ${reconciles ? 'reconcile-ok' : 'reconcile-err'}`}>
            {reconciles ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            )}
            <span>
              {STARTING_CREDITS} starting + ({signedSum}) = {derivedBalance}
            </span>
          </div>
        </div>
      </section>

      <section className="passbook-card" aria-label="Transaction ledger">
        <div className="card-header">
          <h2 style={{ margin: 0 }}>Passbook ledger</h2>
          <span className="mono" style={{ fontSize: '0.85rem' }}>
            {rowsNewestFirst.length} {rowsNewestFirst.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {rowsNewestFirst.length === 0 ? (
          <div className="empty-state">
            <p>No transactions yet. Book your first session in the Marketplace.</p>
            <Link to="/marketplace" className="btn btn-primary">
              Browse marketplace
            </Link>
          </div>
        ) : (
          <table className="passbook-table">
            <thead>
              <tr>
                <th>Date &amp; time</th>
                <th>Type</th>
                <th>Session</th>
                <th>Booking ID</th>
                <th>Amount</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {rowsNewestFirst.map((row) => (
                <tr key={row.id}>
                  <td data-label="Date & time" className="mono">
                    {formatDateTime(row.ts)}
                  </td>
                  <td data-label="Type">
                    <span className={getTypeBadgeClass(row.type)}>
                      {formatTypeLabel(row.type)}
                    </span>
                  </td>
                  <td data-label="Session">{row.offerTitle}</td>
                  <td data-label="Booking ID">
                    <span className="stamp">{row.bookingId}</span>
                  </td>
                  <td
                    data-label="Amount"
                    className={row.amount < 0 ? 'amount-neg' : 'amount-pos'}
                  >
                    {row.amount > 0 ? `+${row.amount}` : row.amount}
                  </td>
                  <td data-label="Balance" className="mono">
                    {row.runningBalance}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
