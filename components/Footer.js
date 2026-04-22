import Link from 'next/link';
import LocationMap from '@/components/LocationMap';

export default function Footer() {
  const brand = process.env.NEXT_PUBLIC_BRAND_NAME || 'Accentuate';

  return (
    <footer className="footer">
      <div className="footer__grid">
        <div className="footer__map-wrap">
          <div className="footer__map">
            <LocationMap />
          </div>
        </div>

        <div className="footer__info">
          <div className="footer__brand-name">{brand}</div>
          <div className="footer__brand-sub">Norbert · Private Dining</div>

          <div className="footer__facts">
            <div>
              <div className="footer__facts-text">
                Walther von der Vogelweide Street, 17<br />
                39031 — Bruneau BZ
              </div>
              <div className="footer__facts-text" style={{ marginTop: '0.75rem' }}>
                T. +39 0474 646429
              </div>
            </div>

            <div>
              <div className="footer__hours-title">Opening Hours</div>
              <Row k="Wed – Fri" v="Dinner · 18:30 – 20:30" />
              <Row k="Saturday" v="Lunch · 12:00 – 13:30" sub="Dinner · 18:30 – 20:30" />
              <Row k="Sunday" v="Lunch · 12:00 – 13:30" />
              <Row k="Mon – Tue" v="Closed" />
              <p className="footer__caveat">
                For an unforgettable experience, we do not accommodate more than 30 people.
              </p>
            </div>
          </div>

          <div className="footer__emails">
            <a href={`mailto:info@${brand.toLowerCase()}.com`}>info@{brand.toLowerCase()}.com</a>
            <a href={`mailto:reservations@${brand.toLowerCase()}.com`}>reservations@{brand.toLowerCase()}.com</a>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <div className="footer__bottom-inner">
          <div className="footer__legal">
            <Link href="/terms">Privacy Policy</Link>
            <Link href="/refund">Refund & Cancellation</Link>
          </div>
          <div className="footer__socials">
            <Social label="Facebook" href="#" d="M22 12a10 10 0 1 0-11.6 9.9v-7H8v-3h2.4V9.4c0-2.4 1.4-3.8 3.6-3.8 1 0 2.1.2 2.1.2v2.3h-1.2c-1.2 0-1.5.7-1.5 1.5V12h2.6l-.4 3h-2.2v7A10 10 0 0 0 22 12z" />
            <Social label="Instagram" href="#" d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.3 2.2.5.6.2 1 .5 1.5 1s.8.9 1 1.5c.2.4.4 1 .5 2.2.1 1.2.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.3 1.8-.5 2.2-.2.6-.5 1-1 1.5s-.9.8-1.5 1c-.4.2-1 .4-2.2.5-1.2.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.3-2.2-.5-.6-.2-1-.5-1.5-1s-.8-.9-1-1.5c-.2-.4-.4-1-.5-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.3-1.8.5-2.2.2-.6.5-1 1-1.5s.9-.8 1.5-1c.4-.2 1-.4 2.2-.5C8.4 2.2 8.8 2.2 12 2.2zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zm5.4-3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z" />
          </div>
          <div className="footer__copy">© {new Date().getFullYear()} {brand}</div>
        </div>
      </div>
    </footer>
  );
}

function Row({ k, v, sub }) {
  return (
    <div className="footer__hours-row">
      <span className="footer__hours-label">{k}</span>
      <span className="footer__hours-value">
        <div>{v}</div>
        {sub ? <div>{sub}</div> : null}
      </span>
    </div>
  );
}

function Social({ label, href, d }) {
  return (
    <a href={href} aria-label={label} target="_blank" rel="noreferrer">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d={d} /></svg>
    </a>
  );
}
