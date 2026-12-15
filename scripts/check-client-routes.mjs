#!/usr/bin/env node
// Vérifie la cohérence registre des modules ↔ menu ↔ routes ↔ lazyPages.
//
// Contrôles :
//   1. chaque module routable d'une variante apparaît dans le menu (visible ou
//      `hidden`) pour cette variante ;
//   2. aucun chemin n'est déclaré deux fois pour la même variante ;
//   3. chaque chemin du menu est déclaré dans `AppRouter.tsx` ;
//   4. chaque import de `lazyPages.ts` pointe vers un fichier existant ;
//   5. les invariants d'accès (rôles) tiennent : conducteur = profil seul,
//      gestionnaire de flotte sans transactions/utilisateurs, directeur
//      financier sans flotte/supports, particulier sans rôle fonctionnel ;
//   6. chaque module du registre pointe vers un dossier réel de
//      `src/pages/client`, et `src/pages/entreprise` / `src/pages/particulier`
//      n'existent plus.
//
// Usage : node scripts/check-client-routes.mjs
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')

const problems = []
const fail = (message) => problems.push(message)

// ---------------------------------------------------------------------------
// 1. Compile le registre et le menu en CommonJS pour les inspecter.
// ---------------------------------------------------------------------------
const outDir = path.join(root, '.tmp', 'menu')
execSync('npx tsc -p scripts/tsconfig.menu-check.json', {
  cwd: root,
  stdio: 'inherit',
})
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(path.join(outDir, 'package.json'), '{"type":"commonjs"}')

const require = createRequire(import.meta.url)
const Module = require('node:module')
const resolveFilename = Module._resolveFilename
Module._resolveFilename = function patchedResolve(request, ...args) {
  if (request.startsWith('@/')) {
    return resolveFilename.call(this, path.join(outDir, request.slice(2)), ...args)
  }
  return resolveFilename.call(this, request, ...args)
}

const { MENU, flattenMenu } = require(path.join(outDir, 'navigation', 'menuConfig.js'))
const { CLIENT_MODULES } = require(path.join(outDir, 'config', 'clientModules.js'))
const { accessibleModules } = require(path.join(outDir, 'lib', 'access.js'))
const { ROUTE_PATHS } = require(path.join(outDir, 'routes', 'routes.js'))

/** Contexte d'accès représentatif de chaque variante d'URL. */
const VARIANT_CONTEXT = {
  entreprise: { type: 'entreprise', role: null },
  gestionnaireFlotte: { type: 'entreprise', role: 'fleetManager' },
  directeurFinancier: { type: 'entreprise', role: 'financeDirector' },
  particulier: { type: 'particulier', role: null },
}

const client = ROUTE_PATHS.client
const VARIANT_ROOT = {
  entreprise: client.entreprise.root,
  gestionnaireFlotte: client.gestionnaireFlotte.root,
  directeurFinancier: client.directeurFinancier.root,
  particulier: client.particulier.root,
}

// ---------------------------------------------------------------------------
// 2. Couverture registre → menu, par variante.
// ---------------------------------------------------------------------------
const menuItems = flattenMenu(MENU)
const menuPaths = new Map(menuItems.map((item) => [item.path, item]))

for (const module of CLIENT_MODULES) {
  for (const [variant, modulePath] of Object.entries(module.paths)) {
    const context = VARIANT_CONTEXT[variant]
    if (!context) {
      fail(`Module "${module.id}": variante inconnue "${variant}"`)
      continue
    }

    const reachable = accessibleModules(context).some((item) => item.id === module.id)
    if (!reachable) continue

    const entry = menuPaths.get(modulePath)
    if (!entry) {
      fail(
        `Module "${module.id}" (${variant}) : chemin ${modulePath} absent du menu ` +
          `(ajouter une entrée, éventuellement "hidden")`,
      )
      continue
    }
    if (entry.moduleId !== module.id) {
      fail(
        `Chemin ${modulePath} déclaré pour "${entry.moduleId}" dans le menu ` +
          `mais pour "${module.id}" dans le registre`,
      )
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Unicité des chemins par variante.
// ---------------------------------------------------------------------------
for (const variant of Object.keys(VARIANT_ROOT)) {
  const seen = new Map()
  for (const module of CLIENT_MODULES) {
    const modulePath = module.paths[variant]
    if (!modulePath) continue
    if (seen.has(modulePath)) {
      fail(`Chemin ${modulePath} (${variant}) déclaré par "${seen.get(modulePath)}" et "${module.id}"`)
    } else {
      seen.set(modulePath, module.id)
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Chaque chemin client est déclaré dans AppRouter.tsx.
// ---------------------------------------------------------------------------
/** Extrait le contenu de chaque `path={...}` (accolades imbriquées gérées). */
function extractPathExpressions(source) {
  const expressions = []
  const marker = 'path={'
  let index = source.indexOf(marker)
  while (index !== -1) {
    let depth = 0
    let cursor = index + marker.length - 1
    for (; cursor < source.length; cursor += 1) {
      const char = source[cursor]
      if (char === '{') depth += 1
      else if (char === '}') {
        depth -= 1
        if (depth === 0) break
      }
    }
    expressions.push(source.slice(index + marker.length, cursor))
    index = source.indexOf(marker, cursor)
  }
  return expressions
}

const routerSource = read('src/routes/AppRouter.tsx')
const pathExpressions = extractPathExpressions(routerSource)
const declares = (token) => pathExpressions.some((expression) => expression.includes(token))

/** `client.entreprise.notifications` → `entreprise.notifications`. */
function tokenFor(value) {
  const prefix = `${client.root}/`
  let best = null
  const walk = (node, trail) => {
    for (const [key, child] of Object.entries(node)) {
      if (typeof child === 'string') {
        if (child === value) best = trail.concat(key)
      } else if (child && typeof child === 'object') {
        walk(child, trail.concat(key))
      }
    }
  }
  walk(client, [])
  if (!best) return null
  void prefix
  return best.join('.')
}

for (const item of menuItems) {
  const token = tokenFor(item.path)
  if (!token) {
    fail(`Chemin de menu inconnu de ROUTE_PATHS : ${item.path}`)
    continue
  }
  if (!declares(token)) {
    fail(`Chemin ${item.path} absent de AppRouter.tsx (attendu : path={${token}})`)
  }
}

// ---------------------------------------------------------------------------
// 5. Les imports de lazyPages.ts existent.
// ---------------------------------------------------------------------------
const lazySource = read('src/routes/lazyPages.ts')
const importPattern = /import\('(@\/[^']+)'\)/g
const isFile = (target) =>
  fs.existsSync(target) && fs.statSync(target).isFile()

const isResolvable = (target) =>
  isFile(`${target}.ts`) ||
  isFile(`${target}.tsx`) ||
  isFile(path.join(target, 'index.ts')) ||
  isFile(path.join(target, 'index.tsx'))

for (const match of lazySource.matchAll(importPattern)) {
  const target = path.join(root, 'src', match[1].slice(2))
  if (!isResolvable(target)) {
    fail(`lazyPages.ts : import introuvable ${match[1]}`)
  }
}

// ---------------------------------------------------------------------------
// 5 bis. Chaque module pointe vers un dossier réel de `src/pages/client`, et
// l'ancienne arborescence par profil a définitivement disparu.
// ---------------------------------------------------------------------------
const clientPagesDir = path.join(root, 'src', 'pages', 'client')
const isDirectory = (target) => fs.existsSync(target) && fs.statSync(target).isDirectory()

for (const module of CLIENT_MODULES) {
  if (typeof module.folder !== 'string' || module.folder.length === 0) {
    fail(`Module "${module.id}" : champ "folder" manquant dans le registre`)
    continue
  }
  const folder = path.resolve(clientPagesDir, module.folder)
  if (!isDirectory(folder)) {
    fail(`Module "${module.id}" : dossier introuvable src/pages/client/${module.folder}`)
  }
}

for (const legacy of ['entreprise', 'particulier']) {
  const legacyDir = path.join(root, 'src', 'pages', legacy)
  if (fs.existsSync(legacyDir)) {
    fail(`Ancienne arborescence client encore présente : src/pages/${legacy}`)
  }
}

// ---------------------------------------------------------------------------
// 6. Invariants d'accès.
// ---------------------------------------------------------------------------
const ids = (context) => new Set(accessibleModules(context).map((module) => module.id))
const admin = ids({ type: 'entreprise', role: null })
const fleetManager = ids({ type: 'entreprise', role: 'fleetManager' })
const financeDirector = ids({ type: 'entreprise', role: 'financeDirector' })
const conductor = ids({ type: 'entreprise', role: 'conductor' })
const particulier = ids({ type: 'particulier', role: null })

const includes = (name, set, expected) => {
  for (const id of expected) {
    if (!set.has(id)) fail(`${name} : module "${id}" attendu mais inaccessible`)
  }
}
const excludes = (name, set, forbidden) => {
  for (const id of forbidden) {
    if (set.has(id)) fail(`${name} : module "${id}" accessible alors qu'il ne devrait pas`)
  }
}

includes('admin entreprise', admin, ['dashboard', 'transactions', 'commandes', 'supports', 'flotte', 'utilisateurs'])
includes('gestionnaire de flotte', fleetManager, ['dashboard', 'commandes', 'supports', 'flotte'])
excludes('gestionnaire de flotte', fleetManager, ['transactions', 'utilisateurs'])
includes('directeur financier', financeDirector, ['dashboard', 'transactions', 'commandes', 'fidelite'])
excludes('directeur financier', financeDirector, ['supports', 'flotte', 'utilisateurs'])
includes('conducteur', conductor, ['profil'])
excludes('conducteur', conductor, ['dashboard', 'transactions', 'commandes', 'flotte', 'utilisateurs'])
includes('particulier', particulier, [
  'dashboard',
  'transactions',
  'commandes',
  'supports',
  'flotte',
  'fidelite',
  'incidents',
  'notifications',
  'stations',
  'paiement',
])
excludes('particulier', particulier, ['historique', 'utilisateurs', 'justificatifs'])

// ---------------------------------------------------------------------------
// 7. Rapport.
// ---------------------------------------------------------------------------
if (problems.length > 0) {
  console.error(`\n✗ ${problems.length} incohérence(s) détectée(s) :\n`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}

const visible = menuItems.filter((item) => !item.hidden).length
const hidden = menuItems.length - visible
console.log(
  `✓ Routage client cohérent : ${CLIENT_MODULES.length} modules, ` +
    `${visible} entrées visibles, ${hidden} entrées techniques, ` +
    `${pathExpressions.length} routes déclarées.`,
)
