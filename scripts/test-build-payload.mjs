#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const toModuleUrl = (code) => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
const transpile = (source, fileName) =>
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      verbatimModuleSyntax: true,
    },
    fileName,
  }).outputText

const payloadPath = path.join(root, 'src', 'services', 'incidents', 'payload.ts')
const payloadUrl = toModuleUrl(transpile(fs.readFileSync(payloadPath, 'utf8'), payloadPath))
const { buildPayload, buildDescription, toRequestBody, FIELD_NAMES } = await import(payloadUrl)

const baseValues = {
  type_incident: '',
  categorie: '',
  station: '',
  pompe: '',
  autre_categorie: '',
  objet: '',
  transaction_id: '',
  autre: '',
  description: 'Le distributeur ne délivre pas de carburant.',
  piece_jointe: null,
}

const labels = {
  autreCategorie: 'Précision',
  objet: 'Objet',
  autre: 'Sujet',
}

const FORBIDDEN_KEYS = ['user_id', 'statut_ticket_id', 'date_ouverture', 'date_cloture']

function assertNoForbiddenKeys(payload) {
  for (const key of FORBIDDEN_KEYS) {
    assert.equal(Object.prototype.hasOwnProperty.call(payload, key), false, `clé interdite : ${key}`)
  }
}

// ---------- 1. Technique — station ----------
const t1 = buildPayload({
  ...baseValues,
  type_incident: 'technique',
  categorie: 'station',
  station: 'station-1',
  pompe: 'pompe-orpheline',
  autre_categorie: 'Orphelin',
  objet: 'Objet orphelin',
  transaction_id: 'tx-orpheline',
  autre: 'Autre orphelin',
}, { clientId: 'cli-1', labels })
assert.equal(t1.client_id, 'cli-1')
assert.equal(t1.type_incident, 'INCIDENT')
assert.equal(t1.categorie, 'STATION')
assert.equal(t1.station_id, 'station-1')
assert.equal(t1.pompe_id, null)
assert.equal(t1.transaction_id, null)
assert.equal(t1.description, 'Le distributeur ne délivre pas de carburant.')
assert.equal(t1.commentaire, null)
assert.equal(t1.montant_regularise, null)
assert.equal(t1.pieces_jointes, null)
assertNoForbiddenKeys(t1)

// ---------- 2. Technique — pompe ----------
const t2 = buildPayload({
  ...baseValues,
  type_incident: 'technique',
  categorie: 'pompe',
  station: 'station-2',
  pompe: 'pompe-3',
  autre_categorie: 'Orphelin',
  objet: 'Objet orphelin',
  autre: 'Autre orphelin',
}, { labels })
assert.equal(t2.type_incident, 'INCIDENT')
assert.equal(t2.categorie, 'POMPE')
assert.equal(t2.station_id, 'station-2')
assert.equal(t2.pompe_id, 'pompe-3')
assert.equal(t2.description, 'Le distributeur ne délivre pas de carburant.')
assertNoForbiddenKeys(t2)

// ---------- 3. Technique — autre catégorie ----------
const t3 = buildPayload({
  ...baseValues,
  type_incident: 'technique',
  categorie: 'autre',
  station: 'station-orpheline',
  pompe: 'pompe-orpheline',
  autre_categorie: '  Éclairage  ',
  objet: 'Objet orphelin',
  autre: 'Autre orphelin',
}, { labels })
assert.equal(t3.type_incident, 'INCIDENT')
assert.equal(t3.categorie, 'AUTRE')
assert.equal(t3.station_id, null)
assert.equal(t3.pompe_id, null)
assert.equal(t3.description, 'Précision : Éclairage\n\nLe distributeur ne délivre pas de carburant.')
assertNoForbiddenKeys(t3)

// ---------- 4. Réclamation avec transaction ----------
const t4 = buildPayload({
  ...baseValues,
  type_incident: 'reclamation',
  categorie: 'station-orpheline',
  station: 'station-orpheline',
  objet: '  Montant incorrect  ',
  transaction_id: 'transaction-42',
  autre: 'Autre orphelin',
}, { labels })
assert.equal(t4.type_incident, 'RECLAMATION')
assert.equal(t4.categorie, null)
assert.equal(t4.transaction_id, 'transaction-42')
assert.equal(t4.station_id, null)
assert.equal(t4.pompe_id, null)
assert.equal(t4.description, 'Objet : Montant incorrect\n\nLe distributeur ne délivre pas de carburant.')
assertNoForbiddenKeys(t4)

// ---------- 5. Réclamation sans transaction ----------
const t4b = buildPayload({ ...baseValues, type_incident: 'reclamation', objet: 'Montant incorrect' }, { labels })
assert.equal(t4b.transaction_id, null)
assert.equal(t4b.type_incident, 'RECLAMATION')

// ---------- 6. Autre ----------
const t5 = buildPayload({
  ...baseValues,
  type_incident: 'autre',
  objet: 'Objet orphelin',
  transaction_id: 'tx-orpheline',
  autre: '  Demande de renseignement  ',
}, { labels })
assert.equal(t5.type_incident, 'AUTRE')
assert.equal(t5.categorie, null)
assert.equal(t5.transaction_id, null)
assert.equal(t5.station_id, null)
assert.equal(t5.pompe_id, null)
assert.equal(t5.description, 'Sujet : Demande de renseignement\n\nLe distributeur ne délivre pas de carburant.')
assertNoForbiddenKeys(t5)

// ---------- 7. buildDescription sans préfixe ----------
assert.equal(
  buildDescription({ ...baseValues, type_incident: 'technique', categorie: 'station', station: 'station-1' }, labels),
  'Le distributeur ne délivre pas de carburant.',
)

// ---------- 8. Sans fichier : corps JSON avec null réels ----------
const bodyNoFile = toRequestBody(t5)
assert.ok(!(bodyNoFile instanceof FormData), 'sans fichier : doit être un objet JSON')
assert.equal(bodyNoFile.commentaire, null)
assert.equal(bodyNoFile.montant_regularise, null)
assert.equal(bodyNoFile.pieces_jointes, null)
assert.equal(bodyNoFile.description, t5.description)
assertNoForbiddenKeys(bodyNoFile)

// ---------- 9. Avec fichier : FormData avec File et null omis ----------
const file = typeof File === 'function'
  ? new File(['contenu'], 'justificatif.pdf', { type: 'application/pdf' })
  : new Blob(['contenu'], { type: 'application/pdf' })
const t7 = buildPayload({
  ...baseValues,
  type_incident: 'autre',
  autre: 'Demande avec justificatif',
  piece_jointe: file,
}, { labels })
const bodyWithFile = toRequestBody(t7)
assert.ok(bodyWithFile instanceof FormData, 'avec fichier : doit être un FormData')
const appendedFile = bodyWithFile.get(FIELD_NAMES.pieces_jointes)
assert.ok(appendedFile instanceof File, 'pieces_jointes doit être une instance de File')
assert.equal(appendedFile.name, file.name)
assert.equal(appendedFile.size, file.size)
for (const key of ['commentaire', 'montant_regularise', 'transaction_id', 'categorie', 'station_id', 'pompe_id']) {
  assert.equal(bodyWithFile.has(key), false, `clé null envoyée dans le FormData : ${key}`)
}
assertNoForbiddenKeys(Object.fromEntries(bodyWithFile.entries()))

// ---------- 10. Endpoint de création : POST /supervision/tickets/ ----------
const postCalls = []
globalThis.__incidentPostCalls = postCalls
const apiStubUrl = toModuleUrl(`
export class ApiError extends Error {}
export class ApiNetworkError extends Error {}
export const apiClient = {
  post(path, body) {
    globalThis.__incidentPostCalls.push({ path, body })
    return Promise.resolve({ data: { id: 'ticket-1', reference: 'INC-2026-001' } })
  },
}
`)
const servicePath = path.join(root, 'src', 'services', 'incidents', 'incidentsService.ts')
const serviceSource = fs.readFileSync(servicePath, 'utf8')
  .replace("from '@/lib'", `from '${apiStubUrl}'`)
  .replace("from './payload'", `from '${payloadUrl}'`)
assert.equal(serviceSource.includes('/clients/reclamations/'), false)
const serviceUrl = toModuleUrl(transpile(serviceSource, servicePath))
const { createIncident } = await import(serviceUrl)
const created = await createIncident(t1)
assert.equal(postCalls.length, 1)
assert.equal(postCalls[0].path, '/supervision/tickets/')
assert.deepEqual(postCalls[0].body, toRequestBody(t1))
assert.equal(created.reference, 'INC-2026-001')

console.log('✓ Payload tickets, description, pièce jointe et POST /supervision/tickets/ validés.')
