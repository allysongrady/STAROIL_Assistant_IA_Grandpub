// Alias du contrat partagé (endpoints /clients/moi/transactions/).
// Source unique : src/services/transactions.
export type {
  MyTransaction as ClientTransaction,
  MyTransactionStatut as ClientTransactionStatut,
  MyTransactionTentative as ClientTransactionTentative,
} from '@/services/transactions'
