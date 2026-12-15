import React, { useEffect } from 'react'
import { Dialog } from 'primereact/dialog'
import { ensureStarOilFonts } from './Exportpdf'

interface ExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  exporting?: boolean
  exportLabel?: string
  dialogWidth?: string
  onExport: () => void
  children: React.ReactNode
}

/** Prévisualisation réduite d'un élément à taille réelle. */
export function Scaled({
  width,
  height,
  scale,
  children,
}: {
  width: number
  height: number
  scale: number
  children: React.ReactNode
}) {
  return (
    <div style={{ width: width * scale, height: height * scale, flex: 'none' }}>
      <div
        style={{
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** Dialogue PrimeReact partagé par les aperçus de carte et de ticket. */
export default function ExportDialog({
  open,
  onOpenChange,
  title,
  description,
  exporting = false,
  exportLabel = 'Exporter en PDF',
  dialogWidth = 'min(600px, calc(100vw - 32px))',
  onExport,
  children,
}: ExportDialogProps) {
  useEffect(() => {
    ensureStarOilFonts()
  }, [])

  return (
    <Dialog
      visible={open}
      onHide={() => onOpenChange(false)}
      modal
      dismissableMask
      closeOnEscape
      closable={false}
      draggable={false}
      resizable={false}
      header={
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, width: '100%' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</h2>
            {description && (
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#5A4B72' }}>{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Fermer"
            style={{
              border: 0,
              background: 'transparent',
              fontSize: 22,
              lineHeight: 1,
              cursor: 'pointer',
              color: '#5A4B72',
              alignSelf: 'flex-start',
            }}
          >
            ×
          </button>
        </div>
      }
      footer={
        <div style={{ padding: '8px 24px 18px', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            style={{
              padding: '10px 18px',
              borderRadius: 999,
              border: '1px solid #CFC6DD',
              background: '#fff',
              color: '#2A0D4C',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={exporting}
            style={{
              padding: '10px 20px',
              borderRadius: 999,
              border: 0,
              background: '#FF5A1F',
              color: '#2A0D4C',
              fontWeight: 700,
              cursor: exporting ? 'wait' : 'pointer',
              opacity: exporting ? 0.7 : 1,
            }}
          >
            {exporting ? 'Génération…' : exportLabel}
          </button>
        </div>
      }
      style={{
        width: dialogWidth,
        maxHeight: '92vh',
        background: '#fff',
        borderRadius: 16,
        boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
        fontFamily: "'Poppins', system-ui, sans-serif",
        color: '#2A0D4C',
      }}
      maskStyle={{ background: 'rgba(23,17,31,0.6)' }}
      headerStyle={{ padding: '18px 24px 8px' }}
      contentStyle={{
        padding: '12px 24px',
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        background: '#F3F0F7',
        margin: '8px 0',
      }}
    >
      {children}
    </Dialog>
  )
}
