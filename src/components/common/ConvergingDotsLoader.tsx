export function ConvergingDotsLoader() {
  return (
    <div
      role="status"
      aria-label="Chargement"
      className="converging-dots-loader"
    >
      <span className="converging-dots-loader-dot converging-dots-loader-dot-top" />
      <span className="converging-dots-loader-dot converging-dots-loader-dot-right" />
      <span className="converging-dots-loader-dot converging-dots-loader-dot-bottom" />
      <span className="converging-dots-loader-dot converging-dots-loader-dot-left" />
      <span className="sr-only">Chargement</span>
    </div>
  )
}
