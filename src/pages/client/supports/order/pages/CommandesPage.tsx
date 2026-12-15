import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { ROUTE_PATHS } from "@/routes/routes";
import { CreditCard, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ActionMenu,
  ConfirmDialog,
  DataPagination,
  EmptyState,
  PageHeader,
  SortableHeader,
} from '@/components/common'
import {
  useCommandeList,
  useDeleteCommande,
  useCreateCommande,
  useUpdateCommande,
} from "../hooks";
import type { Commande, CommandeFormValues } from "../types";
import { CarteDialogeu, CommandeFormDialog, canShowCommandeCarte } from "../components";
import { useQuery } from "@tanstack/react-query";
import { useDevises } from '@/pages/client/commandes/hooks'
import { formatAmountWithCurrency } from '@/utils'
import {
  listClientsForCommande,
  listTypesCommande,
  listStatutsCommande,
  listModesPaiement,
} from "../services";

const DEFAULT_PAGE_SIZE = 10;

// DATE_COMMANDE_HEURE : date + heure de la commande (fuseau du Sénégal)
// L'heure n'est affichée que pour les commandes du jour (commande qui vient de se faire).
// Pour les commandes plus anciennes, seule la date est affichée.
const SENEGAL_TZ = "Africa/Dakar";

function formatDateTime(value?: string | null): { date: string; time: string | null } {
  if (!value) return { date: "—", time: null };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: value, time: null };

  const dateFormat = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeZone: SENEGAL_TZ,
  });
  const date = dateFormat.format(parsed);

  // La commande est "récente" si elle a été passée aujourd'hui (jour du Sénégal)
  // et si l'API fournit réellement une heure (pas une date seule).
  const isToday = date === dateFormat.format(new Date());
  const hasTime = /\d{2}:\d{2}/.test(value);
  const time =
    isToday && hasTime
      ? new Intl.DateTimeFormat("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: SENEGAL_TZ,
        }).format(parsed)
      : null;

  return { date, time };
}

export function CommandesPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { data: devises = [] } = useDevises()
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [editing, setEditing] = useState<{ id: string; values: CommandeFormValues } | null>(null);
  const [carteTarget, setCarteTarget] = useState<Commande | null>(null);

  const { data: commandes = [], isLoading, isError, refetch } = useCommandeList();
  const { data: clients = [] } = useQuery({ queryKey: ["commandes", "clients"], queryFn: listClientsForCommande });
  const { data: types = [] } = useQuery({ queryKey: ["commandes", "types"], queryFn: listTypesCommande });
  const { data: statuts = [] } = useQuery({ queryKey: ["commandes", "statuts"], queryFn: listStatutsCommande });
  const { data: modes = [] } = useQuery({ queryKey: ["commandes", "modes"], queryFn: listModesPaiement });
  const deleteMutation = useDeleteCommande();
  const createMutation = useCreateCommande();
  const updateMutation = useUpdateCommande();

  const statutLabel = (id: number) => statuts.find((x) => x.id === id)?.code ?? String(id);
  const typeLabel = (id: number) => types.find((x) => x.id === id)?.code ?? String(id);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    let result = commandes;
    if (query) {
      result = result.filter((c: Commande) =>
        [c.reference_paiement ?? "", c.client_display, c.type_commande_display, c.statut_commande_display].some((v) =>
          v.toLowerCase().includes(query),
        ),
      );
    }
    if (sort) {
      const desc = sort.startsWith("-");
      const field = sort.replace(/^-/, "");
      result = [...result].sort((a, b) => {
        const av = String((a as unknown as Record<string, unknown>)[field] ?? "");
        const bv = String((b as unknown as Record<string, unknown>)[field] ?? "");
        return desc ? bv.localeCompare(av, "fr") : av.localeCompare(bv, "fr");
      });
    }
    return result;
  }, [commandes, search, sort]);

  const total = filtered.length;
  const items = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success(t("commandes.deleted"));
      setDeleting(null);
      setPage(1);
    } catch {
      toast.error(t("common.error"));
    } finally {
      setDeleteLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const openEdit = (c: Commande) => {
    setEditing({
      id: c.id,
      values: {
        client: c.client,
        type_commande: c.type_commande,
        montant_total: c.montant_total,
        mode_paiement: c.mode_paiement,
        statut_commande: c.statut_commande,
        reference_paiement: c.reference_paiement,
        date_commande: c.date_commande,
      },
    });
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const handleCreate = async (values: CommandeFormValues) => {
    setSubmitLoading(true);
    try {
      await createMutation.mutateAsync(values);
      toast.success(t("commandes.created"));
      setFormOpen(false);
      setPage(1);
    } catch {
      toast.error(t("common.error"));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = async (values: CommandeFormValues) => {
    if (!editing) return;
    setSubmitLoading(true);
    try {
      await updateMutation.mutateAsync({ id: editing.id, values });
      toast.success(t("commandes.saved"));
      setFormOpen(false);
      setPage(1);
    } catch {
      toast.error(t("common.error"));
    } finally {
      setSubmitLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t("commandes.title")} subtitle={t("commandes.description")} />
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t("commandes.title")} subtitle={t("commandes.description")} />
        <EmptyState
          title={t("common.error")}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title={t("commandes.title")}
        subtitle={t("commandes.description")}
        actions={
          <Button onClick={openCreate} className="cursor-pointer">
            <Plus className="size-4" aria-hidden="true" />
            {t("commandes.add")}
          </Button>
        }
      />
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="px-4 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t("common.search")}
                className="h-10 rounded-xl border-border/70 bg-background pl-9 shadow-sm transition-all focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("commandes.fields.client")}</TableHead>
                <SortableHeader label={t("commandes.fields.dateCommande")} field="date_commande" sort={sort} onSortChange={setSort} />
                <TableHead>{t("commandes.fields.typeCommande")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("commandes.fields.montantTotal")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("commandes.fields.modePaiement")}</TableHead>
                <TableHead>{t("commandes.fields.statutCommande")}</TableHead>
                <TableHead className="hidden xl:table-cell">{t("commandes.fields.referencePaiement")}</TableHead>
                <TableHead className="text-right shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.12)] sticky right-0 z-10 bg-muted/40">
                  {t("common.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <EmptyState
                      title={t("common.noResults")}
                      action={
                        <Button variant="outline" onClick={openCreate} className="cursor-pointer">
                          <Plus className="size-4" aria-hidden="true" />
                          {t("commandes.add")}
                        </Button>
                      }
                    />
                  </TableCell>
                </TableRow>
              ) : (
                items.map((c: Commande) => (
                  <TableRow
                    key={c.id}
                    className="group/row cursor-pointer"
                    onClick={() => navigate(`${ROUTE_PATHS.commandes}/${c.id}`)}
                  >
                    <TableCell className="font-medium text-foreground">
                      {c.client_display || c.client}
                    </TableCell>
                    {/* DATE_COMMANDE_HEURE */}
                    <TableCell className="tabular-nums">
                      {(() => {
                        const { date, time } = formatDateTime(c.date_commande);
                        return (
                          <div className="flex flex-col leading-tight">
                            <span className="text-foreground">{date}</span>
                            {time ? (
                              <span className="text-xs text-muted-foreground">{time}</span>
                            ) : null}
                          </div>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="rounded-full">
                        {c.type_commande_display || typeLabel(c.type_commande)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden tabular-nums md:table-cell">
                      {c.montant_total == null || c.montant_total === '' ? '—' : formatAmountWithCurrency(Number(c.montant_total), devises.find((item) => item.id === c.devise)?.code || devises.find((item) => item.id === c.devise)?.symbole || 'BIF')}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {c.mode_paiement_display || (c.mode_paiement ? c.mode_paiement : "—")}
                    </TableCell>
                    <TableCell>
                      <Badge className="rounded-full border-transparent bg-primary/10 text-primary">
                        {c.statut_commande_display || statutLabel(c.statut_commande)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden font-mono text-xs xl:table-cell">
                      {c.reference_paiement ?? "—"}
                    </TableCell>
                    <TableCell
                      className="text-right shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.12)] sticky right-0 z-10 bg-card"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <ActionMenu
                        label={`${t("common.actions")} ${c.reference_paiement ?? c.id}`}
                        items={[
                          {
                            label: t("commandes.details"),
                            icon: <Eye className="size-4" aria-hidden="true" />,
                            onSelect: () => navigate(`${ROUTE_PATHS.commandes}/${c.id}`),
                          },
                          ...(canShowCommandeCarte(c, types.find((x) => x.id === c.type_commande))
                            ? [
                                {
                                  label: t("commandes.viewCarte"),
                                  icon: <CreditCard className="size-4" aria-hidden="true" />,
                                  onSelect: () => setCarteTarget(c),
                                },
                              ]
                            : []),
                          {
                            label: t("common.edit"),
                            icon: <Pencil className="size-4" aria-hidden="true" />,
                            onSelect: () => openEdit(c),
                          },
                          {
                            label: t("common.delete"),
                            icon: <Trash2 className="size-4" aria-hidden="true" />,
                            destructive: true,
                            onSelect: () =>
                              setDeleting({ id: c.id, label: c.reference_paiement ?? c.id }),
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {items.length > 0 && (
            <div className="px-4 py-3">
              <DataPagination
                page={page}
                pageSize={pageSize}
                total={total}
                onChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </CardContent>
      </Card>
      <ConfirmDialog
        open={Boolean(deleting)}
        title={t("commandes.confirmDelete")}
        description={t("commandes.deleteConfirm", { name: deleting?.label ?? "" })}
        loading={deleteLoading}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
      <CommandeFormDialog
        key={`commande-${formKey}`}
        open={formOpen}
        editing={editing !== null}
        initial={editing?.values}
        loading={submitLoading}
        clients={clients}
        types={types}
        statuts={statuts}
        modes={modes}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={(values) => void (editing ? handleEdit(values) : handleCreate(values))}
      />
      <CarteDialogeu
        open={Boolean(carteTarget)}
        onOpenChange={(open) => {
          if (!open) setCarteTarget(null);
        }}
        commande={carteTarget ?? undefined}
      />
    </div>
  );
}
