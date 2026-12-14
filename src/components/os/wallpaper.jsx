/**
 * Desktop-only wallpaper (an original CSS bloom, see .desktop-bg). Phones
 * keep the flat Material surface from the body.
 */
export function Wallpaper() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10 select-none">
      <div className="desktop-bg hidden size-full lg:block" />
    </div>
  );
}
