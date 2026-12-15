// Habillage flottant des cartes : champ de recherche, panneau de légende,
// dock d'outils et pile de zoom. Composants purement présentationnels :
// toute la logique cartographique reste dans StationMap.
//
// Ces briques sont pensées pour être réutilisées sur toutes les cartes du site
// (accueil, réseau, espace client) : mêmes surfaces, mêmes animations, même
// hiérarchie (recherche en haut à gauche, légende en haut à droite, outils en
// bas au centre, zoom en bas à droite).
//
// Langage visuel : surfaces blanches rectangulaires (rayon unique `rounded-lg`
// pour les conteneurs, `rounded-md` pour les contrôles imbriqués), aucune forme
// en pilule ou en cercle. L'état actif / principal est une tuile pleine de la
// couleur de marque.
import { useState } from 'react'
import {
  Check,
  ChevronDown,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

const SURFACE =
  'border border-border/70 bg-background/95 shadow-lg backdrop-blur-md supports-[backdrop-filter]:bg-background/85'

/** Contrôle carré standard (dock, zoom). */
const TILE = 'flex size-10 shrink-0 items-center justify-center rounded-md transition-colors'

export interface MapChromeProps {
  className?: string
}

/* -------------------------------------------------------------------------- */
/*  Recherche (haut-gauche)                                                    */
/* -------------------------------------------------------------------------- */

/** Champ de recherche flottant (haut-gauche). S'élargit au focus. */
export function MapSearchField({
  value,
  onChange,
  placeholder,
  label,
  clearLabel,
  resultCount,
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
  clearLabel: string
  resultCount?: number
  className?: string
}) {
  const [focused, setFocused] = useState(false)

  return (
    <div className={cn('map-chrome-in pointer-events-auto [--chrome-delay:60ms]', className)}>
      <div
        className={cn(
          'flex h-11 items-center gap-2 rounded-lg pr-1.5 pl-3 transition-[width,box-shadow,border-color] duration-300 ease-out',
          SURFACE,
          focused
            ? 'border-brand ring-brand/20 w-[min(22rem,calc(100vw-2rem))] ring-2'
            : 'w-[16rem]',
        )}
      >
        <Search
          className={cn(
            'size-4 shrink-0 transition-colors',
            focused ? 'text-brand' : 'text-muted-foreground',
          )}
          aria-hidden="true"
        />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          aria-label={label}
          className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {value !== '' && (
          <>
            {resultCount !== undefined && (
              <span
                key={resultCount}
                className="map-count-pop bg-accent text-brand shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums"
              >
                {resultCount}
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange('')}
              className={cn(
                'text-muted-foreground hover:bg-accent hover:text-foreground flex size-8 shrink-0 items-center justify-center rounded-md transition-colors',
                FOCUS_RING,
              )}
              aria-label={clearLabel}
              title={clearLabel}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Légende (haut-droite)                                                      */
/* -------------------------------------------------------------------------- */

export interface MapLegendItem {
  id: string
  label: string
  count: number
  /** Couleur CSS du repère (variable du thème ou couleur Tailwind). */
  color: string
  /** Couche visible ? (par défaut : oui). Utilisé avec `onItemToggle`. */
  checked?: boolean
}

/**
 * Panneau « Légende » repliable. Si `onItemToggle` est fourni, chaque ligne
 * devient une case à cocher qui affiche / masque la couche correspondante ;
 * sinon la ligne reste une simple pastille informative.
 */
export function MapLegendCard({
  title,
  items,
  open,
  onToggle,
  onItemToggle,
  className,
}: {
  title: string
  items: MapLegendItem[]
  open: boolean
  onToggle: () => void
  onItemToggle?: (id: string, checked: boolean) => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'map-chrome-in pointer-events-auto w-[14rem] overflow-hidden rounded-lg transition-[box-shadow] duration-300',
        '[--chrome-delay:120ms]',
        SURFACE,
        className,
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          'hover:bg-accent/60 flex w-full items-center justify-between gap-2 px-3 py-2 transition-colors',
          FOCUS_RING,
          'focus-visible:ring-offset-0 focus-visible:ring-inset',
        )}
      >
        <span className="text-muted-foreground text-[10px] font-bold tracking-[0.16em] uppercase">
          {title}
        </span>
        <ChevronDown
          className={cn(
            'text-muted-foreground size-3.5 transition-transform duration-300',
            open ? 'rotate-180' : 'rotate-0',
          )}
          aria-hidden="true"
        />
      </button>

      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <ul className="border-border/60 border-t p-1">
            {items.map((item) => {
              const checked = item.checked ?? true
              const rowClass =
                'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-xs'

              const content = (
                <>
                  {onItemToggle ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded-[4px] border-2 transition-colors',
                        'peer-focus-visible:ring-brand peer-focus-visible:ring-2 peer-focus-visible:ring-offset-1',
                      )}
                      style={{
                        borderColor: item.color,
                        backgroundColor: checked ? item.color : 'transparent',
                      }}
                    >
                      <Check
                        className={cn(
                          'size-3 text-white transition-opacity',
                          checked ? 'opacity-100' : 'opacity-0',
                        )}
                        strokeWidth={3}
                      />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-[3px]"
                      style={{ backgroundColor: item.color }}
                    />
                  )}
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate text-left font-medium transition-opacity',
                      !checked && 'opacity-50',
                    )}
                  >
                    {item.label}
                  </span>
                  <span
                    key={item.count}
                    className="map-count-pop text-muted-foreground font-bold tabular-nums"
                  >
                    {item.count}
                  </span>
                </>
              )

              return (
                <li key={item.id}>
                  {onItemToggle ? (
                    <label
                      className={cn(rowClass, 'hover:bg-accent/60 cursor-pointer transition-colors')}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => onItemToggle(item.id, event.target.checked)}
                        className="peer sr-only"
                      />
                      {content}
                    </label>
                  ) : (
                    <div className={rowClass}>{content}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Dock d'outils (bas-centre)                                                 */
/* -------------------------------------------------------------------------- */

export interface MapDockAction {
  id: string
  label: string
  icon: LucideIcon
  onClick: () => void
  /** Outil sélectionné / panneau ouvert : tuile pleine de la marque. */
  active?: boolean
  /** Action mise en avant sans être un état : tuile teintée de la marque. */
  primary?: boolean
}

function DockButton({ action }: { action: MapDockAction }) {
  const Icon = action.icon
  return (
    <button
      type="button"
      onClick={action.onClick}
      aria-label={action.label}
      aria-pressed={action.active}
      title={action.label}
      className={cn(
        TILE,
        'group relative',
        FOCUS_RING,
        action.active
          ? 'bg-brand text-brand-foreground shadow-sm'
          : action.primary
            ? 'bg-brand/10 text-brand hover:bg-brand/20'
            : 'text-foreground/80 hover:bg-accent hover:text-brand',
      )}
    >
      <Icon className="size-[18px]" aria-hidden="true" />
      <span
        aria-hidden="true"
        className="bg-foreground text-background pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap opacity-0 shadow-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
      >
        {action.label}
      </span>
    </button>
  )
}

/**
 * Dock d'outils flottant (bas-centre). `actions` = outils de dessin / mesure,
 * `tail` = actions de vue (calques, fond de carte, plein écran), séparées par
 * un filet vertical.
 */
export function MapActionDock({
  actions,
  tail = [],
  label,
  className,
}: {
  actions: MapDockAction[]
  tail?: MapDockAction[]
  label: string
  className?: string
}) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      className={cn(
        'map-chrome-in pointer-events-auto flex items-center gap-1 rounded-lg p-1.5',
        SURFACE,
        '[--chrome-delay:220ms]',
        className,
      )}
    >
      {actions.map((action) => (
        <DockButton key={action.id} action={action} />
      ))}
      {tail.length > 0 && <span aria-hidden="true" className="bg-border mx-1 h-6 w-px" />}
      {tail.map((action) => (
        <DockButton key={action.id} action={action} />
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Contrôles de vue (bas-droite)                                              */
/* -------------------------------------------------------------------------- */

/** Tuile blanche carrée, intégrée à un groupe (pas de rayon propre). */
const CONTROL_TILE = cn(
  'text-foreground/80 hover:bg-accent hover:text-brand active:bg-accent/70 flex size-11 shrink-0 items-center justify-center transition-colors',
  FOCUS_RING,
  'focus-visible:ring-inset focus-visible:ring-offset-0',
)

/**
 * Contrôles de vue verticaux (bas-droite), en deux groupes blancs :
 * plein écran (optionnel) seul, puis « + » / « − » accolés et séparés par
 * un filet. Les groupes sont espacés de `gap-2`.
 */
export function MapZoomStack({
  onZoomIn,
  onZoomOut,
  zoomInLabel,
  zoomOutLabel,
  groupLabel,
  fullscreen,
  className,
}: {
  onZoomIn: () => void
  onZoomOut: () => void
  zoomInLabel: string
  zoomOutLabel: string
  /** Libellé du groupe de zoom (lecteurs d'écran). Par défaut : `zoomInLabel`. */
  groupLabel?: string
  /** Affiche le bouton plein écran au-dessus du zoom. */
  fullscreen?: {
    active: boolean
    label: string
    onToggle: () => void
  }
  className?: string
}) {
  return (
    <div className={cn('pointer-events-auto flex flex-col gap-2', className)}>
      {fullscreen && (
        <div className={cn('overflow-hidden rounded-lg', SURFACE)}>
          <button
            type="button"
            onClick={fullscreen.onToggle}
            aria-label={fullscreen.label}
            aria-pressed={fullscreen.active}
            title={fullscreen.label}
            className={CONTROL_TILE}
          >
            {fullscreen.active ? (
              <Minimize2 className="size-[18px]" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      <div
        role="group"
        aria-label={groupLabel ?? zoomInLabel}
        className={cn('overflow-hidden rounded-lg', SURFACE)}
      >
        <button
          type="button"
          onClick={onZoomIn}
          aria-label={zoomInLabel}
          title={zoomInLabel}
          className={CONTROL_TILE}
        >
          <Plus className="size-[18px]" aria-hidden="true" />
        </button>
        <span aria-hidden="true" className="bg-border block h-px" />
        <button
          type="button"
          onClick={onZoomOut}
          aria-label={zoomOutLabel}
          title={zoomOutLabel}
          className={CONTROL_TILE}
        >
          <Minus className="size-[18px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}