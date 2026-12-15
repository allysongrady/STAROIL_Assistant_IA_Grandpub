// Barrel file: customer claims (reclamations) services.
export {
  createCustomerClaim,
  deleteCustomerClaim,
  getCustomerClaim,
  getReclamationsErrorMessage,
  listCustomerClaims,
  patchCustomerClaim,
  replaceCustomerClaim,
} from './claimsService'
export type { CustomerClaim, CustomerClaimCreate, CustomerClaimPatch } from './claimsService'
export { getReclamationStats } from './reclamationStats'
export type { ReclamationStats } from './reclamationStats'
export { API_BASE, RECLAMATIONS_PATH, RECLAMATIONS_URL } from './reclamationsConfig'
