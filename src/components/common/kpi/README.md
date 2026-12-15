# Moteur KPI

Un module décrit ses métriques et sa source sans déplacer les calculs dans ses pages. Pour ajouter une métrique, déclarer sa définition, créer le module avec `defineKpiModule`, puis lire `useKpiStats(module, { period, filters })`.

```ts
export const incidentKpis = defineKpiModule({
  key: 'incidents',
  definitions: [{ id: 'created', metric: { kind: 'count', date: (incident) => incident.date }, unit: 'count', variant: 'area' }],
  source: { mode: 'local', fetchRecords: listIncidents },
})
```

| Métrique | Période/valeur |
| --- | --- |
| `count` | Enregistrements par date et par bucket. |
| `sum` | Somme d'un champ numérique par date et par bucket. |
| `stock` | Enregistrements commencés et pas encore terminés à la date évaluée. |
| `average-duration` | Durée moyenne des enregistrements terminés, en heures ou jours. |
| `ratio` | Ratio de deux métriques `count` ou `stock`, en pourcentage. |
| `distribution` | Répartition par clé, pour une carte à segments. |
| `snapshot` | Valeur de l'état courant uniquement. |

Un statut courant ne révèle pas son historique. Toute métrique qui dépendrait de changements passés de statut doit donc être un `snapshot` ; ne pas reconstruire une chronologie à partir du statut actuel.

La source locale doit retourner tous les enregistrements chevauchant la fenêtre de deux périodes, avec `total` et une limite. Si `total` dépasse le nombre reçu, les résultats sont marqués partiels. Les métriques `stock` nécessitent des dates de début et de fin qui permettent d'identifier les éléments ouverts avant la période.

Pour passer en source distante, remplacer `source` par `mode: 'remote'`. Le contrat attendu est `GET /<module>/stats/?period=7d|30d|90d` (et les filtres définis par le module), avec un JSON `Record<kpiId, KpiStat>` :

```json
{
  "created": {
    "current": 42,
    "previous": 37,
    "series": [{ "date": "2026-11-24", "value": 6 }],
    "partial": false
  }
}
```
