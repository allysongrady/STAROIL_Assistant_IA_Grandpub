import { useClientPaths } from './useClientPaths'

/**
 * Points d'entrée des pages partagées dans l'espace client actif.
 *
 * Historiquement limité à l'espace entreprise, ce hook s'appuie désormais sur
 * `useClientPaths()` et renvoie aussi les chemins de l'espace particulier.
 * Les clés et la sémantique (`undefined` quand la variante ne possède pas la
 * route) sont conservées pour ne pas modifier les appelants.
 */
export function useSpaceRoutes() {
  return useClientPaths()
}
