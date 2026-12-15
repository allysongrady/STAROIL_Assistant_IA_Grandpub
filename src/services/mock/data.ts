// Mock datasets for the demo. All dates are generated relative to "now".
import type {
  AffectationConducteur,
  AppNotification,
  AppUser,
  Campaign,
  CardOperation,
  Claim,
  Client,
  Conducteur,
  KeyFigure,
  LoyaltyEntry,
  NewsArticle,
  ProfilConsommation,
  ReferenceItem,
  Reward,
  Station,
  Support,
  Testimonial,
  Transaction,
  UserProfile,
  Vehicule,
} from '@/types'

const daysAgo = (days: number, hours = 0) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(d.getHours() - hours)
  return d.toISOString()
}

export const MOCK_USER: UserProfile = {
  id: 'usr_001',
  firstName: 'Alice',
  lastName: 'Ndiaye',
  email: 'alice.ndiaye@example.com',
  phone: '+221 77 123 45 67',
  type: 'entreprise',
  company: 'Transports Rufisque SARL',
  balance: 850000,
  loyaltyPoints: 1240,
}

export const MOCK_STATIONS: Station[] = [
  { id: 'st1', name: 'STAR OIL Dakar Centre', city: 'Dakar', address: 'Boulevard de la République, Plateau', phone: '+221 33 821 00 01', hours: '06:00 – 22:00', openNow: true, services: ['carte', 'ticket', 'wave', 'orange-money', 'especes'], lat: 14.6937, lng: -17.4441 },
  { id: 'st2', name: 'STAR OIL Almadies', city: 'Dakar', address: 'Route des Almadies', phone: '+221 33 821 00 02', hours: '07:00 – 21:00', openNow: true, services: ['carte', 'ticket', 'wave', 'especes'], lat: 14.748, lng: -17.52 },
  { id: 'st3', name: 'STAR OIL Thiès Ville', city: 'Thiès', address: 'Avenue de l’Indépendance, Centre', phone: '+221 33 822 00 03', hours: '06:30 – 20:30', openNow: true, services: ['carte', 'ticket', 'orange-money', 'especes'], lat: 14.7887, lng: -16.926 },
  { id: 'st4', name: 'STAR OIL Saint-Louis', city: 'Saint-Louis', address: 'Avenue Roume, Centre', phone: '+221 33 823 00 04', hours: '07:00 – 19:00', openNow: true, services: ['carte', 'wave', 'especes'], lat: 16.02, lng: -16.494 },
  { id: 'st5', name: 'STAR OIL Touba', city: 'Touba', address: 'Avenue du Grand Marché', phone: '+221 33 824 00 05', hours: '07:00 – 19:00', openNow: false, services: ['carte', 'ticket', 'especes'], lat: 14.858, lng: -15.88 },
  { id: 'st6', name: 'STAR OIL Mbour', city: 'Mbour', address: 'Corniche Ouest', phone: '+221 33 825 00 06', hours: '06:00 – 20:00', openNow: true, services: ['carte', 'wave', 'orange-money', 'especes'], lat: 14.254, lng: -16.966 },
  { id: 'st7', name: 'STAR OIL Kaolack', city: 'Kaolack', address: 'Avenue Sarh, Centre', phone: '+221 33 826 00 07', hours: '07:00 – 18:30', openNow: true, services: ['carte', 'especes'], lat: 14.1525, lng: -16.072 },
  { id: 'st8', name: 'STAR OIL Ziguinchor', city: 'Ziguinchor', address: 'Avenue de l’Indépendance, Centre', phone: '+221 33 827 00 08', hours: '07:00 – 19:00', openNow: false, services: ['carte', 'ticket', 'especes'], lat: 12.5617, lng: -16.2715 },
]

export const MOCK_USERS: AppUser[] = [
  { id: 'usr-001', client_id: 'cl-ngazi', nom: 'Ndiaye', prenom: 'Alice', email: 'alice.ndiaye@example.com', telephone: '+221 77 123 45 67', login: 'a.ndiaye', role: 'ADMIN', est_actif: true, last_login_at: daysAgo(0, 2), created_at: daysAgo(110), updated_at: daysAgo(3) },
  { id: 'usr-002', client_id: 'cl-ngazi', nom: 'Fall', prenom: 'Jean-Claude', email: 'jc.fall@example.com', telephone: '+221 78 654 32 10', login: 'jc.fall', role: 'GESTIONNAIRE', est_actif: true, last_login_at: daysAgo(1, 6), created_at: daysAgo(95), updated_at: daysAgo(6) },
  { id: 'usr-003', client_id: 'cl-ngazi', nom: 'Diop', prenom: 'Patrick', email: 'patrick.diop@example.com', telephone: '+221 76 234 56 78', login: 'p.diop', role: 'LECTURE', est_actif: true, last_login_at: daysAgo(3, 4), created_at: daysAgo(80), updated_at: daysAgo(10) },
  { id: 'usr-004', client_id: 'cl-ngazi', nom: 'Ba', prenom: 'Sandrine', email: 'sandrine.ba@example.com', telephone: '+221 77 987 65 43', login: 's.ba', role: 'GESTIONNAIRE', est_actif: false, last_login_at: daysAgo(40), created_at: daysAgo(70), updated_at: daysAgo(20) },
  { id: 'usr-005', client_id: 'cl-safu', nom: 'Sy', prenom: 'Claudette', email: 'c.sy@safu.sn', telephone: '+221 77 567 89 01', login: 'c.sy', role: 'ADMIN', est_actif: true, last_login_at: daysAgo(0, 8), created_at: daysAgo(200), updated_at: daysAgo(9) },
  { id: 'usr-006', client_id: 'cl-med', nom: 'Gueye', prenom: 'Patrick', email: 'p.gueye@energie.gouv.sn', telephone: '+221 78 456 78 90', login: 'p.gueye', role: 'ADMIN', est_actif: true, last_login_at: daysAgo(2, 3), created_at: daysAgo(300), updated_at: daysAgo(20) },
]

export const MOCK_CARD_OPERATIONS: Record<string, CardOperation[]> = {
  'sup-001': [
    { id: 'op1', date: daysAgo(1), type: 'achat', amount: 48000, description: 'Achat 60 L — STAR OIL Dakar Centre' },
    { id: 'op2', date: daysAgo(3), type: 'recharge', amount: 200000, description: 'Recharge par Wave' },
    { id: 'op3', date: daysAgo(5), type: 'achat', amount: 36500, description: 'Achat 45 L — STAR OIL Thiès Ville' },
    { id: 'op4', date: daysAgo(9), type: 'transfert_entrant', amount: 100000, description: 'Transfert reçu de SO-CARD-4522' },
    { id: 'op5', date: daysAgo(12), type: 'achat', amount: 52100, description: 'Achat 65 L — STAR OIL Almadies' },
  ],
  'sup-002': [
    { id: 'op6', date: daysAgo(2), type: 'achat', amount: 41000, description: 'Achat 50 L — STAR OIL Saint-Louis' },
    { id: 'op7', date: daysAgo(4), type: 'recharge', amount: 150000, description: 'Recharge par carte bancaire' },
  ],
  'sup-003': [
    { id: 'op8', date: daysAgo(20), type: 'blocage', amount: 0, description: 'Carte bloquée à la demande du client' },
    { id: 'op9', date: daysAgo(24), type: 'achat', amount: 90000, description: 'Achat 110 L — STAR OIL Touba' },
  ],
  'sup-004': [
    { id: 'op10', date: daysAgo(2), type: 'achat', amount: 24000, description: 'Consommation 30 L — STAR OIL Almadies' },
    { id: 'op11', date: daysAgo(5), type: 'recharge', amount: 50000, description: 'Recharge par Wave' },
  ],
}

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 'tx1', client_id: 'cl-ngazi', station_name: 'STAR OIL Dakar Centre', pump: 'P1', type_support_id: 1, numero_support: 'SO-CARD-4521', type_carburant_id: 2, volume: 60, montant: 48000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(0, 2) },
  { id: 'tx2', client_id: 'cl-safu', station_name: 'STAR OIL Almadies', pump: 'P2', type_support_id: 3, type_carburant_id: 1, volume: 30, montant: 27500, statut_transaction_id: 1, degraded: true, created_at: daysAgo(0, 5) },
  { id: 'tx3', client_id: 'cl-ngazi', station_name: 'STAR OIL Saint-Louis', pump: 'P1', type_support_id: 1, numero_support: 'SO-CARD-8874', type_carburant_id: 2, volume: 50, montant: 41000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(1) },
  { id: 'tx4', client_id: 'cl-ngazi', station_name: 'STAR OIL Thiès Ville', pump: 'P3', type_support_id: 2, numero_support: 'SO-TKT-9902', type_carburant_id: 1, volume: 35, montant: 30000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(1, 6) },
  { id: 'tx5', client_id: 'cl-ngazi', station_name: 'STAR OIL Mbour', pump: 'P1', type_support_id: 4, type_carburant_id: 2, volume: 40, montant: 34000, statut_transaction_id: 2, degraded: true, created_at: daysAgo(2) },
  { id: 'tx6', client_id: 'cl-ngazi', station_name: 'STAR OIL Dakar Centre', pump: 'P2', type_support_id: 1, numero_support: 'SO-CARD-4521', type_carburant_id: 2, volume: 75, montant: 62000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(3) },
  { id: 'tx7', client_id: 'cl-safu', station_name: 'STAR OIL Kaolack', pump: 'P1', type_support_id: 5, type_carburant_id: 1, volume: 20, montant: 18400, statut_transaction_id: 1, degraded: false, created_at: daysAgo(4) },
  { id: 'tx8', client_id: 'cl-ngazi', station_name: 'STAR OIL Thiès Ville', pump: 'P2', type_support_id: 1, numero_support: 'SO-CARD-4521', type_carburant_id: 2, volume: 45, montant: 36500, statut_transaction_id: 1, degraded: false, created_at: daysAgo(5) },
  { id: 'tx9', client_id: 'cl-ngazi', station_name: 'STAR OIL Touba', pump: 'P1', type_support_id: 2, numero_support: 'SO-TKT-9903', type_carburant_id: 2, volume: 90, montant: 75000, statut_transaction_id: 3, degraded: false, created_at: daysAgo(6) },
  { id: 'tx10', client_id: 'cl-safu', station_name: 'STAR OIL Almadies', pump: 'P3', type_support_id: 3, type_carburant_id: 1, volume: 40, montant: 36800, statut_transaction_id: 1, degraded: false, created_at: daysAgo(7) },
  { id: 'tx11', client_id: 'cl-ngazi', station_name: 'STAR OIL Dakar Centre', pump: 'P1', type_support_id: 1, numero_support: 'SO-CARD-4521', type_carburant_id: 2, volume: 100, montant: 85000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(8) },
  { id: 'tx12', client_id: 'cl-safu', station_name: 'STAR OIL Mbour', pump: 'P2', type_support_id: 5, type_carburant_id: 1, volume: 25, montant: 23000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(9) },
  { id: 'tx13', client_id: 'cl-ngazi', station_name: 'STAR OIL Saint-Louis', pump: 'P2', type_support_id: 4, type_carburant_id: 2, volume: 35, montant: 29800, statut_transaction_id: 1, degraded: true, created_at: daysAgo(10) },
  { id: 'tx14', client_id: 'cl-ngazi', station_name: 'STAR OIL Almadies', pump: 'P1', type_support_id: 1, numero_support: 'SO-CARD-4521', type_carburant_id: 2, volume: 65, montant: 52100, statut_transaction_id: 1, degraded: false, created_at: daysAgo(12) },
  { id: 'tx15', client_id: 'cl-safu', station_name: 'STAR OIL Thiès Ville', pump: 'P3', type_support_id: 3, type_carburant_id: 1, volume: 55, montant: 50600, statut_transaction_id: 1, degraded: false, created_at: daysAgo(14) },
  { id: 'tx16', client_id: 'cl-ngazi', station_name: 'STAR OIL Dakar Centre', pump: 'P2', type_support_id: 1, numero_support: 'SO-CARD-8874', type_carburant_id: 2, volume: 80, montant: 68000, statut_transaction_id: 3, degraded: false, created_at: daysAgo(16) },
  { id: 'tx17', client_id: 'cl-ngazi', station_name: 'STAR OIL Touba', pump: 'P1', type_support_id: 2, numero_support: 'SO-TKT-9901', type_carburant_id: 2, volume: 110, montant: 90000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(18) },
  { id: 'tx18', client_id: 'cl-safu', station_name: 'STAR OIL Kaolack', pump: 'P1', type_support_id: 5, type_carburant_id: 1, volume: 15, montant: 13800, statut_transaction_id: 1, degraded: false, created_at: daysAgo(20) },
  { id: 'tx19', client_id: 'cl-ngazi', station_name: 'STAR OIL Saint-Louis', pump: 'P3', type_support_id: 3, type_carburant_id: 2, volume: 70, montant: 59500, statut_transaction_id: 1, degraded: false, created_at: daysAgo(22) },
  { id: 'tx20', client_id: 'cl-ngazi', station_name: 'STAR OIL Dakar Centre', pump: 'P1', type_support_id: 1, numero_support: 'SO-CARD-4521', type_carburant_id: 2, volume: 120, montant: 102000, statut_transaction_id: 1, degraded: false, created_at: daysAgo(25) },
]

export const MOCK_LOYALTY_HISTORY: LoyaltyEntry[] = [
  { id: 'lp1', date: daysAgo(1), points: 120, label: 'Achat carte •••• 4521 — 60 L' },
  { id: 'lp2', date: daysAgo(2), points: -500, label: 'Échange : remise carburant 10 000 XOF' },
  { id: 'lp3', date: daysAgo(3), points: 100, label: 'Achat carte •••• 8874 — 50 L' },
  { id: 'lp4', date: daysAgo(5), points: 90, label: 'Achat carte •••• 4521 — 45 L' },
  { id: 'lp5', date: daysAgo(7), points: 80, label: 'Achat Wave — 40 L' },
  { id: 'lp6', date: daysAgo(10), points: 150, label: 'Campagne double points — Bon week-end' },
  { id: 'lp7', date: daysAgo(12), points: 130, label: 'Achat carte •••• 4521 — 65 L' },
  { id: 'lp8', date: daysAgo(14), points: -300, label: 'Échange : recharge téléphonée 5 000 XOF' },
]

export const MOCK_REWARDS: Reward[] = [
  { id: 'rw1', name: 'Remise carburant 10 000 XOF', cost: 500, description: 'Bonne remise applicable sur un plein dans toutes les stations STAR OIL.', icon: 'Fuel' },
  { id: 'rw2', name: 'Recharge téléphonée 5 000 XOF', cost: 300, description: 'Crédit mobile Wave, Free Money ou carte SIM au choix.', icon: 'Smartphone' },
  { id: 'rw3', name: 'Lave-auto gratuit', cost: 800, description: 'Un nettoyage complet de votre véhicule dans les stations équipées.', icon: 'Car' },
  { id: 'rw4', name: 'Bon café & croissant', cost: 200, description: 'Une pause offerte à la boutique de la station.', icon: 'CupSoda' },
  { id: 'rw5', name: 'Vidange moteur', cost: 1500, description: 'Pack vidange incluant huile et filtre dans les garages partenaires.', icon: 'Wrench' },
]

export const MOCK_CAMPAIGNS: Campaign[] = [
  { id: 'cp1', title: 'Double points le week-end', description: 'Gagnez 2x plus de points du samedi au dimanche sur toutes vos transactions.', startDate: daysAgo(2), endDate: daysAgo(-8) },
  { id: 'cp2', title: 'Recharge de 100 000 XOF + 100 points', description: 'Bénéficiez de 100 points bonus pour toute recharge carte de 100 000 XOF ou plus.', startDate: daysAgo(5), endDate: daysAgo(-15) },
]

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: 'nt1', type: 'recharge', title: 'Recharge confirmée', message: 'Votre carte •••• 4521 a été rechargée de 200 000 XOF via Wave.', date: daysAgo(3), read: false },
  { id: 'nt2', type: 'card', title: 'Carte bloquée', message: 'La carte •••• 1130 a été bloquée à votre demande. Contactez le support pour la débloquer.', date: daysAgo(20), read: false },
  { id: 'nt3', type: 'anomaly', title: 'Transaction en mode dégradé', message: 'Une transaction de 34 000 XOF à Mbour est en attente de validation.', date: daysAgo(2), read: false },
  { id: 'nt4', type: 'claim', title: 'Réclamation mise à jour', message: 'Votre dossier REC-2026-0142 a été traité : remboursement approuvé.', date: daysAgo(1), read: false },
  { id: 'nt5', type: 'campaign', title: 'Campagne fidélité', message: 'Double points le week-end jusqu’au 17 août. Profitez-en !', date: daysAgo(0, 8), read: true },
  { id: 'nt6', type: 'recharge', title: 'Recharge en attente', message: 'Votre demande de recharge de 150 000 XOF est en attente de validation.', date: daysAgo(0, 3), read: false },
]

export const MOCK_CLAIMS: Claim[] = [
  {
    id: 'cl1',
    reference: 'REC-2026-0142',
    type: 'transaction_contestee',
    object: 'Transaction non reconnue',
    description: 'Je conteste un débit de 90 000 XOF sur la carte •••• 8874 à Touba le 22 juillet.',
    status: 'en_cours',
    date: daysAgo(2),
    transactionId: 'tx9',
    messages: [
      { id: 'm1', author: 'client', message: 'Bonjour, ce débit ne correspond à aucun plein effectué par mes conducteurs.', date: daysAgo(2) },
      { id: 'm2', author: 'support', message: 'Bonjour, nous avons ouvert une enquête auprès de la station. Le dossier est en cours de traitement.', date: daysAgo(1, 6) },
    ],
  },
  {
    id: 'cl2',
    reference: 'REC-2026-0107',
    type: 'carte_non_recue',
    object: 'Carte carburant non reçue',
    description: 'La carte complémentaire pour le véhicule DK-887-A n’est jamais arrivée.',
    status: 'resolue',
    date: daysAgo(9),
    messages: [
      { id: 'm3', author: 'client', message: 'Pouvez-vous me suivre sur la livraison ?', date: daysAgo(9) },
      { id: 'm4', author: 'support', message: 'Votre carte a été rééditée et livrée en agence de Thiès. Vous pouvez la retirer.', date: daysAgo(7) },
    ],
  },
  {
    id: 'cl3',
    reference: 'REC-2026-0088',
    type: 'erreur_solde',
    object: 'Solde carte incohérent',
    description: 'Le solde affiché de la carte •••• 4521 semble inférieur de 25 000 XOF à mon dernier relevé.',
    status: 'ouverte',
    date: daysAgo(1),
    transactionId: 'tx6',
    messages: [{ id: 'm5', author: 'client', message: 'Merci de vérifier les opérations du 08 août.', date: daysAgo(1) }],
  },
]

export const MOCK_NEWS: NewsArticle[] = [
  { id: 'n1', title: 'STAR OIL lance le paiement par Wave dans toutes ses stations', category: 'reseau', date: daysAgo(2), excerpt: 'Fini les files d’attente : payez votre carburant par mobile money partout au Sénégal.', content: 'STAR OIL étend le paiement mobile à l’ensemble de son réseau. Wave et Orange Money sont désormais acceptés dans toutes les stations, pour un plein en moins de deux minutes. Cette nouveauté renforce notre engagement pour un service rapide, sécurisé et accessible à tous.' },
  { id: 'n2', title: 'Campagne double points : profitez de l’été', category: 'fidelite', date: daysAgo(5), excerpt: 'Jusqu’au 17 août, chaque litre acheté le week-end rapporte le double de points fidélité.', content: 'Notre programme de fidélité offre un doublement des points chaque week-end jusqu’au 17 août. Les points cumulés sont échangeables contre des remises carburant, des recharges téléphonées et de nombreux cadeaux dans le catalogue fidélité de votre espace client.' },
  { id: 'n3', title: 'Deux nouvelles stations ouvrent à Touba et Kaolack', category: 'reseau', date: daysAgo(9), excerpt: 'Le réseau STAR OIL continue de s’étendre pour être au plus près de vos trajets.', content: 'Deux nouvelles stations ont ouvert leurs portes dans le centre et le nord du pays. Avec ces ouvertures, STAR OIL compte désormais plus de 30 points de vente, tous équipés des services carte carburant, ticket électronique et paiement mobile.' },
  { id: 'n4', title: 'Partenariat entreprises : simplifiez la gestion de votre flotte', category: 'entreprise', date: daysAgo(12), excerpt: 'Cartes de flotte, plafonds par véhicule, relevés mensuels : la solution STAR OIL pour les professionnels.', content: 'Notre offre entreprise permet de gérer l’ensemble de vos véhicules avec des cartes dédiées, des plafonds personnalisés et des relevés détaillés. Contactez notre équipe commerciale pour une démonstration et un devis sur mesure.' },
  { id: 'n5', title: 'STAR OIL s’engage pour la sécurité de ses stations', category: 'entreprise', date: daysAgo(16), excerpt: 'Normes de sécurité renforcées, formation des pompistes, vigilance permanente.', content: 'La sécurité est au cœur de nos opérations. Toutes nos stations respectent des normes strictes : extincteurs vérifiés, zones de dépotage sécurisées et personnel formé en continu à la prévention des risques.' },
]

export const MOCK_KEY_FIGURES: KeyFigure[] = [
  { label: 'Stations', value: '30+' },
  { label: 'Clients', value: '25 000+' },
  { label: 'Transactions / jour', value: '8 000+' },
  { label: 'Points de fidélité cumulés', value: '18 M' },
]

export const MOCK_TESTIMONIALS: Testimonial[] = [
  { name: 'Moussa B.', role: 'Gérant de PME — Dakar', content: 'La carte STAR OIL a transformé la gestion de ma flotte. Je contrôle tout depuis mon espace client.' },
  { name: 'Sylvie N.', role: 'Particulier — Thiès', content: 'Payer par Wave en station, c’est un gain de temps énorme. Et les points fidélité se cumulent vite.' },
  { name: 'Patrick M.', role: 'Transporteur — Saint-Louis', content: 'Les tickets électroniques sont parfaits pour nos sous-traitants : génération et envoi en une minute.' },
]

// =============================================================================
// STAR ENERGY v6 — client domain datasets (mirror of the shared schema tables)
// =============================================================================

export const MOCK_TYPES_CLIENT: ReferenceItem[] = [
  { id: 1, code: 'PME', description: 'Petite et Moyenne Entreprise', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 2, code: 'GRANDE_ENTREPRISE', description: 'Grande société ou groupe', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 3, code: 'ADMINISTRATION', description: 'Services publics et administrations', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 4, code: 'ONG', description: 'Association ou Organisation Non Gouvernementale', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 5, code: 'PARTICULIER', description: 'Client grand public', created_at: daysAgo(120), updated_at: daysAgo(120) },
]

export const MOCK_TYPES_CARBURANT: ReferenceItem[] = [
  { id: 1, code: 'ESSENCE', description: 'Essence standard', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 2, code: 'GASOIL', description: 'Gasoil standard', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 3, code: 'SUPER', description: 'Super carburant', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 4, code: 'GASOIL_PREMIUM', description: 'Gasoil premium', created_at: daysAgo(120), updated_at: daysAgo(120) },
]

export const MOCK_TYPES_SUPPORT: ReferenceItem[] = [
  { id: 1, code: 'CARTE_PHYSIQUE', description: 'Carte carburant physique avec QR Code', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 2, code: 'TICKET_ELECTRONIQUE', description: 'Ticket électronique généré ponctuellement', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 3, code: 'WAVE', description: 'Paiement mobile Wave', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 4, code: 'ORANGE_MONEY', description: 'Paiement mobile Orange Money', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 5, code: 'ESPECES', description: 'Paiement en espèces', created_at: daysAgo(120), updated_at: daysAgo(120) },
]

export const MOCK_STATUTS_TRANSACTION: ReferenceItem[] = [
  { id: 1, code: 'SUCCES', description: 'Transaction réussie', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 2, code: 'EN_ATTENTE', description: 'En attente de validation', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 3, code: 'ECHEC', description: 'Transaction échouée', created_at: daysAgo(120), updated_at: daysAgo(120) },
]

export const MOCK_STATUTS_SUPPORT: ReferenceItem[] = [
  { id: 1, code: 'ACTIF', description: 'Support actif et utilisable', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 2, code: 'BLOQUE', description: 'Support bloqué automatiquement ou manuellement', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 3, code: 'OPPOSE', description: 'Support opposé par le client', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 4, code: 'EXPIRE', description: 'Support dont la date de validité est dépassée', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 5, code: 'EN_ATTENTE', description: 'Support émis mais non encore activé', created_at: daysAgo(120), updated_at: daysAgo(120) },
]

export const MOCK_TYPES_PLAFOND: ReferenceItem[] = [
  { id: 1, code: 'JOURNALIER', description: 'Plafond journalier', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 2, code: 'HEBDOMADAIRE', description: 'Plafond hebdomadaire', created_at: daysAgo(120), updated_at: daysAgo(120) },
  { id: 3, code: 'MENSUEL', description: 'Plafond mensuel', created_at: daysAgo(120), updated_at: daysAgo(120) },
]

export const MOCK_CLIENTS: Client[] = [
  {
    id: 'cl-ngazi',
    type_client_id: 1,
    raison_sociale: 'Transports Rufisque SARL',
    numero_nif: 'NINEA-4000123456',
    adresse: 'Avenue Cheikh Anta Diop, Rufisque',
    telephone: '+221 33 823 00 04',
    email: 'contact@transports-rufisque.sn',
    contact_nom: 'Alice Ndiaye',
    contact_telephone: '+221 77 123 45 67',
    contact_email: 'alice.ndiaye@transports-rufisque.sn',
    est_actif: true,
    created_at: daysAgo(110),
    updated_at: daysAgo(3),
    created_by: 1,
  },
  {
    id: 'cl-safu',
    type_client_id: 2,
    raison_sociale: 'SAFU Industries',
    numero_nif: 'NINEA-4000777888',
    adresse: 'Zone des Almadies, Dakar',
    telephone: '+221 33 828 44 55',
    email: 'fleet@safu.sn',
    contact_nom: 'Claudette Sy',
    contact_telephone: '+221 77 567 89 01',
    contact_email: 'c.sy@safu.sn',
    est_actif: true,
    created_at: daysAgo(200),
    updated_at: daysAgo(9),
    created_by: 1,
  },
  {
    id: 'cl-med',
    type_client_id: 3,
    raison_sociale: 'Ministère de l’Énergie',
    numero_nif: null,
    adresse: 'Avenue Lamine Guèye, Thiès',
    telephone: '+221 33 829 10 20',
    email: 'administration@energie.gouv.sn',
    contact_nom: 'Patrick Gueye',
    contact_telephone: '+221 78 456 78 90',
    contact_email: 'p.gueye@energie.gouv.sn',
    est_actif: true,
    created_at: daysAgo(300),
    updated_at: daysAgo(20),
  },
  {
    id: 'cl-ong',
    type_client_id: 4,
    raison_sociale: 'Action Humanitaire Centre',
    numero_nif: 'ONG-2024-009',
    adresse: 'Quartier Sacré-Cœur, Dakar',
    telephone: '+221 33 830 30 40',
    email: 'logistique@ahe.org',
    contact_nom: 'Sylvie Ndiaye',
    contact_telephone: '+221 77 234 56 78',
    contact_email: 's.ndiaye@ahe.org',
    est_actif: false,
    created_at: daysAgo(90),
    updated_at: daysAgo(40),
  },
  {
    id: 'cl-part',
    type_client_id: 5,
    raison_sociale: 'Ibrahima Diop',
    numero_nif: null,
    adresse: 'Médina, Dakar',
    telephone: '+221 77 555 66 67',
    email: 'ibrahima.diop@example.com',
    contact_nom: null,
    contact_telephone: null,
    contact_email: null,
    est_actif: true,
    created_at: daysAgo(60),
    updated_at: daysAgo(12),
  },
]

export const MOCK_CONDUCTEURS: Conducteur[] = [
  { id: 'cdr-001', client_id: 'cl-ngazi', nom: 'Gueye', prenom: 'Moustapha', telephone: '+221 77 111 22 23', email: 'j.gueye@transports-rufisque.sn', numero_permis: 'PRM-88231', pin_hash: '••••', est_actif: true, created_at: daysAgo(100), updated_at: daysAgo(5) },
  { id: 'cdr-002', client_id: 'cl-ngazi', nom: 'Diop', prenom: 'Eric', telephone: '+221 77 234 56 78', email: 'e.diop@transports-rufisque.sn', numero_permis: 'PRM-77412', pin_hash: '••••', est_actif: true, created_at: daysAgo(95), updated_at: daysAgo(5) },
  { id: 'cdr-003', client_id: 'cl-ngazi', nom: 'Mbaye', prenom: 'Félix', telephone: '+221 78 456 78 90', email: null, numero_permis: 'PRM-99102', pin_hash: '••••', est_actif: true, created_at: daysAgo(80), updated_at: daysAgo(2) },
  { id: 'cdr-004', client_id: 'cl-safu', nom: 'Thiam', prenom: 'Alain', telephone: '+221 78 333 44 45', email: 'a.thiam@safu.sn', numero_permis: 'PRM-55678', pin_hash: '••••', est_actif: true, created_at: daysAgo(150), updated_at: daysAgo(10) },
  { id: 'cdr-005', client_id: 'cl-safu', nom: 'Sy', prenom: 'Claudette', telephone: '+221 77 567 89 01', email: 'c.sy@safu.sn', numero_permis: 'PRM-44556', pin_hash: '••••', est_actif: false, created_at: daysAgo(140), updated_at: daysAgo(30) },
  { id: 'cdr-006', client_id: 'cl-med', nom: 'Kane', prenom: 'Pascal', telephone: '+221 76 777 88 89', email: 'p.kane@energie.gouv.sn', numero_permis: 'PRM-33445', pin_hash: '••••', est_actif: true, created_at: daysAgo(250), updated_at: daysAgo(60) },
]

export const MOCK_VEHICULES: Vehicule[] = [
  { id: 'veh-001', client_id: 'cl-ngazi', immatriculation: 'DK-452-B', marque: 'Toyota', modele: 'Hilux', tag_qr: 'SO-VEH-4521', annee_fabrication: 2021, type_carburant_id: 2, profil_id: 'prof-01', dotation_volume: 60, est_actif: true, created_at: daysAgo(100), updated_at: daysAgo(4) },
  { id: 'veh-002', client_id: 'cl-ngazi', immatriculation: 'DK-887-A', marque: 'Isuzu', modele: 'D-Max', tag_qr: 'SO-VEH-8874', annee_fabrication: 2020, type_carburant_id: 2, profil_id: 'prof-01', dotation_volume: 50, est_actif: true, created_at: daysAgo(95), updated_at: daysAgo(4) },
  { id: 'veh-003', client_id: 'cl-ngazi', immatriculation: 'DK-113-C', marque: 'Fuso', modele: 'Camion 6T', tag_qr: 'SO-VEH-1130', annee_fabrication: 2018, type_carburant_id: 2, profil_id: null, dotation_volume: 110, est_actif: false, created_at: daysAgo(88), updated_at: daysAgo(21) },
  { id: 'veh-004', client_id: 'cl-safu', immatriculation: 'TH-901-D', marque: 'Mercedes', modele: 'Actros', tag_qr: 'SO-VEH-9013', annee_fabrication: 2022, type_carburant_id: 4, profil_id: 'prof-02', dotation_volume: 120, est_actif: true, created_at: daysAgo(140), updated_at: daysAgo(8) },
  { id: 'veh-005', client_id: 'cl-safu', immatriculation: 'DK-765-E', marque: 'Toyota', modele: 'Land Cruiser', tag_qr: 'SO-VEH-7654', annee_fabrication: 2019, type_carburant_id: 1, profil_id: 'prof-02', dotation_volume: 80, est_actif: true, created_at: daysAgo(135), updated_at: daysAgo(8) },
  { id: 'veh-006', client_id: 'cl-med', immatriculation: 'SL-120-F', marque: 'Peugeot', modele: '301', tag_qr: 'SO-VEH-1201', annee_fabrication: 2017, type_carburant_id: 1, profil_id: null, dotation_volume: 40, est_actif: true, created_at: daysAgo(240), updated_at: daysAgo(55) },
]

export const MOCK_PROFILS_CONSOMMATION: ProfilConsommation[] = [
  { id: 'prof-01', client_id: 'cl-ngazi', nom: 'Flotte camions Rufisque', types_carburant_ids: [2], type_plafond_id: 2, plafond_volume: 500, heure_debut_autorisee: '06:00:00', heure_fin_autorisee: '21:00:00', jours_autorises: [0, 1, 2, 3, 4, 5, 6], association_stricte: true, necessite_otp: false, est_actif: true, created_at: daysAgo(98), updated_at: daysAgo(4) },
  { id: 'prof-02', client_id: 'cl-safu', nom: 'Transport longue distance', types_carburant_ids: [2, 4], type_plafond_id: 3, plafond_volume: 1500, heure_debut_autorisee: null, heure_fin_autorisee: null, jours_autorises: [1, 2, 3, 4, 5], association_stricte: false, necessite_otp: true, est_actif: true, created_at: daysAgo(130), updated_at: daysAgo(6) },
  { id: 'prof-03', client_id: 'cl-med', nom: 'Véhicules administratifs', types_carburant_ids: [1], type_plafond_id: 1, plafond_volume: 80, heure_debut_autorisee: '08:00:00', heure_fin_autorisee: '17:00:00', jours_autorises: [1, 2, 3, 4, 5], association_stricte: false, necessite_otp: false, est_actif: true, created_at: daysAgo(220), updated_at: daysAgo(50) },
]

export const MOCK_SUPPORTS: Support[] = [
  { id: 'sup-001', client_id: 'cl-ngazi', type_support_id: 1, numero_unique: 'SO-CARD-4521', qr_code_data: 'SO-CARD-4521', pin_hash: '••••', solde_montant: 450000, solde_volume: 0, vehicule_id: 'veh-001', profil_consommation_id: 'prof-01', statut_support_id: 1, date_emission: daysAgo(95), date_expiration: daysAgo(-270), last_used_at: daysAgo(1), nb_tentatives_pin: 0, date_blocage: null, motif_blocage: null, est_personnalise: true, created_at: daysAgo(95), updated_at: daysAgo(1) },
  { id: 'sup-002', client_id: 'cl-ngazi', type_support_id: 1, numero_unique: 'SO-CARD-8874', qr_code_data: 'SO-CARD-8874', pin_hash: '••••', solde_montant: 215000, solde_volume: 0, vehicule_id: 'veh-002', profil_consommation_id: 'prof-01', statut_support_id: 1, date_emission: daysAgo(80), date_expiration: daysAgo(-285), last_used_at: daysAgo(3), nb_tentatives_pin: 0, date_blocage: null, motif_blocage: null, est_personnalise: true, created_at: daysAgo(80), updated_at: daysAgo(3) },
  { id: 'sup-003', client_id: 'cl-ngazi', type_support_id: 1, numero_unique: 'SO-CARD-1130', qr_code_data: 'SO-CARD-1130', pin_hash: '••••', solde_montant: 0, solde_volume: 0, vehicule_id: 'veh-003', profil_consommation_id: null, statut_support_id: 2, date_emission: daysAgo(70), date_expiration: daysAgo(-295), last_used_at: daysAgo(20), nb_tentatives_pin: 5, date_blocage: daysAgo(20), motif_blocage: 'Demande du client', est_personnalise: true, created_at: daysAgo(70), updated_at: daysAgo(20) },
  { id: 'sup-004', client_id: 'cl-safu', type_support_id: 1, numero_unique: 'SO-CARD-9013', qr_code_data: 'SO-CARD-9013', pin_hash: '••••', solde_montant: 890000, solde_volume: 0, vehicule_id: 'veh-004', profil_consommation_id: 'prof-02', statut_support_id: 1, date_emission: daysAgo(120), date_expiration: daysAgo(-245), last_used_at: daysAgo(2), nb_tentatives_pin: 0, date_blocage: null, motif_blocage: null, est_personnalise: true, created_at: daysAgo(120), updated_at: daysAgo(2) },
  { id: 'sup-005', client_id: 'cl-safu', type_support_id: 2, numero_unique: 'SO-TKT-9901', qr_code_data: 'SO-TKT-9901', pin_hash: null, solde_montant: 50000, solde_volume: 60, vehicule_id: null, profil_consommation_id: null, statut_support_id: 1, date_emission: daysAgo(5), date_expiration: daysAgo(-1), last_used_at: null, nb_tentatives_pin: 0, date_blocage: null, motif_blocage: null, est_personnalise: false, created_at: daysAgo(5), updated_at: daysAgo(5) },
  { id: 'sup-006', client_id: 'cl-ngazi', type_support_id: 2, numero_unique: 'SO-TKT-9902', qr_code_data: 'SO-TKT-9902', pin_hash: null, solde_montant: 30000, solde_volume: 35, vehicule_id: null, profil_consommation_id: null, statut_support_id: 4, date_emission: daysAgo(12), date_expiration: daysAgo(8), last_used_at: daysAgo(9), nb_tentatives_pin: 0, date_blocage: null, motif_blocage: null, est_personnalise: false, created_at: daysAgo(12), updated_at: daysAgo(9) },
  { id: 'sup-007', client_id: 'cl-ngazi', type_support_id: 2, numero_unique: 'SO-TKT-9903', qr_code_data: 'SO-TKT-9903', pin_hash: null, solde_montant: 50000, solde_volume: 60, vehicule_id: null, profil_consommation_id: null, statut_support_id: 1, date_emission: daysAgo(1), date_expiration: daysAgo(-5), last_used_at: null, nb_tentatives_pin: 0, date_blocage: null, motif_blocage: null, beneficiaire_nom: 'Moussa Diop', beneficiaire_telephone: '+221 77 234 56 78', est_personnalise: false, created_at: daysAgo(1), updated_at: daysAgo(1) },
  { id: 'sup-008', client_id: 'cl-ngazi', type_support_id: 2, numero_unique: 'SO-TKT-9904', qr_code_data: 'SO-TKT-9904', pin_hash: null, solde_montant: 25000, solde_volume: 30, vehicule_id: null, profil_consommation_id: null, statut_support_id: 3, date_emission: daysAgo(8), date_expiration: daysAgo(-2), last_used_at: null, nb_tentatives_pin: 0, date_blocage: daysAgo(2), motif_blocage: 'Annulé par le client', beneficiaire_nom: 'Sous-traitant SAFU', beneficiaire_telephone: '+221 78 345 67 89', est_personnalise: false, created_at: daysAgo(8), updated_at: daysAgo(2) },
]

export const MOCK_AFFECTATIONS_CONDUCTEUR: AffectationConducteur[] = [
  { id: 1, conducteur_id: 'cdr-001', vehicule_id: 'veh-001', date_debut: daysAgo(90), date_fin: null, est_principal: true, created_at: daysAgo(90), updated_at: daysAgo(4) },
  { id: 2, conducteur_id: 'cdr-002', vehicule_id: 'veh-002', date_debut: daysAgo(75), date_fin: null, est_principal: true, created_at: daysAgo(75), updated_at: daysAgo(5) },
  { id: 3, conducteur_id: 'cdr-003', vehicule_id: 'veh-003', date_debut: daysAgo(60), date_fin: daysAgo(21), est_principal: false, created_at: daysAgo(60), updated_at: daysAgo(21) },
  { id: 4, conducteur_id: 'cdr-004', vehicule_id: 'veh-004', date_debut: daysAgo(110), date_fin: null, est_principal: true, created_at: daysAgo(110), updated_at: daysAgo(8) },
  { id: 5, conducteur_id: 'cdr-005', vehicule_id: 'veh-005', date_debut: daysAgo(100), date_fin: daysAgo(30), est_principal: false, created_at: daysAgo(100), updated_at: daysAgo(30) },
]

export const MOCK_CONSOLIDATION: Array<{ date: string; montant: number }> = [
  { date: daysAgo(29), montant: 185000 },
  { date: daysAgo(28), montant: 142000 },
  { date: daysAgo(27), montant: 210000 },
  { date: daysAgo(26), montant: 98000 },
  { date: daysAgo(25), montant: 265000 },
  { date: daysAgo(24), montant: 176000 },
  { date: daysAgo(23), montant: 134000 },
  { date: daysAgo(22), montant: 158000 },
  { date: daysAgo(21), montant: 190000 },
  { date: daysAgo(20), montant: 120000 },
  { date: daysAgo(19), montant: 145000 },
  { date: daysAgo(18), montant: 230000 },
  { date: daysAgo(17), montant: 165000 },
  { date: daysAgo(16), montant: 210000 },
  { date: daysAgo(15), montant: 118000 },
  { date: daysAgo(14), montant: 240000 },
  { date: daysAgo(13), montant: 172000 },
  { date: daysAgo(12), montant: 134000 },
  { date: daysAgo(11), montant: 156000 },
  { date: daysAgo(10), montant: 98000 },
  { date: daysAgo(9), montant: 205000 },
  { date: daysAgo(8), montant: 175000 },
  { date: daysAgo(7), montant: 142000 },
  { date: daysAgo(6), montant: 168000 },
  { date: daysAgo(5), montant: 201000 },
  { date: daysAgo(4), montant: 187000 },
  { date: daysAgo(3), montant: 154000 },
  { date: daysAgo(2), montant: 226000 },
  { date: daysAgo(1), montant: 179000 },
  { date: daysAgo(0), montant: 96000 },
]
