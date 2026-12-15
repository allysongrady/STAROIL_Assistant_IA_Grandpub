import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'

export interface PdfPage {
  /** Nœud DOM à taille réelle (non transformé) à capturer */
  node: HTMLElement
  /** Dimensions de la page PDF en millimètres */
  widthMm: number
  heightMm: number
}

const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Poppins:wght@400;500;600;700&display=swap'

/** Charge Poppins + IBM Plex Mono une seule fois (nécessaire au rendu et au PDF). */
export function ensureStarOilFonts() {
  if (typeof document === 'undefined') return
  if (document.getElementById('star-oil-fonts')) return
  const link = document.createElement('link')
  link.id = 'star-oil-fonts'
  link.rel = 'stylesheet'
  link.href = FONTS_HREF
  document.head.appendChild(link)
}

/** Capture chaque nœud et l'ajoute comme page d'un PDF, puis le télécharge. */
export async function exportNodesToPdf(pages: PdfPage[], filename: string) {
  if (!pages.length) return
  if (document.fonts?.ready) await document.fonts.ready

  let pdf: jsPDF | null = null

  for (const page of pages) {
    const canvas = await html2canvas(page.node, {
      scale: 3, // ~300 dpi pour une carte CR80
      backgroundColor: null,
      useCORS: true,
      logging: false,
    })
    const img = canvas.toDataURL('image/png')
    const orientation = page.widthMm > page.heightMm ? 'landscape' : 'portrait'

    if (!pdf) {
      pdf = new jsPDF({ orientation, unit: 'mm', format: [page.widthMm, page.heightMm] })
    } else {
      pdf.addPage([page.widthMm, page.heightMm], orientation)
    }
    pdf.addImage(img, 'PNG', 0, 0, page.widthMm, page.heightMm)
  }

  pdf?.save(filename)
}