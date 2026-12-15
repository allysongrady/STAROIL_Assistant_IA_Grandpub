// Hooks React Query du module Fidélité particulier.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { echangerRecompense, getMyFidelite } from '../services'

export const myFideliteQueryKeys = {
  fidelite: ['client-moi', 'fidelite'] as const,
}

export function useMyFidelite() {
  return useQuery({ queryKey: myFideliteQueryKeys.fidelite, queryFn: getMyFidelite })
}

export function useEchangerRecompense() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (recompenseId: string) => echangerRecompense({ recompense_id: recompenseId }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: myFideliteQueryKeys.fidelite })
    },
  })
}
