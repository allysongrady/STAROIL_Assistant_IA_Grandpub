import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const localeDirectory = path.join('src', 'locales')
const sourceDirectory = 'src'
const languages = ['fr', 'en']
const catalogs = Object.fromEntries(
  languages.map((language) => [
    language,
    JSON.parse(
      fs.readFileSync(path.join(localeDirectory, `${language}.json`), 'utf8'),
    ),
  ]),
)

function flatten(value, prefix = '') {
  return Object.entries(value).flatMap(([key, entry]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key
    return entry !== null && typeof entry === 'object' && !Array.isArray(entry)
      ? flatten(entry, fullKey)
      : [[fullKey, entry]]
  })
}

const flattenedCatalogs = Object.fromEntries(
  languages.map((language) => [language, new Map(flatten(catalogs[language]))]),
)
const failures = []

for (const [key, value] of flattenedCatalogs.fr) {
  if (!flattenedCatalogs.en.has(key)) {
    failures.push(`Missing from en: ${key}`)
  }
  if (typeof value !== 'string' || value.trim() === '') {
    failures.push(`Empty or non-text translation in fr: ${key}`)
  }
}

for (const [key, value] of flattenedCatalogs.en) {
  if (!flattenedCatalogs.fr.has(key)) {
    failures.push(`Missing from fr: ${key}`)
  }
  if (typeof value !== 'string' || value.trim() === '') {
    failures.push(`Empty or non-text translation in en: ${key}`)
  }
}

const usedKeys = new Set()
const dynamicPrefixes = new Set()

function isTranslationCall(node) {
  if (!ts.isCallExpression(node)) return false
  const expression = node.expression
  return (
    (ts.isIdentifier(expression) && expression.text === 't') ||
    (ts.isPropertyAccessExpression(expression) && expression.name.text === 't')
  )
}

function visitSourceFile(filePath) {
  const sourceText = fs.readFileSync(filePath, 'utf8')
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
  )

  function visit(node) {
    if (isTranslationCall(node)) {
      const argument = node.arguments[0]
      if (argument && ts.isStringLiteralLike(argument)) {
        usedKeys.add(argument.text)
      } else if (argument && ts.isTemplateExpression(argument)) {
        if (argument.head.text.endsWith('.')) {
          dynamicPrefixes.add(argument.head.text.slice(0, -1))
        }
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
}

function visitDirectory(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      visitDirectory(entryPath)
    } else if (/\.(?:ts|tsx|js|jsx)$/.test(entry.name)) {
      visitSourceFile(entryPath)
    }
  }
}

function hasKey(catalog, key) {
  return key.split('.').every((part) => {
    if (
      catalog === null ||
      typeof catalog !== 'object' ||
      !Object.prototype.hasOwnProperty.call(catalog, part)
    ) {
      return false
    }
    catalog = catalog[part]
    return true
  })
}

visitDirectory(sourceDirectory)

for (const key of usedKeys) {
  for (const language of languages) {
    if (!hasKey(catalogs[language], key)) {
      failures.push(`Used key missing from ${language}: ${key}`)
    }
  }
}

for (const prefix of dynamicPrefixes) {
  for (const language of languages) {
    const value = prefix.split('.').reduce(
      (current, part) =>
        current && typeof current === 'object' ? current[part] : undefined,
      catalogs[language],
    )
    if (!value || typeof value !== 'object' || Object.keys(value).length === 0) {
      failures.push(`Dynamic key prefix missing from ${language}: ${prefix}`)
    }
  }
}

if (failures.length > 0) {
  console.error(`i18n check failed with ${failures.length} issue(s):`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exitCode = 1
} else {
  console.log(
    `i18n check passed: ${usedKeys.size} literal keys and ${dynamicPrefixes.size} dynamic prefixes checked; ${flattenedCatalogs.fr.size} shared translations.`,
  )
}
