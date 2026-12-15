import React, { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import QRCode from "react-qr-code";
import { exportNodesToPdf } from "./Exportpdf";
import ExportDialog, { Scaled } from "./ExportDialog";
import logoStar from "@/assets/images/logostaroil.webp";
import { useTypesCarburantList } from "../hooks";
import { listClientSupports, getClientSupportQrCode } from "@/services/supports";
import { getCommande } from "../services";
import type { Commande } from "../types";
import {
  CARTE_VALIDITE_ANS,
  carteFromCommande,
  commandeCarteNumero,
  type TypeCarburantRef,
} from "./commandeCarte";

export interface CarteData {
  titulaire: string;
  numero: string; // ex. "7712 0004 8831 2026"
  qrCodeData?: string | null;
  qrCodeImage?: string | null; // image PNG renvoyée par le backend
  expiration: string; // recto, ex. "10/29"
  immatriculation?: string;
  carburant?: string; // ex. "Gasoil"
  reseau?: string; // ex. "Tout le réseau"
  dateEmission?: string; // verso, ex. "22-10-2026"
  dateExpiration?: string; // verso, ex. "31-10-2029"
  email?: string;
  telephone?: string;
  adresse?: string;
}

/* ---------- Données réelles : aucune carte statique ---------- */

const EMPTY = "—";

// Un champ inconnu s'affiche « — » : plus aucune valeur factice.
const EMPTY_CARTE: CarteData = {
  titulaire: EMPTY,
  numero: EMPTY,
  expiration: EMPTY,
  immatriculation: EMPTY,
  carburant: EMPTY,
  reseau: EMPTY,
  dateEmission: EMPTY,
  dateExpiration: EMPTY,
  email: EMPTY,
  telephone: EMPTY,
  adresse: EMPTY,
};

// Ignore les champs undefined/null/"" pour ne pas écraser le repli « — ».
function definedOnly<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ""),
  ) as Partial<T>;
}

// Les données du visuel sont construites par `carteFromCommande` (./commandeCarte.ts) :
// UN SEUL constructeur pour tous les points d'affichage (liste, détail).

const W = 856;
const H = 540;
const STAR = "24,2 30,18 47,18 33,28 38,45 24,35 10,45 15,28 1,18 18,18";

const PURPLE = "#4E2063";
const ORANGE = "#FF6A13";
const ORANGE_TEXT = "#E85A00";
const MAGENTA = "#A3195B";
const INK = "#17111F";
const MUTED = "#5A4B72";

const CARD_BG = "linear-gradient(160deg, #FFFFFF 0%, #F4EEF8 55%, #FBE9DD 100%)";

const range = (start: number, end: number, step: number) =>
  Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => start + i * step);

const LABEL: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: 2,
  color: MUTED,
};

const cardRoot: React.CSSProperties = {
  position: "relative",
  width: W,
  height: H,
  boxSizing: "border-box",
  overflow: "hidden",
  background: CARD_BG,
  color: INK,
  fontFamily: "'Poppins', sans-serif",
  borderRadius: 28,
};

/* ---------- Briques communes ---------- */

function Guilloche({
  circles,
  star,
}: {
  circles: { cx: number; cy: number; radii: number[] }[];
  star: string;
}) {
  return (
    <svg
      aria-hidden="true"
      style={{ position: "absolute", left: 0, top: 0 }}
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
    >
      <g fill="none" stroke={PURPLE} strokeOpacity={0.07} strokeWidth={1}>
        {circles.map((c) =>
          c.radii.map((r) => <circle key={`${c.cx}-${c.cy}-${r}`} cx={c.cx} cy={c.cy} r={r} />),
        )}
      </g>
      <polygon
        points={STAR}
        transform={star}
        fill={PURPLE}
        fillOpacity={0.04}
        stroke={PURPLE}
        strokeOpacity={0.08}
        strokeWidth={0.25}
      />
    </svg>
  );
}

function TricolorBar({ top, height }: { top: number; height: number }) {
  return (
    <div style={{ position: "absolute", left: 0, top, width: W, height, display: "flex" }}>
      <div style={{ flex: 1, background: PURPLE }} />
      <div style={{ flex: 1, background: ORANGE }} />
      <div style={{ flex: 1, background: MAGENTA }} />
    </div>
  );
}

function Field({
  label,
  value,
  valueStyle,
}: {
  label: string;
  value: React.ReactNode;
  valueStyle?: React.CSSProperties;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={LABEL}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 600, ...valueStyle }}>{value}</div>
    </div>
  );
}

function CheckItem({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, fontWeight: 500 }}>
      <svg aria-hidden="true" width={16} height={16} viewBox="0 0 16 16">
        <circle cx={8} cy={8} r={8} fill={ORANGE_TEXT} />
        <path
          d="M4.5 8.3l2.3 2.3 4.7-4.9"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{children}</span>
    </div>
  );
}

const contactItem: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10 };

/* ---------- Recto ---------- */

export function CarteRecto({ carte }: { carte: CarteData }) {
  return (
    <div style={cardRoot}>
      <Guilloche
        circles={[
          { cx: 720, cy: 400, radii: range(60, 270, 30) },
          { cx: 100, cy: 500, radii: range(50, 170, 30) },
        ]}
        star="translate(300 120) scale(9)"
      />

      {/* En-tête */}
      <img
        src={logoStar}
        alt="Star Oil"
        style={{
          position: "absolute",
          left: 44,
          top: 20,
          width: 84,
          height: 112,
          objectFit: "contain",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 150,
          top: 24,
          width: 540,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: 1, color: PURPLE, lineHeight: 1.1 }}>
          STAR OIL
        </div>
        <div style={{ fontSize: 17, fontWeight: 600, color: ORANGE_TEXT }}>
          Réseau de stations-service
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: 5, marginTop: 6 }}>
          CARTE FLOTTE
        </div>
      </div>

      {/* Puce */}
      <svg
        aria-hidden="true"
        style={{ position: "absolute", left: 732, top: 40 }}
        width={84}
        height={64}
        viewBox="0 0 84 64"
      >
        <rect x={1} y={1} width={82} height={62} rx={10} fill="#E8C46A" stroke="#A98324" strokeWidth={2} />
        <path
          d="M1 22h24v20H1M83 22H59v20h24M25 1v62M59 1v62M25 32h34"
          fill="none"
          stroke="#A98324"
          strokeWidth={2}
        />
      </svg>
      {/* Sans contact */}
      <svg
        aria-hidden="true"
        style={{ position: "absolute", left: 684, top: 48 }}
        width={32}
        height={48}
        viewBox="0 0 40 48"
        fill="none"
        stroke={PURPLE}
        strokeOpacity={0.75}
        strokeWidth={3}
        strokeLinecap="round"
      >
        <path d="M10 14c5 6 5 14 0 20" />
        <path d="M18 8c9 10 9 22 0 32" />
        <path d="M26 2c13 14 13 30 0 44" />
      </svg>

      <TricolorBar top={150} height={8} />

      {/* Champs */}
      <div style={{ position: "absolute", left: 48, top: 192 }}>
        <Field label="TITULAIRE" value={carte.titulaire} valueStyle={{ fontSize: 26 }} />
      </div>

      <div style={{ position: "absolute", left: 48, top: 268 }}>
        <Field
          label="NUMÉRO DE CARTE"
          value={carte.numero}
          valueStyle={{
            fontSize: 38,
            letterSpacing: 3,
            fontVariantNumeric: "tabular-nums",
            color: PURPLE,
          }}
        />
      </div>

      <div style={{ position: "absolute", left: 48, top: 362, display: "flex", gap: 56 }}>
        <Field label="VÉHICULE" value={carte.immatriculation ?? EMPTY} />
        <Field label="CARBURANT" value={carte.carburant ?? EMPTY} />
      </div>

      <div style={{ position: "absolute", left: 48, top: 438, display: "flex", gap: 56 }}>
        <Field label="RÉSEAU" value={carte.reseau ?? EMPTY} />
        <Field label="VALIDE JUSQU'AU" value={carte.expiration} />
      </div>

      {/* Séparateur */}
      <div
        style={{ position: "absolute", left: 600, top: 192, width: 1, height: 290, background: "#D8CEE5" }}
      />

      {/* QR code */}
      <div
        style={{
          position: "absolute",
          left: 638,
          top: 190,
          width: 170,
          height: 170,
          boxSizing: "border-box",
          padding: 14,
          background: "#FFFFFF",
          border: "1px solid #CFC6DD",
          borderRadius: 10,
        }}
      >
        {carte.qrCodeImage ? (
          <img src={carte.qrCodeImage} width={142} height={142} alt={`QR code de la carte ${carte.numero}`} />
        ) : carte.qrCodeData ? (
          // QR généré côté client à partir de l'identifiant de la carte.
          <QRCode
            value={carte.qrCodeData}
            size={142}
            level="M"
            bgColor="#FFFFFF"
            fgColor={INK}
          />
        ) : (
          <div
            style={{
              width: 142,
              height: 142,
              display: "grid",
              placeItems: "center",
              color: MUTED,
              fontSize: 12,
            }}
          >
            QR indisponible
          </div>
        )}
      </div>
      <div style={{ ...LABEL, position: "absolute", left: 638, top: 368, width: 170, textAlign: "center" }}>
        IDENTIFIANT UNIQUE
      </div>
      {/* Signature */}
      <div
        style={{
          position: "absolute",
          left: 620,
          top: 452,
          width: 188,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div style={{ borderTop: `2px solid ${INK}` }} />
        <div style={{ ...LABEL, letterSpacing: 1.5, lineHeight: 1.5 }}>
          DIRECTION COMMERCIALE
          <br />
          STAR OIL
        </div>
      </div>
    </div>
  );
}

/* ---------- Verso ---------- */

export function CarteVerso({ carte }: { carte: CarteData }) {
  return (
    <div style={cardRoot}>
      <Guilloche
        circles={[
          { cx: 100, cy: 120, radii: range(50, 170, 30) },
          { cx: 760, cy: 160, radii: range(60, 210, 30) },
        ]}
        star="translate(300 40) scale(9)"
      />

      <TricolorBar top={0} height={8} />

      {/* Marque */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 40,
          width: W,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
        }}
      >
        <img
          src={logoStar}
          alt="Star Oil"
          style={{ width: 112, height: 150, objectFit: "contain" }}
        />
        <div style={{ width: 4, height: 120, background: ORANGE }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: 1, color: PURPLE, lineHeight: 1.1 }}>
            STAR OIL
          </div>
          <div style={{ fontSize: 17, fontWeight: 600, color: ORANGE_TEXT }}>
            Réseau de stations-service
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: 4, marginTop: 4 }}>
            CARTE FLOTTE
          </div>
        </div>
      </div>

      {/* Carburant / dates */}
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 241,
          width: 760,
          boxSizing: "border-box",
          paddingBottom: 10,
          borderBottom: "2px solid #2A2340",
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 24,
        }}
      >
        <Field label="CARBURANT" value={carte.carburant ?? EMPTY} />
        <Field label="DATE D'ÉMISSION" value={carte.dateEmission ?? EMPTY} />
        <Field label="DATE D'EXPIRATION" value={carte.dateExpiration ?? EMPTY} />
      </div>

      {/* Conditions */}
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 312,
          width: 440,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5 }}>VALIDITÉ ET CONDITIONS</div>
        <CheckItem>Carte valable {CARTE_VALIDITE_ANS} ans à compter de la date d'émission</CheckItem>
        <CheckItem>Strictement personnelle et non cessable</CheckItem>
        <CheckItem>Utilisable avec le code PIN dans tout le réseau Star Oil</CheckItem>
      </div>

      {/* Signature */}
      <div
        style={{
          position: "absolute",
          left: 560,
          top: 312,
          width: 248,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5 }}>SIGNATURE DU TITULAIRE</div>
        <div
          style={{
            height: 62,
            background: "#FFFFFF",
            border: "1px solid #CFC6DD",
            borderRadius: 6,
          }}
        />
      </div>

      {/* Avertissement */}
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 414,
          width: 760,
          height: 44,
          boxSizing: "border-box",
          background: "#2A2340",
          color: "#FFFFFF",
          borderRadius: 4,
          display: "flex",
          alignItems: "center",
          padding: "0 20px",
          margin: "10px 0",
          fontSize: 13,
          fontWeight: 500,
        }}
      >
        En cas de perte ou de vol, contactez immédiatement le service client pour bloquer la carte.
      </div>

      {/* Pied de carte : contacts */}
      <div style={{ position: "absolute", left: 0, bottom: 50, width: W, height: 6, background: ORANGE }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: W,
          height: 50,
          boxSizing: "border-box",
          background: PURPLE,
          color: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          padding: "0 24px",
          fontSize: 13,
          fontWeight: 500,
        }}
      >
        <div style={contactItem}>
          <svg
            aria-hidden="true"
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke={ORANGE}
            strokeWidth={2}
            strokeLinejoin="round"
          >
            <rect x={2} y={4} width={20} height={16} rx={2} fill={ORANGE} />
            <path d="M3 6l9 7 9-7" stroke={PURPLE} strokeLinecap="round" />
          </svg>
          <span>{carte.email ?? EMPTY}</span>
        </div>
        <div style={contactItem}>
          <svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24">
            <circle cx={12} cy={12} r={11} fill={ORANGE} />
            <path
              d="M8.2 7.2l1.7-.4 1.2 2.6-1.1 1c.7 1.4 1.8 2.5 3.2 3.2l1-1.1 2.6 1.2-.4 1.7c-.1.5-.6.9-1.1.9-4.3-.3-7.8-3.8-8.1-8.1 0-.5.4-1 1-1z"
              fill={PURPLE}
            />
          </svg>
          <span>{carte.telephone ?? EMPTY}</span>
        </div>
        <div style={contactItem}>
          <svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24">
            <path d="M12 1.5c-4 0-7 3-7 7 0 5 7 14 7 14s7-9 7-14c0-4-3-7-7-7z" fill={ORANGE} />
            <circle cx={12} cy={8.5} r={2.6} fill={PURPLE} />
          </svg>
          <span>{carte.adresse ?? EMPTY}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Dialogue d'export ---------- */

interface CarteDialogeuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Mode recommandé : on passe la commande, la carte est construite avec les
   * données réelles (commande relue via GET /ventes/commandes/{id}/ et type de
   * carburant via GET /core/types-carburant/).
   */
  commande?: Commande;
  titulaire?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  email?: string | null;
  /**
   * Types de carburant déjà chargés. Fournis → aucun refetch ici ; absents →
   * le dialogue les charge lui-même.
   */
  typesCarburant?: TypeCarburantRef[];
  /**
   * Par défaut la commande est relue via GET /ventes/commandes/{id}/.
   * Le parcours particulier passe `false` : sa commande vient déjà de
   * GET /clients/commandes/ et ne doit pas être relayée vers l'endpoint
   * back-office ventes.
   */
  refreshCommande?: boolean;
}

function CarteDialogeu({
  open,
  onOpenChange,
  commande,
  titulaire,
  telephone,
  adresse,
  email,
  typesCarburant,
  refreshCommande = true,
}: CarteDialogeuProps) {
  // Commande à jour : la ligne de la liste sert d'affichage initial puis est
  // remplacée par la version relue depuis l'API. Le particulier désactive
  // cette relecture : sa commande provient de /clients/commandes/.
  const { data: freshCommande } = useQuery({
    queryKey: refreshCommande
      ? ["commandes", "detail", commande?.id]
      : ["commandes-client", "carte", commande?.id],
    queryFn: () => getCommande(commande!.id),
    enabled: Boolean(commande) && refreshCommande,
    initialData: refreshCommande ? commande : undefined,
  });
  const sourceCommande = freshCommande ?? commande;
  const { data: supports = [] } = useQuery({
    queryKey: ["client-supports"],
    queryFn: listClientSupports,
    enabled: open && Boolean(sourceCommande),
  });
  const support = useMemo(() => {
    if (!sourceCommande) return null;
    const numero = commandeCarteNumero(sourceCommande);
    return supports.find(
      (item) =>
        item.commande === sourceCommande.id ||
        Boolean(numero && (item.numero_carte === numero || item.numero_unique === numero)),
    ) ?? null;
  }, [supports, sourceCommande]);
  const { data: supportQr } = useQuery({
    queryKey: ["client-support-qr", support?.id],
    queryFn: () => getClientSupportQrCode(support!.id),
    enabled: open && Boolean(support?.id),
  });
  const supportForCard = useMemo(
    () => support ? {
      numero_unique: support.numero_unique,
      numero_carte: support.numero_carte,
      qr_code_data: supportQr?.token ?? support.qr_code_data,
    } : null,
    [support, supportQr?.token],
  );
  const { data: fetchedTypesCarburant = [] } = useTypesCarburantList(typesCarburant == null);
  const resolvedTypesCarburant = typesCarburant ?? fetchedTypesCarburant;

  // UNIQUE constructeur : tous les chemins d'affichage passent par ici.
  const fromCommande = useMemo<Partial<CarteData>>(() => {
    const source = freshCommande ?? commande;
    return source
      ? carteFromCommande({
          commande: source,
          support: supportForCard,
          qrCodeImage: supportQr?.qr_code_image,
          typesCarburant: resolvedTypesCarburant.map((item) => ({ ...item, description: item.description ?? null })),
          titulaire,
          telephone,
          adresse,
          email,
        })
      : {};
  }, [freshCommande, commande, supportForCard, supportQr?.qr_code_image, resolvedTypesCarburant, titulaire, telephone, adresse, email]);

  const documents: Partial<CarteData>[] = [fromCommande];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const safeIndex = Math.min(selectedIndex, documents.length - 1);
  const data: CarteData = { ...EMPTY_CARTE, ...definedOnly(documents[safeIndex] ?? {}) };
  const rectoRef = useRef<HTMLDivElement>(null);
  const versoRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!rectoRef.current || !versoRef.current) return;
    setExporting(true);
    try {
      // Format carte CR80 : 85,6 × 54 mm — page 1 = recto, page 2 = verso
      await exportNodesToPdf(
        [
          { node: rectoRef.current, widthMm: 85.6, heightMm: 54 },
          { node: versoRef.current, widthMm: 85.6, heightMm: 54 },
        ],
        `carte-star-oil-${data.numero.replace(/[^\w-]/g, "") || "carte"}.pdf`,
      );
    } finally {
      setExporting(false);
    }
  };

  const SCALE = 0.62;

  return (
    <ExportDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Carte flotte"
      description={`${data.titulaire} · ${data.numero}`}
      exporting={exporting}
      dialogWidth="min(1200px, calc(100vw - 32px))"
      onExport={handleExport}
    >
      {documents.length > 1 && (
        <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
          Support
          <select
            value={safeIndex}
            onChange={(event) => setSelectedIndex(Number(event.target.value))}
            style={{ maxWidth: 320, padding: "7px 10px", border: "1px solid #CFC6DD", borderRadius: 8, background: "#fff", color: "#2A0D4C" }}
          >
            {documents.map((item, index) => (
              <option key={`${item.numero ?? index}-${index}`} value={index}>
                {index + 1}. {item.numero || "Support sans numéro"}
              </option>
            ))}
          </select>
        </label>
      )}
      {/* Aperçu recto-verso côte à côte */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          flexWrap: "nowrap",
          justifyContent: "center",
          alignItems: "center",
          gap: 18,
          width: "100%",
          overflowX: "auto",
        }}
      >
        <div style={{ filter: "drop-shadow(0 3px 7px rgba(42, 13, 76, 0.16))" }}>
          <Scaled width={W} height={H} scale={SCALE}>
            <CarteRecto carte={data} />
          </Scaled>
        </div>
        <div style={{ filter: "drop-shadow(0 3px 7px rgba(42, 13, 76, 0.16))" }}>
          <Scaled width={W} height={H} scale={SCALE}>
            <CarteVerso carte={data} />
          </Scaled>
        </div>
      </div>

      {/* Copies pleine taille hors écran, utilisées pour la capture PDF */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: -10000,
          top: 0,
          pointerEvents: "none",
          display: "flex",
          gap: 40,
        }}
      >
        <div ref={rectoRef} style={{ width: W, height: H }}>
          <CarteRecto carte={data} />
        </div>
        <div ref={versoRef} style={{ width: W, height: H }}>
          <CarteVerso carte={data} />
        </div>
      </div>
    </ExportDialog>
  );
}

export default CarteDialogeu;
