import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ROUTE_PATHS } from "@/routes/routes";
import { ArrowLeft, ClipboardList, CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, PageHeader } from "@/components/common";
import { useCommande } from "../hooks";
import { listTypesCommande } from "../services";
import { CarteDialogeu, canShowCommandeCarte } from "../components";
import { useState } from "react";
import { useDevises } from '@/pages/client/commandes/hooks'
import { formatAmountWithCurrency } from '@/utils'

const SENEGAL_TZ = "Africa/Dakar";

function formatCommandeDate(value?: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  const date = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeZone: SENEGAL_TZ,
  }).format(parsed);

  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: SENEGAL_TZ,
  }).format(parsed);

  return `${date} à ${time}`;
}

function isNotFoundError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === "object") {
    const err = error as { status?: number; response?: { status?: number } };
    if (err.status === 404 || err.response?.status === 404) return true;
  }
  return false;
}

export function CommandeDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();

  const { data: commande, isLoading, isError, error, refetch } = useCommande(id);
  const { data: devises = [] } = useDevises()
  const { data: types = [] } = useQuery({
    queryKey: ["commandes", "types"],
    queryFn: listTypesCommande,
  });
  const [carteOpen, setCarteOpen] = useState(false);

  const carteVisible =
    commande != null &&
    canShowCommandeCarte(commande, types.find((x) => x.id === commande.type_commande));

  const backButton = (
    <Button variant="outline" asChild>
      <Link to={ROUTE_PATHS.commandes}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("commandes.back")}
      </Link>
    </Button>
  );

  if (isLoading) {
    return (
      <div className="space-y-6 p-3">
        <PageHeader
          title={t("commandes.detailsTitle")}
          subtitle={t("common.loading")}
          actions={backButton}
        />
        <Card className="overflow-hidden p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-32" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  const is404 =
    !id ||
    (!commande && !isError) ||
    (isError && isNotFoundError(error));

  if (is404) {
    return (
      <div className="space-y-6 p-3">
        <PageHeader
          title={t("commandes.detailsTitle")}
          actions={backButton}
        />
        <Card className="p-6">
          <EmptyState
            title={t("commandes.notFound")}
            action={backButton}
          />
        </Card>
      </div>
    );
  }

  if (isError || !commande) {
    return (
      <div className="space-y-6 p-3">
        <PageHeader
          title={t("commandes.detailsTitle")}
          actions={backButton}
        />
        <Card className="p-6">
          <EmptyState
            title={t("common.error")}
            description={t("common.loadError")}
            action={
              <Button variant="outline" onClick={() => void refetch()}>
                {t("common.retry")}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-3">
      <PageHeader
        title={commande.client_display || commande.client}
        subtitle={t("commandes.detailsTitle")}
        actions={
          <div className="flex items-center gap-2">
            {carteVisible && (
              <Button onClick={() => setCarteOpen(true)} className="cursor-pointer">
                <CreditCard className="size-4" aria-hidden="true" />
                {t("commandes.viewCarte")}
              </Button>
            )}
            {backButton}
          </div>
        }
      />

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-row items-center gap-2 px-4 py-4">
          <ClipboardList className="size-4 text-muted-foreground" aria-hidden="true" />
          <CardTitle className="text-base">{t("commandes.detailsTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 px-4 py-4 text-sm sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.client")}
            </span>
            <p className="font-medium text-foreground">
              {commande.client_display || commande.client}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.dateCommande")}
            </span>
            <p className="tabular-nums">{formatCommandeDate(commande.date_commande)}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.typeCommande")}
            </span>
            <p>{commande.type_commande_display || "—"}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.montantTotal")}
            </span>
            <p className="tabular-nums font-medium">
              {commande.montant_total == null || commande.montant_total === ''
                ? '—'
                : formatAmountWithCurrency(
                    Number(commande.montant_total),
                    devises.find((item) => item.id === commande.devise)?.code ||
                      devises.find((item) => item.id === commande.devise)?.symbole || 'BIF',
                  )}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.modePaiement")}
            </span>
            <p>{commande.mode_paiement_display || "—"}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.statutCommande")}
            </span>
            <p>
              <Badge className="mt-1 rounded-full border-transparent bg-primary/10 text-primary">
                {commande.statut_commande_display || "—"}
              </Badge>
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.referencePaiement")}
            </span>
            <p className="font-mono text-xs">{commande.reference_paiement || "—"}</p>
          </div>
          {/* COMMANDE_DETAIL_VALIDEE_PAR */}
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t("commandes.fields.valideePar")}
            </span>
            <p>{commande.validee_par_username || commande.validee_par || "—"}</p>
          </div>
        </CardContent>
      </Card>
      <CarteDialogeu
        open={carteOpen}
        onOpenChange={setCarteOpen}
        commande={commande}
      />
    </div>
  );
}
