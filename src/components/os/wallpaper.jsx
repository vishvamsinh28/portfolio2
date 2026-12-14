/**
 * Desktop-only wallpaper. Phones get the flat system colour from the body —
 * no image, exactly like an iPhone on the plain dark colour.
 */
export function Wallpaper() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10 select-none">
      <div className="desktop-bg hidden size-full lg:block" />
    </div>
  );
}
