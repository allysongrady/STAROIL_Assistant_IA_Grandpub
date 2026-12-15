// Ticket électronique — même style que le back-office
// (star_oil_frontend/.../commandes/components/TicketDialogeu.tsx) :
// ticket vertical 420×940, bords dentelés, perforation, QR scannable.
//
// QR : `qr_code_data` du support (UUID) rendu côté client ; c'est la valeur
// que POST /ventes/transactions/verifier-qr/ résout en station.
import React, { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import QRCode from 'react-qr-code'
import ExportDialog, { Scaled } from '@/pages/client/supports/order/components/ExportDialog'
import { exportNodesToPdf } from '@/pages/client/supports/order/components/Exportpdf'
import { formatDate } from '@/utils'
import type { UiSupport } from './supportMapping'

interface TicketFaceData {
  code: string
  qrCodeData?: string | null
  montant: number
  devise: string
  client: string
  lignes: { label: string; value: string }[]
  utilisation: string
}

const W = 420
const H = 940
const STAR = '24,2 30,18 47,18 33,28 38,45 24,35 10,45 15,28 1,18 18,18'
const TEETH = 17 // 340 / 20

function Zigzag({ position }: { position: 'top' | 'bottom' }) {
  return (
    <svg
      aria-hidden="true"
      width={340}
      height={12}
      viewBox="0 0 340 12"
      style={{ display: 'block' }}
    >
      {Array.from({ length: TEETH }, (_, i) => (
        <polygon
          key={i}
          points={
            position === 'top'
              ? `${i * 20},12 ${i * 20 + 10},0 ${i * 20 + 20},12`
              : `${i * 20},0 ${i * 20 + 10},12 ${i * 20 + 20},0`
          }
          fill="#FFFFFF"
        />
      ))}
    </svg>
  )
}

function TicketFace({ ticket }: { ticket: TicketFaceData }) {
  const { t } = useTranslation()
  const row: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 16,
  }
  const k: React.CSSProperties = { color: '#5A4B72' }
  const v: React.CSSProperties = { fontWeight: 600, textAlign: 'right' }
  const montant = ticket.montant.toLocaleString('fr-FR')

  return (
    <div
      style={{
        width: W,
        height: H,
        boxSizing: 'border-box',
        background: '#E7E2EE',
        padding: '28px 40px',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'Poppins', sans-serif",
        color: '#2A0D4C',
      }}
    >
      <Zigzag position="top" />

      <div
        style={{
          background: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* En-tête */}
        <div
          style={{
            background: '#2A0D4C',
            color: '#FFFFFF',
            padding: '22px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg aria-hidden="true" width={38} height={38} viewBox="0 0 48 48">
              <polygon points={STAR} fill="#FF5A1F" />
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1 }}>
                Star Oil
              </div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 500,
                  letterSpacing: 5,
                  color: '#D9C8F0',
                }}
              >
                ENERGY
              </div>
            </div>
          </div>
          <div
            style={{
              background: '#FF5A1F',
              color: '#2A0D4C',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 2,
              padding: '7px 12px',
              borderRadius: 999,
            }}
          >
            {t('cardsTickets.ticketFace.badge')}
          </div>
        </div>

        {/* Montant */}
        <div
          style={{
            padding: '24px 24px 8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: 3,
              color: '#5A4B72',
            }}
          >
            {t('cardsTickets.ticketFace.kind')}
          </div>
          <div style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.1 }}>
            {montant}{' '}
            <span style={{ fontSize: 20, fontWeight: 600 }}>{ticket.devise}</span>
          </div>
          <div
            style={{
              width: 56,
              height: 4,
              background: '#FF5A1F',
              borderRadius: 2,
              marginTop: 6,
            }}
          />
        </div>

        {/* Détails */}
        <div
          style={{
            padding: '16px 24px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            fontSize: 13,
          }}
        >
          {ticket.lignes.map((ligne) => (
            <div key={ligne.label} style={row}>
              <span style={k}>{ligne.label}</span>
              <span style={v}>{ligne.value}</span>
            </div>
          ))}
          <div style={row}>
            <span style={k}>{t('cardsTickets.ticketFace.usage')}</span>
            <span style={v}>{ticket.utilisation}</span>
          </div>
        </div>

        {/* Perforation */}
        <div
          style={{
            position: 'relative',
            height: 24,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: -12,
              top: 0,
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: '#E7E2EE',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: -12,
              top: 0,
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: '#E7E2EE',
            }}
          />
          <div
            style={{
              flex: 1,
              margin: '0 20px',
              borderTop: '2px dashed #B9AECB',
            }}
          />
        </div>

        {/* QR */}
        <div
          style={{
            padding: '20px 24px 8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: 2,
              color: '#5A4B72',
            }}
          >
            {t('cardsTickets.ticketFace.scanBy')}
          </div>
          <div
            style={{
              width: 232,
              height: 232,
              boxSizing: 'border-box',
              padding: 14,
              background: '#FFFFFF',
              border: '2px solid #2A0D4C',
              borderRadius: 16,
            }}
          >
            {ticket.qrCodeData ? (
              <QRCode value={ticket.qrCodeData} size={198} fgColor="#2A0D4C" />
            ) : (
              <div
                style={{
                  width: 198,
                  height: 198,
                  display: 'grid',
                  placeItems: 'center',
                  color: '#5A4B72',
                  fontSize: 13,
                }}
              >
                {t('cardsTickets.ticketFace.qrUnavailable')}
              </div>
            )}
          </div>
          <div
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: 3,
            }}
          >
            {ticket.code}
          </div>
        </div>

        <div
          style={{
            padding: '14px 24px 26px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            fontSize: 12,
            lineHeight: 1.5,
            color: '#5A4B72',
          }}
        >
          <div>{t('cardsTickets.ticketFace.footer1')}</div>
          <div>{t('cardsTickets.ticketFace.footer2')}</div>
        </div>
      </div>

      <Zigzag position="bottom" />
    </div>
  )
}

function toFaceData(ticket: UiSupport, t: (key: string) => string, devise: string): TicketFaceData {
  const lignes: { label: string; value: string }[] = [
    {
      label: t('cardsTickets.ticketFace.client'),
      value: ticket.client_display || '—',
    },
  ]
  const vehicule = ticket.vehicule_display?.trim()
  if (vehicule) {
    lignes.push({ label: t('cardsTickets.ticketFace.vehicle'), value: vehicule })
  }
  const carte = ticket.numero_carte?.trim()
  if (carte) {
    lignes.push({ label: t('cardsTickets.ticketFace.card'), value: carte })
  }
  lignes.push({
    label: t('cardsTickets.ticketFace.validUntil'),
    value: ticket.date_expiration ? formatDate(ticket.date_expiration) : '—',
  })
  return {
    code: ticket.numero_unique,
    qrCodeData: ticket.qr_code_data,
    montant: Number(ticket.solde_montant) || 0,
    devise,
    client: ticket.client_display || '',
    lignes,
    utilisation: t('cardsTickets.ticketFace.usageSingle'),
  }
}

interface Props {
  ticket: UiSupport | null
  devise?: string
  onOpenChange: (open: boolean) => void
}

export function TicketDialogeu({ ticket, devise = 'BIF', onOpenChange }: Props) {
  const { t } = useTranslation()
  const data = useMemo(
    () => (ticket ? toFaceData(ticket, t, devise) : null),
    [ticket, t, devise],
  )
  const ref = useRef<HTMLDivElement>(null)
  const [exporting, setExporting] = useState(false)

  const handleExport = async () => {
    if (!ref.current || !data) return
    setExporting(true)
    try {
      // Largeur 80 mm (rouleau thermique), hauteur proportionnelle
      await exportNodesToPdf(
        [{ node: ref.current, widthMm: 80, heightMm: (80 * H) / W }],
        `ticket-${data.code}.pdf`,
      )
    } finally {
      setExporting(false)
    }
  }

  return (
    <ExportDialog
      open={ticket !== null}
      onOpenChange={onOpenChange}
      title={t('cardsTickets.ticketDetailTitle')}
      description={data ? `${data.client} · ${data.code}` : undefined}
      exporting={exporting}
      onExport={() => void handleExport()}
      dialogWidth="min(560px, calc(100vw - 32px))"
    >
      {data && (
        <>
          <Scaled width={W} height={H} scale={0.62}>
            <TicketFace ticket={data} />
          </Scaled>
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: -10000,
              top: 0,
              pointerEvents: 'none',
            }}
          >
            <div ref={ref} style={{ width: W, height: H }}>
              <TicketFace ticket={data} />
            </div>
          </div>
        </>
      )}
    </ExportDialog>
  )
}

export default TicketDialogeu
