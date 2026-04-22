import Link from 'next/link';
import { cineBg } from '@/lib/cineBg';

/**
 * Full-bleed cinematic section. Image + bleed-to-black at top and
 * bottom, overlay for text legibility, centered content.
 */
export default function CineSection({
  image,
  overlay = 'normal',
  eyebrow, heading, body,
  cta = [],
  align = 'center',
  height = 'screen',
  bleed  = true,
  children
}) {
  const classes = ['cine'];
  if (height === 'tall')   classes.push('cine--tall');
  if (height === 'medium') classes.push('cine--medium');
  if (align  === 'left')   classes.push('cine--left');
  if (align  === 'right')  classes.push('cine--right');

  const style = image
    ? { backgroundImage: cineBg(image, { overlay, bleed }) }
    : undefined;

  return (
    <section className={classes.join(' ')} style={style}>
      <div className="cine__inner">
        {eyebrow ? <div className="cine__eyebrow">{eyebrow}</div> : null}
        {heading ? <h2 className="cine__heading">{heading}</h2>   : null}
        {body    ? <p  className="cine__body">{body}</p>          : null}
        {children}
        {cta.length > 0 ? (
          <div className="cine__cta-row">
            {cta.map((c, i) => (
              <Link key={i} href={c.href} className="btn btn--ghost">{c.label}</Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
