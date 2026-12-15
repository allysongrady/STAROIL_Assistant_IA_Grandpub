// Contrats du module Incidents (formulaire de création unique).
//
// Les valeurs de type/catégorie sont celles du contrat backend partagé
// (`contract.ts`), afin qu'aucune traduction UI ne puisse produire une valeur
// refusée par l'API. Le statut, lui, est résolu depuis le référentiel.

import type {
  ReclamationSubject,
  TicketCategorie,
  TicketTypeIncident,
} from './contract'

export type TypeIncident = TicketTypeIncident
export type CategorieTechnique = TicketCategorie
export type CategorieReclamation = ReclamationSubject

export interface IncidentFormValues {
  type_incident: TypeIncident | ''
  categorie: CategorieTechnique | ''
  station: string
  pompe: string
  autre_categorie: string
  categorie_reclamation: CategorieReclamation | ''
  transaction_id: string
  paiement_id: string
  autre: string
  description: string
  /** Un seul fichier optionnel (aperçu et validation côté navigateur). */
  piece_jointe: File | null
}

export interface PompeOption {
  id: string
  label: string
  station: string
}

export interface Incident {
  id: string
  reference: string
  status: string
  date: string
}
