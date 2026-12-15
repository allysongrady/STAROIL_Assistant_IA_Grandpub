// Vector illustrations for the "Choose your path" cards (home).
// Highly crafted, responsive SVGs tailored for "Particulier" and "Entreprise".
// Strict design constraint: NO rounded-full classes or circular shapes disguised as pills.
// Uses rx="6", rx="8", rx="10" for modern high-end UX/UI aesthetic.
// Supports reduced-motion and interactive parallax depth.
import type { CSSProperties } from 'react'

function useParallaxVars(depth: number): CSSProperties {
  return {
    transform: `translate3d(calc(var(--px, 0px) * ${depth}), calc(var(--py, 0px) * ${depth}), 0)`,
  } as CSSProperties
}

/**
 * Illustration Espace Particulier :
 * - Véhicule moderne faisant le plein à une borne high-tech STAR OIL
 * - Expérience mobile : fidélité (points cumulés), paiement sans contact et QR Code
 * - Atmosphère violette signature STAR OIL (#5b1a92, #8b46c7) avec accents solaires
 */
export function ParticulierArt({ className }: { className?: string } = {}) {
  return (
    <svg
      viewBox="0 0 540 320"
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ overflow: 'visible', width: '100%', height: '100%' }}
    >
      <defs>
        {/* Gradients pour la carrosserie et les volumes */}
        <linearGradient id="partCarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7c2db8" />
          <stop offset="45%" stopColor="#5b1a92" />
          <stop offset="100%" stopColor="#3c096c" />
        </linearGradient>

        <linearGradient id="partGlassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e9dcff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#caa4f6" stopOpacity="0.75" />
        </linearGradient>

        <linearGradient id="partPumpGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f4effa" />
        </linearGradient>

        <linearGradient id="partGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffd166" />
          <stop offset="100%" stopColor="#f48c06" />
        </linearGradient>

        <linearGradient id="partRoadGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ede6f5" />
          <stop offset="50%" stopColor="#ded1ec" />
          <stop offset="100%" stopColor="#f3edf8" />
        </linearGradient>

        <linearGradient id="partCardBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#faf7fd" stopOpacity="0.9" />
        </linearGradient>

        {/* Filtre ombre portée douce */}
        <filter id="partDropShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#5b1a92" floodOpacity="0.12" />
        </filter>
        <filter id="partSubtleShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#1a0b2e" floodOpacity="0.08" />
        </filter>
      </defs>

      {/* 1. Décor d'arrière-plan : courbes d'autoroute et canopée de station */}
      <g id="part-background" style={useParallaxVars(0.15)}>
        {/* Rayons lumineux ambiants */}
        <path
          d="M30 270 Q180 200 350 220 T530 200 L530 280 L30 280 Z"
          fill="url(#partRoadGrad)"
          opacity="0.65"
        />
        {/* Lignes de voie géométriques stylisées */}
        <path
          d="M80 262 Q210 216 350 230 T510 212"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.5"
          strokeDasharray="14 12"
          strokeLinecap="round"
        />

        {/* Ligne d'horizon de la canopée STAR OIL */}
        <path
          d="M10 135 L160 115 L520 120"
          fill="none"
          stroke="#d8c5eb"
          strokeWidth="2"
          strokeDasharray="6 8"
          opacity="0.6"
        />
      </g>

      {/* 2. Borne de distribution STAR OIL (Pompe intelligente) */}
      <g id="part-pump" style={useParallaxVars(0.35)}>
        {/* Ombre portée au sol de la borne */}
        <rect x="52" y="258" width="68" height="14" rx="7" fill="#4a3068" opacity="0.12" />

        {/* Corps principal de la borne */}
        <rect
          x="56"
          y="105"
          width="60"
          height="155"
          rx="8"
          fill="url(#partPumpGrad)"
          stroke="#d2bee6"
          strokeWidth="1.5"
          filter="url(#partSubtleShadow)"
        />

        {/* Coiffe supérieure de la borne (bandeau violet STAR OIL) */}
        <rect x="52" y="98" width="68" height="16" rx="5" fill="#5b1a92" />
        <rect x="62" y="103" width="22" height="6" rx="2" fill="#ffd166" />
        <rect x="88" y="103" width="24" height="6" rx="2" fill="#ffffff" opacity="0.8" />

        {/* Écran digital LCD rétroéclairé */}
        <rect x="64" y="124" width="44" height="38" rx="5" fill="#1b1226" />
        {/* Lignes de chiffres du compteur */}
        <rect x="68" y="130" width="24" height="6" rx="2" fill="#10b981" />
        <rect x="95" y="130" width="9" height="6" rx="2" fill="#34d399" opacity="0.8" />
        <rect x="68" y="140" width="36" height="5" rx="1.5" fill="#ffd166" />
        <rect x="68" y="149" width="18" height="7" rx="2" fill="#a78bfa" />

        {/* Lecteur de carte / puce NFC sur la borne */}
        <rect x="64" y="172" width="44" height="26" rx="4" fill="#ede5f6" stroke="#d5c2ea" strokeWidth="1" />
        <rect x="70" y="178" width="18" height="4" rx="2" fill="#5b1a92" />
        <rect x="70" y="186" width="12" height="3" rx="1.5" fill="#9d4edd" />
        <rect x="94" y="176" width="10" height="18" rx="3" fill="#ff4b00" />

        {/* Support et pistolet de carburant */}
        <rect x="114" y="150" width="7" height="34" rx="3.5" fill="#5b1a92" />
        {/* Flexible enroulé partant de la borne vers la voiture */}
        <path
          d="M117 184 C117 240, 150 252, 195 244 S228 220, 245 208"
          fill="none"
          stroke="#3d2a52"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Pistolet connecté à la trappe du véhicule */}
        <rect x="238" y="202" width="16" height="8" rx="3" fill="#5b1a92" transform="rotate(-20 238 202)" />
        <rect x="246" y="200" width="6" height="12" rx="2" fill="#ff4b00" transform="rotate(-20 246 200)" />
      </g>

      {/* 3. Véhicule Particulier : Berline moderne profilée */}
      <g id="part-car" style={useParallaxVars(0.55)}>
        {/* Ombre réaliste sous le véhicule */}
        <rect x="180" y="258" width="270" height="18" rx="9" fill="#3c1e5c" opacity="0.2" />

        {/* Carrosserie principale basse */}
        <path
          d="M195 252 
             L195 224 
             Q195 210 208 208 
             L252 204 
             L305 168 
             Q312 162 324 162 
             L410 162 
             Q422 162 430 172 
             L456 208 
             L482 216 
             Q495 220 495 234 
             L495 252 
             Q495 256 488 256 
             L202 256 
             Q195 256 195 252 Z"
          fill="url(#partCarGrad)"
          stroke="#4a1575"
          strokeWidth="1.5"
          filter="url(#partSubtleShadow)"
        />

        {/* Nervure aérodynamique de bas de caisse */}
        <path
          d="M210 244 L480 244"
          stroke="#9d4edd"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.8"
        />

        {/* Vitres teintées et montants */}
        <path
          d="M312 168 
             L265 202 
             L350 202 
             L350 168 Z"
          fill="url(#partGlassGrad)"
        />
        <path
          d="M358 168 
             L358 202 
             L446 202 
             L424 168 Z"
          fill="url(#partGlassGrad)"
        />
        {/* Reflet lumineux sur la vitre */}
        <line x1="335" y1="172" x2="310" y2="198" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        <line x1="415" y1="172" x2="390" y2="198" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />

        {/* Phares avant LED high-tech avec faisceau */}
        <rect x="478" y="222" width="16" height="8" rx="3" fill="#ffd166" />
        <polygon points="494,220 540,210 540,240 494,232" fill="#ffd166" opacity="0.18" />

        {/* Feux arrière design */}
        <rect x="195" y="222" width="8" height="10" rx="2" fill="#ef4444" />

        {/* Poignées de portières affleurantes (design moderne) */}
        <rect x="312" y="214" width="18" height="4" rx="2" fill="#ffffff" opacity="0.75" />
        <rect x="374" y="214" width="18" height="4" rx="2" fill="#ffffff" opacity="0.75" />

        {/* Rétroviseur profilé */}
        <rect x="300" y="196" width="14" height="6" rx="3" fill="#3c096c" />

        {/* Roue Arrière (jante bicolore moderne, aucun rounded-full) */}
        <g id="wheel-rear">
          <rect x="222" y="224" width="48" height="48" rx="14" fill="#1b1424" />
          <rect x="228" y="230" width="36" height="36" rx="10" fill="#362846" stroke="#523d6a" strokeWidth="2" />
          {/* Bâtons de la jante en croix stylisée */}
          <line x1="246" y1="233" x2="246" y2="263" stroke="#e9dcff" strokeWidth="3" strokeLinecap="round" />
          <line x1="231" y1="248" x2="261" y2="248" stroke="#e9dcff" strokeWidth="3" strokeLinecap="round" />
          <rect x="242" y="244" width="8" height="8" rx="2.5" fill="#ffd166" />
        </g>

        {/* Roue Avant */}
        <g id="wheel-front">
          <rect x="410" y="224" width="48" height="48" rx="14" fill="#1b1424" />
          <rect x="416" y="230" width="36" height="36" rx="10" fill="#362846" stroke="#523d6a" strokeWidth="2" />
          <line x1="434" y1="233" x2="434" y2="263" stroke="#e9dcff" strokeWidth="3" strokeLinecap="round" />
          <line x1="419" y1="248" x2="449" y2="248" stroke="#e9dcff" strokeWidth="3" strokeLinecap="round" />
          <rect x="430" y="244" width="8" height="8" rx="2.5" fill="#ffd166" />
        </g>
      </g>

      {/* 4. Badge Flottant 1 (Haut-Gauche) : Programme de Fidélité & Réductions */}
      <g id="part-loyalty-badge" style={useParallaxVars(0.85)} className="art-float">
        <g filter="url(#partDropShadow)">
          {/* Boîtier badge verre & blanc */}
          <rect
            x="20"
            y="20"
            width="178"
            height="72"
            rx="12"
            fill="url(#partCardBg)"
            stroke="#e4d6f3"
            strokeWidth="1.5"
          />

          {/* Pastille étoile fidélité carrée aux angles doux */}
          <rect x="32" y="32" width="36" height="36" rx="8" fill="url(#partGoldGrad)" />
          {/* Étoile vectorielle */}
          <path
            d="M50 38 L52.8 45 L60 45.4 L54.6 50 L56.2 57 L50 53.2 L43.8 57 L45.4 50 L40 45.4 L47.2 45 Z"
            fill="#ffffff"
          />

          {/* Titre et détails fidélité */}
          <text x="76" y="44" fill="#5b1a92" fontSize="12" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.04em">
            +150 PTS FIDÉLITÉ
          </text>
          <text x="76" y="58" fill="#6b5b7b" fontSize="10" fontWeight="600" fontFamily="system-ui, sans-serif">
            Remise carburant active
          </text>

          {/* Barre de progression niveau fidélité */}
          <rect x="76" y="66" width="108" height="6" rx="3" fill="#ebdff7" />
          <rect x="76" y="66" width="78" height="6" rx="3" fill="url(#partCarGrad)" />
        </g>
      </g>

      {/* 5. Badge Flottant 2 (Haut-Droite) : Paiement Mobile Sans Contact & Reçu */}
      <g id="part-payment-badge" style={useParallaxVars(0.95)} className="art-float art-float-slow">
        <g filter="url(#partDropShadow)">
          <rect
            x="335"
            y="26"
            width="185"
            height="74"
            rx="12"
            fill="url(#partCardBg)"
            stroke="#e4d6f3"
            strokeWidth="1.5"
          />

          {/* Icône smartphone & sans contact */}
          <rect x="348" y="38" width="36" height="36" rx="8" fill="#5b1a92" />
          {/* Ondes sans contact NFC */}
          <path
            d="M362 56 A6 6 0 0 1 362 44"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M367 60 A12 12 0 0 1 367 40"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path
            d="M372 64 A18 18 0 0 1 372 36"
            fill="none"
            stroke="#ffd166"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Textes du badge paiement */}
          <text x="392" y="49" fill="#1b1226" fontSize="11" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.03em">
            PAIEMENT SANS CONTACT
          </text>
          <text x="392" y="63" fill="#6b5b7b" fontSize="10" fontWeight="500" fontFamily="system-ui, sans-serif">
            Wave • Mobile • Carte
          </text>

          {/* Badge statut vert validé */}
          <rect x="392" y="70" width="56" height="15" rx="4" fill="#ecfdf5" stroke="#a7f3d0" strokeWidth="1" />
          <text x="398" y="81" fill="#059669" fontSize="8.5" fontWeight="700" fontFamily="system-ui, sans-serif">
            ✓ Instané
          </text>
        </g>
      </g>
    </svg>
  )
}

/**
 * Illustration Espace Entreprise :
 * - Flotte commerciale coordonnée : grand camion logistique + fourgon utilitaire + berline pro
 * - Tableau de bord de télématique & consommation en temps réel (jauges, barres de suivi)
 * - Carte Carburant Flotte STAR OIL PRO avec puce EMV dorée et sécurisation
 * - Palette dynamique orange vif STAR OIL (#ff4b00), bleu nuit tech (#141b2d) et blanc net
 */
export function EntrepriseArt({ className }: { className?: string } = {}) {
  return (
    <svg
      viewBox="0 0 540 320"
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ overflow: 'visible', width: '100%', height: '100%' }}
    >
      <defs>
        {/* Gradients pour la flotte et l'univers corporate */}
        <linearGradient id="entOrangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff6524" />
          <stop offset="45%" stopColor="#ff4b00" />
          <stop offset="100%" stopColor="#c73200" />
        </linearGradient>

        <linearGradient id="entNavyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2c3a59" />
          <stop offset="60%" stopColor="#1a2238" />
          <stop offset="100%" stopColor="#0f1424" />
        </linearGradient>

        <linearGradient id="entVanGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f7f2ed" />
        </linearGradient>

        <linearGradient id="entCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2b3347" />
          <stop offset="40%" stopColor="#1a2030" />
          <stop offset="100%" stopColor="#0d111a" />
        </linearGradient>

        <linearGradient id="entChipGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffe17d" />
          <stop offset="100%" stopColor="#e59800" />
        </linearGradient>

        <linearGradient id="entFloorGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fdf0ea" />
          <stop offset="50%" stopColor="#fbe2d5" />
          <stop offset="100%" stopColor="#fff5ee" />
        </linearGradient>

        <linearGradient id="entCardBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#fff9f5" stopOpacity="0.92" />
        </linearGradient>

        {/* Filtres ombrage */}
        <filter id="entDropShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#ff4b00" floodOpacity="0.14" />
        </filter>
        <filter id="entDarkShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#0f1424" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* 1. Base logistique isométrique et grille de données */}
      <g id="ent-platform" style={useParallaxVars(0.18)}>
        {/* Dalle plateforme de dépôt */}
        <polygon
          points="270,172 520,230 270,288 20,230"
          fill="url(#entFloorGrad)"
          stroke="#f2cfbd"
          strokeWidth="1.5"
        />

        {/* Lignes de repère de grille technique */}
        <line x1="145" y1="201" x2="395" y2="259" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="14 10" />
        <line x1="395" y1="201" x2="145" y2="259" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="14 10" opacity="0.6" />
      </g>

      {/* 2. Véhicule 1 : Camion de transport logistique (arrière-plan droit) */}
      <g id="ent-truck" style={useParallaxVars(0.4)}>
        {/* Ombre au sol */}
        <rect x="290" y="246" width="180" height="14" rx="7" fill="#8c2e00" opacity="0.16" />

        {/* Remorque de fret */}
        <rect
          x="300"
          y="152"
          width="114"
          height="76"
          rx="7"
          fill="url(#entVanGrad)"
          stroke="#e0cdbe"
          strokeWidth="1.5"
          filter="url(#entDarkShadow)"
        />
        {/* Bandeau orange STAR OIL sur la remorque */}
        <rect x="300" y="180" width="114" height="16" rx="2" fill="url(#entOrangeGrad)" />
        <text x="312" y="192" fill="#ffffff" fontSize="9" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.1em">
          STAR OIL FLEET
        </text>

        {/* Cabine motrice du camion */}
        <path
          d="M414 172 
             L450 172 
             Q458 172 464 184 
             L472 204 
             L472 228 
             L414 228 Z"
          fill="url(#entOrangeGrad)"
          stroke="#b83600"
          strokeWidth="1"
        />
        {/* Pare-brise cabine */}
        <polygon points="420,178 446,178 456,200 420,200" fill="#2c3a59" opacity="0.9" />

        {/* Roues doubles du camion */}
        <rect x="316" y="222" width="22" height="24" rx="7" fill="#1e1822" />
        <rect x="354" y="222" width="22" height="24" rx="7" fill="#1e1822" />
        <rect x="438" y="222" width="22" height="24" rx="7" fill="#1e1822" />
      </g>

      {/* 3. Véhicule 2 : Fourgonnette Utilitaire de service (premier plan gauche) */}
      <g id="ent-van" style={useParallaxVars(0.65)}>
        {/* Ombre portée */}
        <rect x="100" y="254" width="154" height="15" rx="7.5" fill="#8c2e00" opacity="0.18" />

        {/* Corps du fourgon */}
        <path
          d="M106 248 
             L106 188 
             Q106 178 116 178 
             L182 178 
             L216 198 
             Q222 202 224 212 
             L224 248 Z"
          fill="url(#entVanGrad)"
          stroke="#dfcbbe"
          strokeWidth="1.5"
          filter="url(#entDarkShadow)"
        />

        {/* Pare-brise & vitre latérale */}
        <polygon points="180,184 170,208 206,208 208,198" fill="#1e2638" />

        {/* Décoration latérale STAR OIL */}
        <path d="M106 220 L224 220 L224 230 L106 230 Z" fill="url(#entOrangeGrad)" />
        <rect x="114" y="223" width="28" height="4" rx="1.5" fill="#ffffff" />

        {/* Phare avant et calandre */}
        <rect x="220" y="226" width="6" height="8" rx="2" fill="#ffd166" />

        {/* Roues du fourgon */}
        <g id="van-wheels">
          <rect x="124" y="238" width="28" height="28" rx="9" fill="#1b1420" />
          <rect x="128" y="242" width="20" height="20" rx="6" fill="#382b3d" />
          <rect x="135" y="249" width="6" height="6" rx="2" fill="#ff7836" />

          <rect x="188" y="238" width="28" height="28" rx="9" fill="#1b1420" />
          <rect x="192" y="242" width="20" height="20" rx="6" fill="#382b3d" />
          <rect x="199" y="249" width="6" height="6" rx="2" fill="#ff7836" />
        </g>
      </g>

      {/* 4. Carte Carburant STAR OIL FLEET PRO (Flottant à droite) */}
      <g id="ent-pro-card" style={useParallaxVars(0.85)} className="art-float">
        <g filter="url(#entDropShadow)" transform="rotate(-5 420 110)">
          {/* Support de carte sombre sécurisée */}
          <rect
            x="330"
            y="55"
            width="170"
            height="104"
            rx="12"
            fill="url(#entCardGrad)"
            stroke="#ff5e1a"
            strokeWidth="1.6"
          />

          {/* Liseré supérieur corporate */}
          <rect x="330" y="55" width="170" height="8" rx="4" fill="url(#entOrangeGrad)" />

          {/* Logo STAR OIL FLEET */}
          <text x="345" y="80" fill="#ffffff" fontSize="11" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.08em">
            STAR OIL
          </text>
          <text x="398" y="80" fill="#ff7836" fontSize="10" fontWeight="800" fontFamily="system-ui, sans-serif">
            FLEET
          </text>

          {/* Puce électronique dorée EMV */}
          <rect x="345" y="90" width="24" height="20" rx="4" fill="url(#entChipGrad)" stroke="#b87a00" strokeWidth="0.8" />
          <line x1="345" y1="100" x2="369" y2="100" stroke="#b87a00" strokeWidth="0.8" />
          <line x1="357" y1="90" x2="357" y2="110" stroke="#b87a00" strokeWidth="0.8" />

          {/* Symbole sans contact / NFC */}
          <path d="M378 98 A5 5 0 0 1 378 90" fill="none" stroke="#ff7836" strokeWidth="2" strokeLinecap="round" />
          <path d="M382 101 A9 9 0 0 1 382 87" fill="none" stroke="#ff7836" strokeWidth="2" strokeLinecap="round" opacity="0.8" />

          {/* Numéro de carte masqué & code pro */}
          <text x="345" y="126" fill="#f1f5f9" fontSize="10" fontWeight="700" fontFamily="monospace" letterSpacing="0.1em">
            •••• 9840
          </text>
          <text x="345" y="142" fill="#94a3b8" fontSize="8" fontWeight="600" fontFamily="system-ui, sans-serif">
            FLOTTE BURUNDI • VIP
          </text>

          {/* Badge d'activation immédiate */}
          <rect x="444" y="128" width="46" height="18" rx="4" fill="#ff4b00" />
          <text x="451" y="140" fill="#ffffff" fontSize="8" fontWeight="800" fontFamily="system-ui, sans-serif">
            PRO 24/7
          </text>
        </g>
      </g>

      {/* 5. Dashboard de Télématique & Suivi Budgétaire (Flottant à gauche) */}
      <g id="ent-dashboard" style={useParallaxVars(0.95)} className="art-float art-float-slow">
        <g filter="url(#entDropShadow)">
          {/* Boîtier dashboard avec glassmorphism */}
          <rect
            x="20"
            y="22"
            width="190"
            height="115"
            rx="12"
            fill="url(#entCardBg)"
            stroke="#f0d3c4"
            strokeWidth="1.5"
          />

          {/* En-tête dashboard avec indicateur temps réel */}
          <rect x="32" y="34" width="8" height="8" rx="2" fill="#10b981" />
          <text x="46" y="42" fill="#1a2030" fontSize="10.5" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.04em">
            GESTION DE FLOTTE
          </text>
          <text x="32" y="58" fill="#64748b" fontSize="9.5" fontWeight="600" fontFamily="system-ui, sans-serif">
            8/8 Véhicules actifs • 100% connectés
          </text>

          {/* Séparateur */}
          <line x1="32" y1="66" x2="196" y2="66" stroke="#f1e0d6" strokeWidth="1" />

          {/* Graphique de consommation en barres verticales */}
          <g id="dashboard-bars">
            {/* Barre 1 */}
            <rect x="38" y="92" width="16" height="28" rx="4" fill="#fed7aa" />
            <rect x="38" y="98" width="16" height="22" rx="4" fill="#ff8a4c" />
            {/* Barre 2 */}
            <rect x="62" y="84" width="16" height="36" rx="4" fill="#fed7aa" />
            <rect x="62" y="88" width="16" height="32" rx="4" fill="#ff6524" />
            {/* Barre 3 */}
            <rect x="86" y="78" width="16" height="42" rx="4" fill="#fed7aa" />
            <rect x="86" y="82" width="16" height="38" rx="4" fill="url(#entOrangeGrad)" />
            {/* Barre 4 (performance optimale) */}
            <rect x="110" y="72" width="16" height="48" rx="4" fill="#fed7aa" />
            <rect x="110" y="74" width="16" height="46" rx="4" fill="#5b1a92" />
          </g>

          {/* Indicateur de réduction des coûts */}
          <rect x="136" y="80" width="64" height="38" rx="6" fill="#fff1eb" stroke="#ffd0be" strokeWidth="1" />
          <text x="142" y="95" fill="#c73200" fontSize="12" fontWeight="900" fontFamily="system-ui, sans-serif">
            -18%
          </text>
          <text x="142" y="108" fill="#7c2d12" fontSize="7.5" fontWeight="700" fontFamily="system-ui, sans-serif">
            Dépenses carburant
          </text>
        </g>
      </g>
    </svg>
  )
}
