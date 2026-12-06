export function BrandLogo({
  href,
  ariaLabel,
}: {
  href: string;
  ariaLabel: string;
}) {
  return (
    <a className="logo nav-image-logo" href={href} aria-label={ariaLabel}>
      <img
        src="assets/adrover-nav-logo.png"
        alt=""
        width="2161"
        height="406"
      />
    </a>
  );
}
