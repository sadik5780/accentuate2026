/**
 * Build the `backgroundImage` value for a cinematic section.
 *
 * Composites, from top (drawn last, on top) to bottom (drawn first):
 *   1. A uniform dark tint for text legibility         (overlay)
 *   2. A top+bottom fade-to-black gradient             (bleed)
 *   3. The underlying image
 *
 * This is NOT a pseudo-element — it's baked into the background stack,
 * so it composes cleanly with the image and never fights for z-index.
 *
 * Usage:
 *   style={{
 *     backgroundImage: cineBg(url),
 *     backgroundSize: 'cover',
 *     backgroundPosition: 'center'
 *   }}
 */
export function cineBg(image, { overlay = 'normal', bleed = true } = {}) {
  const overlayAlpha = { none: 0, soft: 0.25, normal: 0.35, strong: 0.5 }[overlay] ?? 0.35;

  const layers = [];

  if (overlayAlpha > 0) {
    layers.push(
      `linear-gradient(rgba(17,17,17,${overlayAlpha}), rgba(17,17,17,${overlayAlpha}))`
    );
  }

  if (bleed) {
    // Top 14% fades in from pure black, middle is clean, bottom 35% fades out to pure black.
    layers.push(
      'linear-gradient(to bottom, ' +
        'rgba(17,17,17,1) 0%, ' +
        'rgba(17,17,17,0) 14%, ' +
        'rgba(17,17,17,0) 65%, ' +
        'rgba(17,17,17,1) 100%)'
    );
  }

  layers.push(`url(${image})`);
  return layers.join(', ');
}
