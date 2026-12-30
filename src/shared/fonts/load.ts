let loading: Promise<void> | null = null;

/**
 * Canvas text cannot wait for a font by itself, so games that draw text on a canvas await this first.
 * Gives up after a moment: a system font is better than no game.
 */
export function loadFonts(): Promise<void> {
  loading ??= (async () => {
    const faces = [400, 500, 700, 800].flatMap((weight) => [
      document.fonts.load(`${weight} 20px "Schibsted Grotesk"`),
      document.fonts.load(`${weight} 20px "Noto Sans TC Game"`, '關，！'),
    ]);
    for (const weight of [400, 500, 700]) faces.push(document.fonts.load(`${weight} 20px "Space Grotesk"`));
    const patience = new Promise((resolve) => setTimeout(resolve, 2500));
    await Promise.race([Promise.allSettled(faces), patience]);
  })();
  return loading;
}
