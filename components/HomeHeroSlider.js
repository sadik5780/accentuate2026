'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cineBg } from '@/lib/cineBg';

/**
 * Homepage hero — full-bleed image slider with crossfading slides and
 * static "Welcome" + CTAs overlay. The bleed-to-black gradient is baked
 * into each slide's background via cineBg, so the transition to the
 * next section stays seamless no matter which slide is showing.
 */
export default function HomeHeroSlider({
  images,
  interval = 5500,
  ctas = []
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || images.length < 2) return;
    const id = setInterval(
      () => setActive(i => (i + 1) % images.length),
      interval
    );
    return () => clearInterval(id);
  }, [images.length, interval, paused]);

  return (
    <section
      className="hero-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}>

      {images.map((src, i) => (
        <div
          key={src}
          className={`hero-slider__slide${i === active ? ' is-active' : ''}`}
          style={{ backgroundImage: cineBg(src, { overlay: 'normal' }) }}
          aria-hidden={i !== active}
        />
      ))}

      <div className="hero-slider__content">
        <div className="home-hero-script">Welcome</div>
        <div className="home-hero-hairline" />
        {ctas.length > 0 ? (
          <div className="cine__cta-row">
            {ctas.map(c => (
              <Link key={c.href} href={c.href} className="btn btn--ghost">
                {c.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="hero-slider__dots" role="tablist" aria-label="Hero slides">
          {images.map((_, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === active}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setActive(i)}
              className={`hero-slider__dot${i === active ? ' is-active' : ''}`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
