// Utility component — no <section>, should be filtered out
const Tape = ({ rotate }) => (
  <div className="tape" style={{ transform: `rotate(${rotate}deg)` }} />
);

const HavenHero = ({ onShopClick }) => {
  const books = ['ROMANCE', 'MYSTERY', 'FANTASY'];
  return (
    <section>
      <span className="eyebrow">A cozy surprise</span>
      <h1 style={{ fontSize: 88, lineHeight: 1.0 }}>Go on a <em>blind date</em> with a book.</h1>
      <p style={{ fontSize: 19, color: 'var(--ink-soft)' }}>Choose your genre, pick your vibe.</p>
      <img src="assets/haven-mark.png" alt="Brand logo" />
      <button onClick={onShopClick}>Go on a Blind Date</button>
      {books.map((b, i) => <div key={i}>{b}</div>)}
    </section>
  );
};

const HavenProcess = () => {
  const steps = [
    { number: '01', title: 'Choose your genre', body: 'Romance? Mystery? Tell us your vibe.', tape_color: 'sage', card_rotation: -0.8, sticker: 'leaf', sticker_rotate: -8 },
    { number: '02', title: 'Choose your date', body: 'Original or Deluxe — pick how special.', tape_color: 'rose', card_rotation: 0.6, sticker: 'heart', sticker_rotate: 8 },
    { number: '03', title: 'Unwrap your surprise', body: 'A wrapped book arrives at your door.', tape_color: 'butter', card_rotation: 0.4, sticker: 'gift', sticker_rotate: -8 },
  ];
  return (
    <section style={{ padding: '90px 0', background: 'rgba(217,200,166,0.25)' }}>
      <span className="eyebrow">How it works · 03 Steps</span>
      <h2 style={{ fontSize: 64, marginTop: 16 }}>Simple. Surprising. So <em>much</em> more fun.</h2>
      <p style={{ fontSize: 18, color: 'var(--ink-soft)' }}>Blind Date with a Book takes the pressure off choosing what to read next.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 32 }}>
        {steps.map(s => (
          <article key={s.number}>
            <Sticker kind={s.sticker} size={48} />
            <h3 style={{ fontSize: 28, marginBottom: 12 }}>{s.title}</h3>
            <p>{s.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
