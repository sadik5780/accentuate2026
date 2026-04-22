import Link from 'next/link';
import CineSection from '@/components/CineSection';
import HomeHeroSlider from '@/components/HomeHeroSlider';
import { cineBg } from '@/lib/cineBg';

export const metadata = { title: 'Home' };
export const revalidate = 60;

const IMG = {
  portrait: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?q=80&w=1800&sat=-100',
  mountain: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1800',
  entrance: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=1800',
  bowl:     'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?q=80&w=1800',
  plating:  'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?q=80&w=1800',
  building: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?q=80&w=1800',
  manor:    'https://images.unsplash.com/photo-1515095182909-cbfbfedc3e8f?q=80&w=1800',
  valley:   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?q=80&w=1800'
};

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?q=80&w=1800', // team on stairs
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=1800', // candlelit interior
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1800', // intimate table
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?q=80&w=1800', // fine dining plate
  'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1800'  // wine & details
];

const HERO_CTAS = [
  { href: '/philosophy',   label: 'Explore Accentuate' },
  { href: '/reservation',  label: 'Book a Table' },
  { href: '/gift-voucher', label: 'Gift Card' }
];

export default function Home() {
  return (
    <>
      {/* 1. Hero — slider */}
      <HomeHeroSlider images={HERO_IMAGES} ctas={HERO_CTAS} />


      {/* 2. Chef portrait / quote */}
      <section className="home-chef" style={{ backgroundImage: cineBg(IMG.portrait, { overlay: 'strong' }) }}>
        <div className="home-chef__grid">
          <div />
          <div>
            <p className="home-chef__quote">
              "I want to inspire the world with the spark of ethical cuisine,
              in order to change the way we eat, collaborate and live."
            </p>
            <div className="home-chef__signature">Chef Norbert</div>
            <div className="cine__cta-row" style={{ justifyContent: 'flex-start', marginTop: '2rem' }}>
              <Link href="/reservation" className="btn btn--ghost">Book a Table</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Philosophy — mountain */}
      <CineSection
        image={IMG.mountain}
        heading={<>How can mountain cuisine<br />contribute to the growth of the entire planet?</>}
        cta={[{ href: '/philosophy', label: 'Discover my Philosophy' }]}>
        <div style={{ marginTop: '3rem' }}>
          <div className="cine__eyebrow">Cook the Mountain</div>
          <div className="cine__heading" style={{ fontSize: '2.25rem' }}>Book a Dinner</div>
          <div className="cine__cta-row">
            <Link href="/reservation" className="btn btn--ghost">Reserve</Link>
          </div>
        </div>
      </CineSection>

      {/* 4. Experience */}
      <CineSection
        image={IMG.entrance}
        overlay="strong"
        eyebrow="Your multisensory experience"
        heading="starts here"
        cta={[
          { href: '/menu',        label: 'Find out More' },
          { href: '/reservation', label: 'Book a Table' }
        ]} />

      {/* 5. Crafted */}
      <section className="home-crafted" style={{ backgroundImage: cineBg(IMG.bowl, { overlay: 'normal' }) }}>
        <div>
          <div className="home-crafted__hairline" />
          <div className="home-crafted__script">Crafted with intention</div>
        </div>
      </section>

      {/* 6. Gift experience */}
      <CineSection
        image={IMG.plating}
        overlay="strong"
        eyebrow="Give a unique experience"
        heading={<>Discover the purest essence<br />of "Cook the Mountain"</>}
        cta={[{ href: '/gift-voucher', label: 'Gift Card' }]}
        height="tall" />

      {/* 7. Our Story */}
      <CineSection
        image={IMG.building}
        heading="Lanificio · Our Story"
        body="A century-old building. A new home for a considered kitchen."
        cta={[{ href: '/philosophy', label: 'Discover our Story' }]}
        height="tall" />

      {/* 8. The Manor */}
      <CineSection
        image={IMG.manor}
        overlay="strong"
        eyebrow="The journey continues"
        heading="Ansitz Heufler"
        body="The historic Ansitz Heufler in Oberrasen, Anthola Valley, built in 1580 by the Heufler von Rasen family, is now part of the family and offers a truly unique experience for an unforgettable stay."
        cta={[{ href: '/academy', label: 'Discover Ansitz Heufler' }]}
        height="tall" />

      {/* 9. Partner hotels */}
      <CineSection
        image={IMG.valley}
        eyebrow="Official Partner Hotels"
        body="Our partner hotels share our values of quality, authenticity, and respect for the territory. Contact them to secure a unique and unforgettable experience."
        cta={[{ href: '/outdoor', label: 'Find out More' }]}
        height="tall" />
    </>
  );
}
