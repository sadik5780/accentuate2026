'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const PRIMARY = [
  { href: '/menu',          label: 'Menu' },
  { href: '/philosophy',    label: 'Philosophy' },
  { href: '/reservation',   label: 'Book a Table' },
  { href: '/academy',       label: 'Academy' },
  { href: '/recipe',        label: 'Recipe of the Month' },
  { href: '/shop',          label: 'Shop' },
  { href: '/gift-voucher',  label: 'Gift Voucher' },
  { href: '/outdoor',       label: 'Outdoor Events' },
  { href: '/adhd-creamery', label: 'ADHD Creamery' },
  { href: '/careers',       label: 'Careers' }
];

const LEGAL = [
  { href: '/terms',  label: 'Terms & Conditions' },
  { href: '/refund', label: 'Refund & Cancellation' }
];

export default function Nav() {
  const pathname = usePathname() || '/';
  const isHome   = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen]         = useState(false);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const classes = ['nav'];
  if (isHome) classes.push('nav--overlay');
  if (isHome && scrolled) classes.push('is-scrolled');

  return (
    <>
      <header className={classes.join(' ')}>
        <div className="nav__bar">
          <button
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className="nav__hamburger">
            <span /><span /><span />
          </button>

          <Link href="/" className="nav__brand">
            <span className="nav__brand-name">
              {process.env.NEXT_PUBLIC_BRAND_NAME || 'Accentuate'}
            </span>
            <span className="nav__brand-sub">Private Dining</span>
          </Link>

          <span className="nav__spacer" aria-hidden="true" />
        </div>
      </header>

      {open ? <MenuOverlay onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function MenuOverlay({ onClose }) {
  return (
    <div className="nav-overlay">
      <div className="nav-overlay__bar">
        <button onClick={onClose} className="nav-overlay__close" aria-label="Close menu">
          ✕ Close
        </button>
        <span className="nav-overlay__brand">
          {process.env.NEXT_PUBLIC_BRAND_NAME || 'Accentuate'}
        </span>
        <span className="nav__spacer" />
      </div>

      <nav className="nav-overlay__list">
        <ul>
          {PRIMARY.map(l => (
            <li key={l.href} className="nav-overlay__item">
              <Link href={l.href} onClick={onClose} className="nav-overlay__link">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <ul className="nav-overlay__legal">
          {LEGAL.map(l => (
            <li key={l.href}>
              <Link href={l.href} onClick={onClose} className="nav-overlay__legal-link">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
