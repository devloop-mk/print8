const TITLE_MIN_PX = 11;
const SPEC_MIN_PX = 10;

function shrinkToFit(el: HTMLElement, minPx: number) {
  // Page-flip keeps inactive leaves hidden; skip them so we never clear inline sizes.
  if (el.clientHeight <= 0) return;

  const fits = () => el.scrollHeight <= el.clientHeight + 0.75;
  if (fits()) return;

  let size = parseFloat(getComputedStyle(el).fontSize);
  if (!Number.isFinite(size)) return;

  while (size > minPx && !fits()) {
    size -= 0.35;
    el.style.fontSize = `${size}px`;
  }
}

/** Only leaves that are actually painted (avoids refitting the whole book each turn). */
function visibleFlipPageRoots(host: ParentNode): ParentNode[] {
  if (!(host instanceof HTMLElement)) return [host];
  const items = Array.from(
    host.querySelectorAll<HTMLElement>('.stf__item'),
  ).filter((item) => item.clientHeight > 0 && item.clientWidth > 0);
  return items.length > 0 ? items : [host];
}

export function fitPromoProductText(root: ParentNode) {
  for (const scope of visibleFlipPageRoots(root)) {
    scope
      .querySelectorAll<HTMLElement>('.promo-product-title')
      .forEach((el) => shrinkToFit(el, TITLE_MIN_PX));
    scope
      .querySelectorAll<HTMLElement>('.promo-product-specs')
      .forEach((el) => shrinkToFit(el, SPEC_MIN_PX));
  }
}
