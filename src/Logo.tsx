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

/** Header lockup: mark + wordmark. The accessible name is plain text so screen readers say "Drill Plan". */
export function LogoLockup() {
  return <span className="logo" role="img" aria-label="Drill Plan"><LogoMark height={28} /><Wordmark height={13} /></span>;
}

/** Large stacked logo for the welcome screen. */
export function LogoFull() {
  return <div className="logo-full" role="img" aria-label="Drill Plan"><LogoMark height={132} detail /><Wordmark height={20} /></div>;
}
