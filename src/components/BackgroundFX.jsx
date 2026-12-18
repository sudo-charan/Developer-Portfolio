/** Static, layered atmosphere; no pointer tracking, random particles or perpetual animations. */
export default function BackgroundFX() {
  return (
    <div className="portfolio-hero-bg" aria-hidden="true">
      <div className="portfolio-hero-grid" />
      <div className="portfolio-hero-orbit" />
    </div>
  )
}
