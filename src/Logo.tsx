import {
  COMPACT_VIEWBOX, COMPACT_STEMS, COMPACT_STEM_W, COMPACT_LEAVES, COMPACT_HELMET, COMPACT_HELMET_TF,
  DETAIL_VIEWBOX, DETAIL_STEMS, DETAIL_STEM_W, DETAIL_LEAVES, DETAIL_HELMET, DETAIL_HELMET_TF,
  WORDMARK_PATH, WORDMARK_VIEWBOX,
} from './logoData';

/** Helmet-and-laurel mark. Colours come from --lg-olive / --lg-gold (set per theme in index.css). `detail` is the fuller laurel for big sizes. */
export function LogoMark({ height = 28, detail = false }: { height?: number; detail?: boolean }) {
  const vb = detail ? DETAIL_VIEWBOX : COMPACT_VIEWBOX, [, , w, h] = vb.split(' ').map(Number);
  return <svg className="lg-mark" viewBox={vb} height={height} width={Math.round(height * w / h * 10) / 10} aria-hidden="true" focusable="false">
    {(detail ? DETAIL_STEMS : COMPACT_STEMS).map((d, i) => <path key={i} className="lg-stem" d={d} strokeWidth={detail ? DETAIL_STEM_W : COMPACT_STEM_W} strokeLinecap="round" />)}
    <path className="lg-gold" d={detail ? DETAIL_LEAVES : COMPACT_LEAVES} />
    <path className="lg-olive" fillRule="evenodd" transform={detail ? DETAIL_HELMET_TF : COMPACT_HELMET_TF} d={detail ? DETAIL_HELMET : COMPACT_HELMET} />
  </svg>;
}

/** "DRILL PLAN" set in Cinzel Bold, converted to outlines (no web font needed, so the CSP stays tight). */
export function Wordmark({ height = 14 }: { height?: number }) {
  const [, , w, h] = WORDMARK_VIEWBOX.split(' ').map(Number);
  return <svg className="lg-word" viewBox={WORDMARK_VIEWBOX} height={height} width={Math.round(height * w / h * 10) / 10} aria-hidden="true" focusable="false"><path d={WORDMARK_PATH} /></svg>;
}

/** Spartan helmet on its own (no laurel), in the accent colour: the small brand mark of the minimal design. */
export function HelmetMark({ size = 22 }: { size?: number }) {
  return <svg className="helmet" viewBox="-12 -26 196 226" height={size} width={Math.round(size * 196 / 226 * 10) / 10} aria-hidden="true" focusable="false"><path fillRule="evenodd" d={COMPACT_HELMET} /></svg>;
}

/** Header lockup: small helmet + "Drill Plan" in the UI font. */
export function LogoLockup() {
  return <span className="logo"><HelmetMark size={22} /><span className="logo-name">Drill Plan</span></span>;
}

/** Welcome screen: a slightly bigger helmet and the name. */
export function LogoFull() {
  return <div className="logo-full"><HelmetMark size={56} /><span className="logo-name">Drill Plan</span></div>;
}
