'use client';

import { useEffect, useState } from 'react';

const slides = [
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?q=80&w=1600',
  'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?q=80&w=1600',
  'https://images.unsplash.com/photo-1514512364185-4c2b1613c2ab?q=80&w=1600',
  'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=1600'
];

export default function HomeSlider({ images = slides, interval = 5000 }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI(v => (v + 1) % images.length), interval);
    return () => clearInterval(id);
  }, [images.length, interval]);

  return (
    <div className="relative w-full h-[70vh] lg:h-screen overflow-hidden">
      {images.map((src, idx) => (
        <div
          key={src}
          className={`absolute inset-0 transition-opacity duration-[1200ms] ${idx === i ? 'opacity-100' : 'opacity-0'}`}
          style={{
            backgroundImage: `url(${src})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        />
      ))}
      <div className="absolute inset-x-0 bottom-6 flex justify-center gap-2">
        {images.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setI(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-10 bg-bone' : 'w-4 bg-bone/50'}`}
          />
        ))}
      </div>
    </div>
  );
}
