import { useState } from 'react';
import { useStore } from '../store.jsx';
import { getAverageRating, getOpenSlots } from '../engine.js';
import DotCost from '../components/DotCost.jsx';
import SlotPicker from '../components/SlotPicker.jsx';

export default function Marketplace() {
  const { state, activeMember, bookSlot } = useStore();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sortBy, setSortBy] = useState('cost-asc');
  const [pickerOfferId, setPickerOfferId] = useState(null);
  const [now] = useState(() => Date.now());

  const memberById = new Map(state.members.map((m) => [m.id, m]));
  const categories = Array.from(new Set(state.offers.map((o) => o.category))).sort();
  const levels = ['Beginner', 'Intermediate', 'Advanced'];

  const query = search.trim().toLowerCase();

  const filteredOffers = state.offers
    .filter((offer) => {
      const mentorName = (memberById.get(offer.mentorId)?.name || '').toLowerCase();
      const matchesQuery =
        !query ||
        offer.title.toLowerCase().includes(query) ||
        mentorName.includes(query);
      const matchesCategory = category === 'All' || offer.category === category;
      const matchesLevel = level === 'All' || offer.level === level;
      return matchesQuery && matchesCategory && matchesLevel;
    })
    .slice()
    .sort((a, b) => {
      if (sortBy === 'cost-asc') return a.cost - b.cost;
      if (sortBy === 'cost-desc') return b.cost - a.cost;
      if (sortBy === 'rating-desc') {
        const ra = getAverageRating(a) ?? -1;
        const rb = getAverageRating(b) ?? -1;
        return rb - ra;
      }
      return 0;
    });

  function clearFilters() {
    setSearch('');
    setCategory('All');
    setLevel('All');
    setSortBy('cost-asc');
  }

  const pickerOffer = pickerOfferId
    ? state.offers.find((o) => o.id === pickerOfferId) || null
    : null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <span className="field-label">
          Browsing as <strong>{activeMember.name}</strong>
        </span>
      </div>

      {/* Filter & Sort Controls */}
      <section className="filter-bar" aria-label="Filter and sort offers">
        <div className="filter-grid">
          <div className="field-stack">
            <label htmlFor="market-search" className="field-label">
              Search title or mentor
            </label>
            <input
              id="market-search"
              type="search"
              className="text-input"
              placeholder="e.g. React or Maya"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="field-stack">
            <label htmlFor="market-category" className="field-label">
              Category
            </label>
            <select
              id="market-category"
              className="select-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="All">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field-stack">
            <label htmlFor="market-level" className="field-label">
              Level
            </label>
            <select
              id="market-level"
              className="select-input"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="All">All levels</option>
              {levels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="field-stack">
            <label htmlFor="market-sort" className="field-label">
              Sort by
            </label>
            <select
              id="market-sort"
              className="select-input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="cost-asc">Cost: low to high</option>
              <option value="cost-desc">Cost: high to low</option>
              <option value="rating-desc">Rating: high to low</option>
            </select>
          </div>
        </div>

        <div className="filter-meta">
          <span>
            Showing <strong className="mono">{filteredOffers.length}</strong> of{' '}
            <span className="mono">{state.offers.length}</span> offers
          </span>
          <button type="button" className="btn btn-sm" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      </section>

      {/* Offers Grid */}
      {filteredOffers.length === 0 ? (
        <div className="empty-state">
          <h3>No offers match your filters</h3>
          <p>Try clearing your search or choosing another category or level.</p>
          <button type="button" className="btn btn-primary" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <section className="offers-grid" aria-label="Skill offers">
          {filteredOffers.map((offer) => {
            const mentorName = memberById.get(offer.mentorId)?.name || 'Member';
            const avgRating = getAverageRating(offer);
            const openSlots = getOpenSlots(offer, now);
            const isOwnOffer = offer.mentorId === activeMember.id;
            const isFullyBooked = openSlots.length === 0;

            return (
              <article key={offer.id} className="index-card">
                <span className="index-card-tab">{offer.category}</span>

                <h2 className="offer-title">{offer.title}</h2>
                <div className="offer-mentor">with {mentorName}</div>

                <div className="offer-meta-row">
                  <span className="badge">{offer.level}</span>
                  <span className="mono" style={{ fontSize: '0.85rem' }}>
                    {offer.durationMin} min
                  </span>
                  <DotCost cost={offer.cost} />
                </div>

                <div className="offer-meta-row">
                  <span className="offer-rating">
                    {avgRating === null ? (
                      'No ratings yet'
                    ) : (
                      <>
                        Rating: <strong className="mono">{avgRating}</strong>{' '}
                        <span className="mono">({offer.ratings.length})</span>
                      </>
                    )}
                  </span>
                  {isFullyBooked ? (
                    <span className="badge badge-fully-booked">Fully Booked</span>
                  ) : (
                    <span className="mono" style={{ fontSize: '0.84rem' }}>
                      {openSlots.length} {openSlots.length === 1 ? 'open slot' : 'open slots'}
                    </span>
                  )}
                </div>

                <div className="card-footer">
                  {isOwnOffer ? (
                    <button
                      type="button"
                      className="btn btn-outline-own btn-sm"
                      onClick={() => bookSlot(offer.id, offer.slots[0]?.id)}
                    >
                      Your offer
                    </button>
                  ) : isFullyBooked ? (
                    <button type="button" className="btn btn-sm" disabled>
                      Fully Booked
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setPickerOfferId(offer.id)}
                    >
                      Choose slot
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {pickerOffer && (
        <SlotPicker
          offer={pickerOffer}
          mentorName={memberById.get(pickerOffer.mentorId)?.name || 'Member'}
          onClose={() => setPickerOfferId(null)}
        />
      )}
    </div>
  );
}
