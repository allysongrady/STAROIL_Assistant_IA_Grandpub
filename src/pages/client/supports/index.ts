// Module Supports : cartes et tickets, recharges, transferts, commandes.
//
// Le parcours de commande est également exposé par les URLs historiques
// `/commandes` et `/commandes/:id` (hors préfixe client), conservées telles
// quelles. Les écrans restent dans ce module, car ils portent la logique
// métier des supports entreprise.
export {
  ClientSupportsPage,
  EnterpriseSupportsPage,
  ParticulierSupportsPage,
  CardDetailPage,
} from './cards'
export { SupportRechargePage } from './recharge'
export { SupportTransferPage } from './transfer'
export { CommandesPage, CommandeDetailPage } from './order'
