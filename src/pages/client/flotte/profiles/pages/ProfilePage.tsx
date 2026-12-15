// Profils de consommation page: CRUD for the shared `profils_consommation` master data.
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSpaceRoutes } from '@/hooks'
import { ReusableTable, type ReusableTableColumn } from "@/components/shared";
import { z } from "zod";
import {
  Activity,
  BadgeCheck,
  BookOpen,
  Check,
  Clock,
  Eye,
  Gauge,
  IdCard,
  KeyRound,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ConfirmDialog,
  EmptyState,
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
  FORM_DIALOG_CONTENT_CLASS,
  FORM_DIALOG_TITLE_CLASS,
  FORM_FIELD_CLASS,
  FORM_SECTION_CLASS,
  FormModalLayout,
  FormSection,
} from "@/components/common";
import { InputField } from "@/components/forms";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { useListParams } from "@/hooks";
import { ROUTE_PATHS } from "@/routes";
import { cn } from "@/lib/utils";
import {
  useCreateProfil,
  useDeleteProfil,
  useProfils,
  useTypesCarburant,
  useTypesPlafond,
  useUpdateProfil,
} from "@/services/queries";
import type { ProfilConsommation } from "@/types";
import { formatVolume, sortByLabel } from "@/utils";

const DAY_KEYS = [
  "profils.day1",
  "profils.day2",
  "profils.day3",
  "profils.day4",
  "profils.day5",
  "profils.day6",
  "profils.day7",
];

function formatDate(value?: string | null, locale: string = "fr-FR"): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
  }).format(new Date(value));
}

interface ProfilFormState {
  nom: string
  type_carburant_ids: number[]
  type_plafond_id: string
  plafond_volume: string
  heure_debut_autorisee: string
  heure_fin_autorisee: string
  jours_autorises: number[]
  association_stricte: boolean
  necessite_otp: boolean
  est_actif: boolean
}

const EMPTY_FORM: ProfilFormState = {
  nom: "",
  type_carburant_ids: [],
  type_plafond_id: "",
  plafond_volume: "",
  heure_debut_autorisee: "",
  heure_fin_autorisee: "",
  jours_autorises: [],
  association_stricte: false,
  necessite_otp: false,
  est_actif: true,
};

const toForm = (profil: ProfilConsommation): ProfilFormState => ({
  nom: profil.nom,
  type_carburant_ids: [...profil.types_carburant_ids],
  type_plafond_id: profil.type_plafond_id ? String(profil.type_plafond_id) : "",
  plafond_volume: profil.plafond_volume != null ? String(profil.plafond_volume) : "",
  heure_debut_autorisee: profil.heure_debut_autorisee ?? "",
  heure_fin_autorisee: profil.heure_fin_autorisee ?? "",
  jours_autorises: [...profil.jours_autorises],
  association_stricte: profil.association_stricte,
  necessite_otp: profil.necessite_otp,
  est_actif: profil.est_actif,
});

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

const initialsOf = (value: string) =>
  value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

const tabTriggerClass =
  "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-primary/10 data-[state=active]:font-semibold data-[state=active]:text-primary";

const chipClass =
  "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
        {label}
      </p>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}

function CircularProgress({ value }: { value: number }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return (
    <svg viewBox="0 0 80 80" className="size-24 -rotate-90">
      <circle
        cx="40"
        cy="40"
        r={radius}
        fill="none"
        strokeWidth="8"
        className="stroke-muted"
      />
      <circle
        cx="40"
        cy="40"
        r={radius}
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
        className="stroke-primary"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export function ProfilePage({ embedded = false }: { embedded?: boolean }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const routes = useSpaceRoutes();
  const { toast } = useToast();
  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    search,
    setSearch,
    sort,
    setSort,
    filters,
    setFilters,
    params,
    resetPage,
  } = useListParams<{ est_actif?: string }>({});
  const { data: pageData, isLoading, isError, refetch } = useProfils(params);
  const { data: typesCarburant = [], isLoading: fuelsLoading } = useTypesCarburant();
  const { data: typesPlafond = [] } = useTypesPlafond();
  const createProfil = useCreateProfil();
  const updateProfil = useUpdateProfil();
  const deleteProfil = useDeleteProfil();

  const [activeTab, setActiveTab] = useState("profile");
  const [editOpen, setEditOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<ProfilConsommation | null>(null);
  const [form, setForm] = useState<ProfilFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleting, setDeleting] = useState<ProfilConsommation | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        nom: z.string().min(2, t("profils.errorNom")),
        type_carburant_ids: z.array(z.number()).min(1, t("profils.errorFuels")),
      }),
    [t],
  );

  const items = pageData && !Array.isArray(pageData) ? pageData.items : [];
  const total = pageData && !Array.isArray(pageData) ? pageData.total : 0;
  const current: ProfilConsommation | null = items[0] ?? null;

  const plafondLabel = (id: number | null | undefined) =>
    id != null ? typesPlafond.find((item) => item.id === id)?.code ?? String(id) : "—";
  const fuelLabel = (id: number) =>
    typesCarburant.find((item) => item.id === id)?.code ?? String(id);
  const fuelCodes = (ids: number[]) => ids.map(fuelLabel).join(", ");
  const dayLabels = (days: number[]) => days.map((day) => t(`profils.day${day}`));

  const toggleFuel = (id: number) =>
    setForm((prev) => ({
      ...prev,
      type_carburant_ids: prev.type_carburant_ids.includes(id)
        ? prev.type_carburant_ids.filter((item) => item !== id)
        : [...prev.type_carburant_ids, id],
    }));

  const toggleDay = (day: number) =>
    setForm((prev) => ({
      ...prev,
      jours_autorises: prev.jours_autorises.includes(day)
        ? prev.jours_autorises.filter((item) => item !== day)
        : [...prev.jours_autorises, day],
    }));

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitError(null);
    setFormKey((key) => key + 1);
    setEditOpen(true);
  };

  const openEdit = (profil: ProfilConsommation) => {
    setEditing(profil);
    setForm(toForm(profil));
    setErrors({});
    setSubmitError(null);
    setFormKey((key) => key + 1);
    setEditOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    const result = schema.safeParse(form);
    if (!result.success) {
      const next: Record<string, string> = {};
      for (const issue of result.error.issues) next[String(issue.path[0])] = issue.message;
      setErrors(next);
      return;
    }
    setSubmitLoading(true);
    try {
      const payload = {
        nom: form.nom.trim(),
        types_carburant_ids: form.type_carburant_ids,
        type_plafond_id: form.type_plafond_id ? Number(form.type_plafond_id) : null,
        plafond_volume: form.plafond_volume ? Number(form.plafond_volume) : null,
        heure_debut_autorisee: orNull(form.heure_debut_autorisee),
        heure_fin_autorisee: orNull(form.heure_fin_autorisee),
        jours_autorises: form.jours_autorises,
        association_stricte: form.association_stricte,
        necessite_otp: form.necessite_otp,
        est_actif: form.est_actif,
      };
      const wasEditing = Boolean(editing);
      if (editing) {
        await updateProfil.mutateAsync({ id: editing.id, payload });
      } else {
        await createProfil.mutateAsync(payload);
      }
      if (wasEditing) toast.success(t("profile.profileUpdated"));
      navigate(ROUTE_PATHS.client.account.profile);
    } catch (error) {
      const message = error instanceof Error ? error.message : t("common.error");
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deleteProfil.mutateAsync(deleting.id);
      toast.success(t("common.deleted"));
      setDeleting(null);
      resetPage();
    } catch {
      toast.error(t("common.error"));
    } finally {
      setDeleteLoading(false);
    }
  };

  // Profile completion derived from real account data (no hardcoded figures).
  const hasName = current ? current.nom.trim().length >= 2 : false;
  const hasFuels = current ? current.types_carburant_ids.length > 0 : false;
  const hasCap = current ? current.plafond_volume != null || current.type_plafond_id != null : false;
  const hasHours = current
    ? Boolean(current.heure_debut_autorisee && current.heure_fin_autorisee)
    : false;
  const hasDays = current ? current.jours_autorises.length > 0 : false;
  const checklist = [
    { label: t("profils.checklist.nom"), value: hasName ? "1/1" : "0/1", done: hasName },
    { label: t("profils.checklist.fuels"), value: hasFuels ? "1/1" : "0/1", done: hasFuels },
    { label: t("profils.checklist.plafond"), value: hasCap ? "1/1" : "0/1", done: hasCap },
    { label: t("profils.checklist.horaires"), value: hasHours ? "1/1" : "0/1", done: hasHours },
    { label: t("profils.checklist.jours"), value: hasDays ? "1/1" : "0/1", done: hasDays },
  ];
  const completion = current
    ? Math.round((checklist.filter((item) => item.done).length / checklist.length) * 100)
    : 0;

  const timeline = current
    ? [
        { label: t("profils.createdAt"), value: formatDate(current.created_at, i18n.language) },
        { label: t("profils.updatedAt"), value: formatDate(current.updated_at, i18n.language) },
        {
          label: t("common.status"),
          value: current.est_actif ? t("common.active") : t("common.inactive"),
        },
      ]
    : [];

  const columns: ReusableTableColumn<ProfilConsommation>[] = [
    {
      key: "nom",
      header: t("profils.nom"),
      sortable: true,
      render: (profil) => (
        <span className="flex items-center gap-2 font-medium">
          <Gauge className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          {profil.nom}
        </span>
      ),
    },
    {
      key: "types_carburant_ids",
      header: t("profils.fuels"),
      className: "hidden md:table-cell",
      accessor: (profil) => fuelCodes(profil.types_carburant_ids) || "—",
      render: (profil) => (
        <span className="text-muted-foreground">
          {fuelCodes(profil.types_carburant_ids) || "—"}
        </span>
      ),
    },
    {
      key: "plafond",
      header: t("profils.plafond"),
      className: "hidden md:table-cell",
      render: (profil) => (
        <span className="text-muted-foreground">
          {profil.plafond_volume != null
            ? formatVolume(profil.plafond_volume)
            : plafondLabel(profil.type_plafond_id)}
        </span>
      ),
    },
    {
      key: "est_actif",
      header: t("common.status"),
      render: (profil) =>
        profil.est_actif ? (
          <Badge>{t("common.active")}</Badge>
        ) : (
          <Badge variant="secondary">{t("common.inactive")}</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-4 p-3">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Left / center column */}
        <div className="min-w-0 space-y-4">
          {/* Hero banner */}
          <Card className="gap-0 overflow-hidden py-0">
            <div className="relative h-40 bg-gradient-to-r from-primary/25 via-primary/10 to-transparent sm:h-48">
              <div
                className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,color-mix(in_srgb,var(--primary)_18%,transparent),transparent_55%)]"
                aria-hidden="true"
              />
              <div className="absolute right-3 top-3 flex gap-2">
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  onClick={() => void refetch()}
                  aria-label={t("profils.refresh")}
                  className="size-9 cursor-pointer rounded-full shadow-sm"
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  onClick={openCreate}
                  aria-label={t("profils.add")}
                  className="size-9 cursor-pointer rounded-full shadow-sm"
                >
                  <Plus className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-center px-4 pb-6 sm:px-6">
              <div className="relative -mt-16">
                <Avatar className="size-32 border-4 border-card shadow-md">
                  <AvatarFallback className="bg-primary text-primary-foreground text-3xl font-bold">
                    {current ? initialsOf(current.nom) : <Gauge className="size-12" aria-hidden="true" />}
                  </AvatarFallback>
                </Avatar>
                <button
                  type="button"
                  onClick={() => (current ? openEdit(current) : openCreate())}
                  aria-label={current ? t("common.edit") : t("profils.add")}
                  className="border-card bg-primary text-primary-foreground absolute bottom-1 right-1 flex size-9 cursor-pointer items-center justify-center rounded-full border-2 shadow-sm transition-transform hover:scale-105"
                >
                  {current ? (
                    <Pencil className="size-4" aria-hidden="true" />
                  ) : (
                    <Plus className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <h1 className="mt-4 text-center text-2xl font-bold break-words text-foreground">
                {current ? current.nom : t("profils.listTitle")}
              </h1>
              <p className="text-muted-foreground mt-1 flex min-w-0 items-center justify-center gap-1.5 text-sm">
                <Gauge className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="break-all">
                  {current
                    ? current.plafond_volume != null
                      ? formatVolume(current.plafond_volume)
                      : plafondLabel(current.type_plafond_id)
                    : t("profils.subtitle")}
                </span>
              </p>

              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {current ? (
                  <>
                    {current.est_actif ? (
                      <Badge className="rounded-sm border-transparent bg-primary/10 text-primary">
                        {t("common.active")}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="rounded-sm">
                        {t("common.inactive")}
                      </Badge>
                    )}
                    {current.types_carburant_ids.map((id) => (
                      <Badge
                        key={id}
                        variant="secondary"
                        className="rounded-sm font-mono text-[11px]"
                      >
                        {fuelLabel(id)}
                      </Badge>
                    ))}
                    {current.necessite_otp && (
                      <Badge variant="outline" className="gap-1 rounded-sm">
                        <KeyRound className="size-3" aria-hidden="true" />
                        {t("profils.necessiteOtp")}
                      </Badge>
                    )}
                  </>
                ) : (
                  <Badge variant="secondary" className="rounded-sm">
                    {t("profils.selectProfile")}
                  </Badge>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Button
                  onClick={openCreate}
                  className={cn("cursor-pointer shadow-sm", embedded && "sm:ml-0")}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t("profils.add")}
                </Button>
                <Button
                  variant="outline"
                  className="cursor-pointer"
                  onClick={() => current && openEdit(current)}
                  disabled={!current}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                  {t("common.edit")}
                </Button>
              </div>
            </div>
          </Card>

          {/* Tabs */}
          <Tabs defaultValue="profile" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <div className="flex justify-center">
              <TabsList className="flex h-auto w-full flex-wrap justify-center gap-1.5 rounded-2xl border border-border/70 bg-card p-1.5 shadow-[0_8px_18px_rgba(15,23,42,0.04)] sm:w-auto sm:justify-center">
                <TabsTrigger value="profile" className={tabTriggerClass}>
                  <UserRound className="size-4" aria-hidden="true" />
                  {t("profils.tabs.detail")}
                </TabsTrigger>
                <TabsTrigger value="list" className={tabTriggerClass}>
                  <Link2 className="size-4" aria-hidden="true" />
                  {t("profils.tabs.list")}
                </TabsTrigger>
                <TabsTrigger value="activity" className={tabTriggerClass}>
                  <Activity className="size-4" aria-hidden="true" />
                  {t("profils.activityTitle")}
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="profile" className="mt-0">
              {!current ? (
                <Card>
                  <EmptyState
                    title={t("profils.selectProfile")}
                    description={t("profils.selectProfileDesc")}
                    action={
                      <Button variant="outline" onClick={openCreate}>
                        <Plus className="size-4" aria-hidden="true" />
                        {t("profils.add")}
                      </Button>
                    }
                  />
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <IdCard className="text-muted-foreground size-4" aria-hidden="true" />
                        {t("profils.identityTitle")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Field label={t("profils.nom")}>{current.nom}</Field>
                      <Field label={t("profils.fuels")}>
                        <span className="break-words">
                          {current.types_carburant_ids.length > 0
                            ? fuelCodes(current.types_carburant_ids)
                            : "—"}
                        </span>
                      </Field>
                      <Field label={t("profils.plafond")}>
                        {current.plafond_volume != null
                          ? formatVolume(current.plafond_volume)
                          : plafondLabel(current.type_plafond_id)}
                      </Field>
                      <Field label={t("common.status")}>
                        {current.est_actif ? t("common.active") : t("common.inactive")}
                      </Field>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <ShieldCheck className="text-muted-foreground size-4" aria-hidden="true" />
                        {t("profils.rulesTitle")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Field label={t("profils.heureDebut")}>
                        {current.heure_debut_autorisee ?? "—"}
                      </Field>
                      <Field label={t("profils.heureFin")}>
                        {current.heure_fin_autorisee ?? "—"}
                      </Field>
                      <Field label={t("profils.jours")}>
                        {current.jours_autorises.length > 0
                          ? dayLabels(current.jours_autorises).join(", ")
                          : "—"}
                      </Field>
                      <Field label={t("profils.associationStricte")}>
                        {current.association_stricte ? t("common.yes") : t("common.no")}
                      </Field>
                      <Field label={t("profils.necessiteOtp")}>
                        {current.necessite_otp ? t("common.yes") : t("common.no")}
                      </Field>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="list" className="mt-0">
              <ReusableTable
                columns={columns}
                data={items}
                rowKey="id"
                searchable
                searchValue={search}
                onSearchChange={(value) => {
                  setSearch(value);
                  resetPage();
                }}
                searchPlaceholder={t("common.search")}
                selectFilters={[
                  {
                    key: "est_actif",
                    label: t("common.status"),
                    value: filters.est_actif ?? "",
                    options: [
                      { value: "true", label: t("common.active") },
                      { value: "false", label: t("common.inactive") },
                    ],
                    allValue: "",
                    allLabel: t("profils.allStatus"),
                    onChange: (value) => {
                      setFilters((prev) => ({ ...prev, est_actif: value || undefined }));
                      resetPage();
                    },
                  },
                ]}
                selectable={false}
                sort={sort ?? null}
                onSortChange={(value) => {
                  setSort(value ?? undefined);
                  resetPage();
                }}
                pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
                loading={isLoading}
                error={isError ? true : undefined}
                errorTitle={t("common.error")}
                onRetry={() => void refetch()}
                emptyMessage="Aucun profil de consommation pour le moment. Les profils disponibles apparaîtront ici."
                exportFilename={t("profils.title", "Profils de consommation")}
                exportRows={items}
                exportColumns={[
                  { label: t("profils.nom"), value: (profil) => profil.nom },
                  { label: t("profils.fuels"), value: (profil) => fuelCodes(profil.types_carburant_ids) || "—" },
                  { label: t("profils.plafond"), value: (profil) => profil.plafond_volume != null ? formatVolume(profil.plafond_volume) : plafondLabel(profil.type_plafond_id) },
                  { label: t("common.status"), value: (profil) => (profil.est_actif ? t("common.active") : t("common.inactive")) },
                ]}
                rowActions={[
                  {
                    label: t("common.view"),
                    icon: Eye,
                    onClick: (profil) => navigate(`${routes.flotteProfils!}/${profil.id}`),
                  },
                  {
                    label: t("common.edit"),
                    icon: Pencil,
                    onClick: openEdit,
                  },
                  {
                    label: t("common.delete"),
                    icon: Trash2,
                    destructive: true,
                    onClick: (profil) => setDeleting(profil),
                  },
                ]}
              />
            </TabsContent>

            <TabsContent value="activity" className="mt-0">
              <Card>
                {timeline.length === 0 ? (
                  <EmptyState
                    title={t("profils.noActivity")}
                    description={t("profils.selectProfileDesc")}
                  />
                ) : (
                  <ul className="divide-y divide-border/60">
                    {timeline.map((entry) => (
                      <li key={entry.label} className="flex items-center gap-3 px-4 py-3 text-sm">
                        <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
                          <Activity className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-foreground">
                            {entry.label}
                          </span>
                          <span className="text-muted-foreground block truncate text-xs">
                            {current?.nom ?? "—"}
                          </span>
                        </span>
                        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                          {entry.value}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right sidebar */}
        <aside className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("profils.completionTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="relative mx-auto size-24">
                <CircularProgress value={completion} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold">{completion}%</span>
                  <span className="text-muted-foreground text-[11px]">
                    {t("profils.completed")}
                  </span>
                </div>
              </div>
              <ul className="space-y-3">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-3 text-sm">
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full",
                        item.done
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {item.done ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : (
                        <BookOpen className="size-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="flex-1">{item.label}</span>
                    <span className="text-muted-foreground font-mono text-xs">
                      {item.value}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="text-muted-foreground size-4" aria-hidden="true" />
                {t("profils.summaryTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                  {t("profils.fuels")}
                </p>
                {fuelsLoading ? (
                  <p className="text-muted-foreground text-sm">{t("common.loading")}</p>
                ) : !current || current.types_carburant_ids.length === 0 ? (
                  <p className="text-muted-foreground text-sm">{t("common.noData")}</p>
                ) : (
                  <span className="flex flex-wrap gap-1.5">
                    {current.types_carburant_ids.map((id) => (
                      <Badge key={id} variant="secondary" className="rounded-sm">
                        {fuelLabel(id)}
                      </Badge>
                    ))}
                  </span>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                  {t("profils.jours")} ({current?.jours_autorises.length ?? 0})
                </p>
                {!current || current.jours_autorises.length === 0 ? (
                  <p className="text-muted-foreground text-sm">{t("common.noData")}</p>
                ) : (
                  <span className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                    {dayLabels(current.jours_autorises).map((label) => (
                      <Badge
                        key={label}
                        variant="outline"
                        title={label}
                        className="rounded-sm font-mono text-[11px]"
                      >
                        {label}
                      </Badge>
                    ))}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Create / edit dialog */}
      <Dialog open={editOpen} onOpenChange={(next) => !next && setEditOpen(false)}>
        <DialogContent key={formKey} showCloseButton={false} className={cn(FORM_DIALOG_CONTENT_CLASS, "sm:max-w-3xl")}>
          <FormModalLayout
            title={
              <DialogTitle className={FORM_DIALOG_TITLE_CLASS}>
                {editing ? t("profils.editTitle") : t("profils.addTitle")}
              </DialogTitle>
            }
            hint={t("profils.formDesc")}
            onClose={() => setEditOpen(false)}
            footer={
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                  disabled={submitLoading}
                  className={FORM_BUTTON_SECONDARY_CLASS}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={submitLoading}
                  className={FORM_BUTTON_PRIMARY_CLASS}
                >
                  <Save className="size-4" aria-hidden="true" />
                  {submitLoading ? t("common.loading") : t("common.save")}
                </Button>
              </DialogFooter>
            }
          >
          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive"
            >
              {submitError}
            </p>
          )}
          <FormSection title={t("formModal.sections.identity")} icon={Gauge} className={FORM_SECTION_CLASS}>
            <InputField
              id="profil-nom"
              wrapperClassName="sm:col-span-2"
              label={t("profils.nom")}
              required
              error={errors.nom}
              icon={Gauge}
              placeholder="Ex. Camion 12T"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              className={FORM_FIELD_CLASS}
            />
          </FormSection>
          <FormSection title={t("formModal.sections.details")} icon={Activity} className={FORM_SECTION_CLASS}>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t("profils.fuels")}<span className="text-destructive">*</span></Label>
              <div className="flex flex-wrap gap-2">
                {typesCarburant.map((type) => {
                  const selected = form.type_carburant_ids.includes(type.id);
                  return (
                    <button
                      key={type.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleFuel(type.id)}
                      className={cn(
                        chipClass,
                        selected
                          ? "border-transparent bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {type.code}
                    </button>
                  );
                })}
              </div>
              {errors.type_carburant_ids && (
                <p className="text-destructive text-xs">{errors.type_carburant_ids}</p>
              )}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="profil-plafond-type">{t("profils.typePlafond")}</Label>
              <Select
                id="profil-plafond-type"
                value={form.type_plafond_id}
                onChange={(event) =>
                  setForm({ ...form, type_plafond_id: event.target.value })
                }
              >
                <option value="">{t("profils.selectPlafondType")}</option>
                {sortByLabel(typesPlafond, (type) => type.code).map((type) => (
                  <option key={type.id} value={String(type.id)}>
                    {type.code} — {type.description}
                  </option>
                ))}
              </Select>
            </div>
            <InputField
              id="profil-plafond-volume"
              label={t("profils.plafondVolume")}
              icon={Gauge}
              type="number"
              min={0}
              step="any"
              placeholder="0"
              value={form.plafond_volume}
              onChange={(e) => setForm({ ...form, plafond_volume: e.target.value })}
              className={FORM_FIELD_CLASS}
            />
          </FormSection>
          <FormSection title={t("formModal.sections.period")} icon={Clock} className={FORM_SECTION_CLASS}>
            <InputField
              id="profil-heure-debut"
              label={t("profils.heureDebut")}
              icon={Clock}
              type="time"
              value={form.heure_debut_autorisee}
              onChange={(e) => setForm({ ...form, heure_debut_autorisee: e.target.value })}
              className={FORM_FIELD_CLASS}
            />
            <InputField
              id="profil-heure-fin"
              label={t("profils.heureFin")}
              icon={Clock}
              type="time"
              value={form.heure_fin_autorisee}
              onChange={(e) => setForm({ ...form, heure_fin_autorisee: e.target.value })}
              className={FORM_FIELD_CLASS}
            />
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t("profils.jours")}</Label>
              <div className="flex flex-wrap gap-2">
                {DAY_KEYS.map((key, index) => {
                  const day = index + 1;
                  const selected = form.jours_autorises.includes(day);
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleDay(day)}
                      className={cn(
                        chipClass,
                        selected
                          ? "border-transparent bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t(key)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="profil-stricte"
                checked={form.association_stricte}
                onCheckedChange={(checked) =>
                  setForm({ ...form, association_stricte: checked })
                }
              />
              <Label htmlFor="profil-stricte">{t("profils.associationStricte")}</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="profil-otp"
                checked={form.necessite_otp}
                onCheckedChange={(checked) => setForm({ ...form, necessite_otp: checked })}
              />
              <Label htmlFor="profil-otp">{t("profils.necessiteOtp")}</Label>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Switch
                id="profil-actif"
                checked={form.est_actif}
                onCheckedChange={(checked) => setForm({ ...form, est_actif: checked })}
              />
              <Label htmlFor="profil-actif">{t("profils.estActif")}</Label>
            </div>
          </FormSection>
          </FormModalLayout>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t("common.confirmDelete")}
        description={t("profils.deleteConfirm", {
          name: deleting?.nom ?? "",
        })}
        loading={deleteLoading}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />

      {/* Last update stamp, kept out of the flow. */}
      {current && (
        <p className="text-muted-foreground flex items-center gap-1.5 px-1 text-xs">
          <BadgeCheck className="size-3" aria-hidden="true" />
          {formatDate(current.updated_at, i18n.language)}
        </p>
      )}
    </div>
  );
}
