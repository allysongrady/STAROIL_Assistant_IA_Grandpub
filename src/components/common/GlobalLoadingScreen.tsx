// Écran de chargement global (plein écran, centré).
//
// Affiché à l'ouverture / actualisation de l'application, le temps de la
// réhydratation du store d'authentification et du premier rendu du routeur.
// Disparaît dès que l'application est prête.
import { ConvergingDotsLoader } from './ConvergingDotsLoader'

export function GlobalLoadingScreen() {
  return (
    <div
      className="fixed inset-0 z-[1000] bg-background flex items-center justify-center"
      role="status"
      aria-label="Chargement"
    >
      <div className="flex flex-col items-center gap-3">
        <ConvergingDotsLoader />
        <span className="text-muted-foreground text-sm">Chargement…</span>
      </div>
    </div>
  )
}
