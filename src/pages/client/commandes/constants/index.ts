// Configuration partagée du module COMMANDES côté client connecté.
//
// IMPORTANT : ces tables décrivent la PRÉSENTATION (libellés, couleurs, icônes)
// des codes renvoyés par le Back. Elles ne décident JAMAIS de la visibilité
// d'une action : celle-ci dépend uniquement de `commande.actions_possibles`.
import type { LucideIcon } from "lucide-react";
import {
  Ban,
  CreditCard,
  Pencil,
  RotateCcw,
  Send,
  Ticket,
  Trash2,
  Wallet,
} from "lucide-react";
import type {
  CommandeActionCode,
  CommandeStatut,
  CommandeType,
} from "../types";

// -----------------------------------------------------------------------------
// Endpoints (chemins relatifs à VITE_API_BASE_URL, ex. .../api/v1)
// -----------------------------------------------------------------------------
export const COMMANDES_BASE_PATH = "/clients/commandes";
export const VEHICULES_REFERENTIEL_PATH = "/clients/vehicules";
export const MODES_REGLEMENT_PATH = "/referentiel/modes-reglement";

export type { CommandeIntOption } from "./commandeOptions";
export {
  MODES_PAIEMENT_EXIGEANT_REFERENCE,
  STATUT_COMMANDE_OPTIONS,
  deviseLabel,
  modePaiementLabel,
  referentielLabel,
  statutCommandeLabel,
  statutRefLabel,
  typeCommandeLabel,
} from "./commandeOptions";

// -----------------------------------------------------------------------------
// Statuts
// -----------------------------------------------------------------------------
export const COMMANDE_STATUT_ORDER: CommandeStatut[] = [
  "BROUILLON",
  "EN_ATTENTE",
  "SOUMISE",
  "VALIDEE",
  "REGLEE",
  "LIVREE",
  "REJETEE",
  "ANNULEE",
];

export const COMMANDE_STATUT_LABEL_KEYS: Record<CommandeStatut, string> = {
  BROUILLON: "commandesClient.statuts.BROUILLON",
  EN_ATTENTE: "commandesClient.statuts.EN_ATTENTE",
  SOUMISE: "commandesClient.statuts.SOUMISE",
  VALIDEE: "commandesClient.statuts.VALIDEE",
  REGLEE: "commandesClient.statuts.REGLEE",
  LIVREE: "commandesClient.statuts.LIVREE",
  REJETEE: "commandesClient.statuts.REJETEE",
  ANNULEE: "commandesClient.statuts.ANNULEE",
};

// Classes de couleur du badge de statut (fond + texte + bordure).
export const COMMANDE_STATUT_CLASSES: Record<CommandeStatut, string> = {
  BROUILLON:
    "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  EN_ATTENTE:
    "border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300",
  SOUMISE:
    "border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300",
  VALIDEE:
    "border-violet-300 bg-violet-100 text-violet-700 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-300",
  REGLEE:
    "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300",
  LIVREE:
    "border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  REJETEE:
    "border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300",
  ANNULEE:
    "border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
};

// -----------------------------------------------------------------------------
// Types de commande
// -----------------------------------------------------------------------------
export const COMMANDE_TYPE_ORDER: CommandeType[] = [
  "CARTES",
  "TICKETS",
  "RECHARGE",
];

export const COMMANDE_TYPE_LABEL_KEYS: Record<CommandeType, string> = {
  CARTES: "commandesClient.types.CARTES",
  TICKETS: "commandesClient.types.TICKETS",
  RECHARGE: "commandesClient.types.RECHARGE",
};

export const COMMANDE_TYPE_ICONS: Record<CommandeType, LucideIcon> = {
  CARTES: CreditCard,
  TICKETS: Ticket,
  RECHARGE: Wallet,
};

// -----------------------------------------------------------------------------
// Actions (présentation uniquement)
// -----------------------------------------------------------------------------
export const COMMANDE_ACTION_CODES: CommandeActionCode[] = [
  "SOUMETTRE",
  "MODIFIER",
  "SUPPRIMER",
  "ANNULER",
  "RECOMMENCER",
];

export interface CommandeActionMeta {
  labelKey: string;
  icon: LucideIcon;
  variant: "default" | "secondary" | "outline" | "destructive" | "ghost";
  /** L'action ouvre une confirmation avant d'être exécutée. */
  confirm?: boolean;
  confirmTitleKey?: string;
  confirmDescriptionKey?: string;
  /** La confirmation est présentée comme dangereuse. */
  destructive?: boolean;
  successKey?: string;
  errorKey?: string;
}

export const COMMANDE_ACTION_META: Record<
  CommandeActionCode,
  CommandeActionMeta
> = {
  SOUMETTRE: {
    labelKey: "commandesClient.actions.soumettre",
    icon: Send,
    variant: "default",
    confirm: true,
    confirmTitleKey: "commandesClient.actions.confirm.soumettreTitle",
    confirmDescriptionKey:
      "commandesClient.actions.confirm.soumettreDescription",
    successKey: "commandesClient.actions.success.soumettre",
    errorKey: "commandesClient.actions.error.soumettre",
  },
  MODIFIER: {
    labelKey: "commandesClient.actions.modifier",
    icon: Pencil,
    variant: "outline",
  },
  SUPPRIMER: {
    labelKey: "commandesClient.actions.supprimer",
    icon: Trash2,
    variant: "destructive",
    confirm: true,
    confirmTitleKey: "commandesClient.actions.confirm.supprimerTitle",
    confirmDescriptionKey:
      "commandesClient.actions.confirm.supprimerDescription",
    destructive: true,
    successKey: "commandesClient.actions.success.supprimer",
    errorKey: "commandesClient.actions.error.supprimer",
  },
  ANNULER: {
    labelKey: "commandesClient.actions.annuler",
    icon: Ban,
    variant: "destructive",
    confirm: true,
    confirmTitleKey: "commandesClient.actions.confirm.annulerTitle",
    confirmDescriptionKey: "commandesClient.actions.confirm.annulerDescription",
    destructive: true,
    successKey: "commandesClient.actions.success.annuler",
    errorKey: "commandesClient.actions.error.annuler",
  },
  RECOMMENCER: {
    labelKey: "commandesClient.actions.recommencer",
    icon: RotateCcw,
    variant: "outline",
    confirm: true,
    confirmTitleKey: "commandesClient.actions.confirm.recommencerTitle",
    confirmDescriptionKey:
      "commandesClient.actions.confirm.recommencerDescription",
    successKey: "commandesClient.actions.success.recommencer",
    errorKey: "commandesClient.actions.error.recommencer",
  },
};
