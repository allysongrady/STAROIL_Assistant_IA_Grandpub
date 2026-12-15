// Optimizes the static assets used by the authentication screens.
//
//   node scripts/optimize-images.mjs
//
// The split-view auth layout shows a photo on the left panel (44vw) and the
// Star Oil logo. Both are re-encoded as WebP so the auth pages download a few
// tens of KB instead of the original 612 KB JPEG / 75 KB PNG.
import path from 'node:path'
import { stat } from 'node:fs/promises'
import sharp from 'sharp'

const IMAGES_DIR = path.resolve('src/assets/images')

const JOBS = [
  {
    // Left panel photo: two widths, picked through `srcset` + `sizes="44vw"`,
    // so a phone never downloads more than the small variant (and `loading="
    // lazy"` keeps it off the mobile budget entirely: the panel is `hidden`).
    source: 'base.jpg',
    outputs: [
      { file: 'auth-panel-800.webp', width: 800 },
      { file: 'auth-panel-1280.webp', width: 1280 },
    ],
    webp: { quality: 70, effort: 5 },
  },
  {
    source: 'logostaroil.png',
    outputs: [{ file: 'logostaroil.webp' }],
    webp: { quality: 90, alphaQuality: 90, effort: 5 },
  },
]

function kiloBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`
}

async function fileSize(filePath) {
  return kiloBytes((await stat(filePath)).size)
}

for (const job of JOBS) {
  const input = path.join(IMAGES_DIR, job.source)
  const before = await fileSize(input)

  for (const output of job.outputs) {
    const target = path.join(IMAGES_DIR, output.file)
    const pipeline = sharp(input)

    if (output.width) {
      pipeline.resize({ width: output.width, withoutEnlargement: true })
    }

    const info = await pipeline.webp(job.webp).toFile(target)

    console.log(
      `${job.source} (${before}) -> ${output.file}: ` +
        `${kiloBytes(info.size)}, ${info.width}x${info.height}`,
    )
  }
}
