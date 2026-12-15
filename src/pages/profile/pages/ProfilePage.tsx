// Profile page: identity card, avatar, profile completion and account details.
//
// ⚠️  This file was rebuilt after its original source was lost during the
//     folder restructuring. The layout below follows the exact i18n contract of
//     the original page (`profile.*` keys in `public/locales/**`) and reuses the
//     existing hooks, services and UI primitives of the design system. Drop the
//     original file back here whenever it is recovered.
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import {
  Camera,
  Check,
  CreditCard,
  Gauge,
  Pencil,
  Share2,
  ShieldCheck,
  Ticket,
  Trash2,
  UserRound,
  Wallet,
} from "lucide-react";
import { AccountSecuritySettings } from "@/components/shared";
import { EmptyState, FormModal, FormModalLayout, FormSection, StatusBadge } from "@/components/common";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal, ModalFooter } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useClientSpace } from "@/hooks/useClientSpace";
import { ApiError } from "@/lib";
import { cn } from "@/lib/utils";
import { useProfilConsommationList } from "@/pages/client/flotte/profiles/consumption/hooks";
import { useCards, useTickets, useUser } from "@/services/queries";
import { formatDate, formatMontantXOF, formatUserInitials, formatVolume } from "@/utils";
import {
  useRemoveProfilePhoto,
  useUpdateProfile,
  useUpdateProfilePhoto,
} from "../hooks";
import { useProfilePhoto } from "../photos/profilePhoto";

const MOCK_WALLET_CEILING = 500;

function parseCeilingVolume(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const volume = Number(value);
  return Number.isFinite(volume) && volume >= 0 ? volume : null;
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="text-sm font-medium">{children}</span>
    </div>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { data: user, isLoading } = useUser();
  const { data: cards, isLoading: cardsLoading, isError: cardsError } = useCards();
  const { data: tickets, isLoading: ticketsLoading, isError: ticketsError } = useTickets();
  const isEnterprise = useClientSpace() === "entreprise";
  const {
    data: consumptionProfiles,
    isLoading: profilesLoading,
    isError: profilesError,
  } = useProfilConsommationList(
    { page_size: 100 },
    { enabled: isEnterprise },
  );

  const updateProfile = useUpdateProfile();
  const updatePhoto = useUpdateProfilePhoto();
  const removePhoto = useRemoveProfilePhoto();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photo = useProfilePhoto(user);

  const [editOpen, setEditOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const [copying, setCopying] = useState(false);

  const profileSchema = z.object({
    firstName: z.string().trim().min(2, t("settings.errorName")),
    lastName: z.string().trim().min(2, t("settings.errorName")),
    email: z.string().trim().email(t("settings.errorEmail")),
  });

  const displayName = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();
  const initials = formatUserInitials(user?.firstName, user?.lastName);

  // Profile completion: photo, contact info and identity.
  const checklist = [
    { key: "photo", done: Boolean(photo) },
    { key: "contact", done: Boolean(user?.phone) },
    { key: "identity", done: Boolean(user?.firstName && user?.lastName) },
  ];

  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    },
    [photoPreview],
  );
  const completion = Math.round(
    (checklist.filter((item) => item.done).length / checklist.length) * 100,
  );
  const walletBalance = (cards ?? []).reduce(
    (total, card) => total + card.solde_montant,
    0,
  );
  const linkedCeilings = Array.from(
    new Map(
      (cards ?? []).flatMap((card) => {
        if (!card.profil_consommation_id) return [];
        const profile = consumptionProfiles?.results.find(
          (item) => item.id === card.profil_consommation_id,
        );
        const volume = profile ? parseCeilingVolume(profile.plafond_volume) : null;
        return profile && volume !== null
          ? [[profile.id, { id: profile.id, name: profile.nom, volume }] as const]
          : [];
      }),
    ).values(),
  );

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = profileSchema.safeParse({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await updateProfile.mutateAsync(result.data);
      toast.success(t("profile.profileUpdated"));
      setEditOpen(false);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : t("settings.formError"),
      );
    } finally {
      setSaving(false);
    }
  }

  function handlePickPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
    event.target.value = "";
  }

  async function handleSavePhoto() {
    const file = selectedPhoto;
    if (!file) return;
    try {
      await updatePhoto.mutateAsync(file);
      toast.success(t("profile.photoSaved"));
      setPhotoOpen(false);
      setPhotoPreview(null);
      setSelectedPhoto(null);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : t("common.error"));
    }
  }

  async function handleRemovePhoto() {
    setRemovingPhoto(true);
    try {
      await removePhoto.mutateAsync();
      toast.success(t("profile.photoRemoved"));
      setPhotoOpen(false);
      setPhotoPreview(null);
      setSelectedPhoto(null);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : t("common.error"));
    } finally {
      setRemovingPhoto(false);
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/client/compte/profil`,
      );
      toast.success(t("profile.linkCopied"));
    } catch {
      toast.error(t("common.error"));
    } finally {
      setCopying(false);
    }
  }

  if (isLoading || !user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("profile.title")}</h1>
        <p className="text-muted-foreground text-sm">{t("profile.description")}</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="profile">
            <UserRound className="size-4" aria-hidden="true" />
            {t("profile.tabs.profile")}
          </TabsTrigger>
          <TabsTrigger value="wallet">
            <Wallet className="size-4" aria-hidden="true" />
            {t("profile.tabs.wallet")}
          </TabsTrigger>
          <TabsTrigger value="security">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {t("profile.tabs.security")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardContent className="flex flex-col items-center gap-4 pt-6 sm:flex-row sm:items-start">
              <div className="relative">
                <Avatar className="size-24">
                  {photo && <AvatarImage src={photo} alt={displayName} />}
                  <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                    {initials || <UserRound className="size-8" />}
                  </AvatarFallback>
                </Avatar>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="absolute -right-1 -bottom-1 size-8 rounded-full"
                  aria-label={t("profile.editAvatar")}
                  onClick={() => setPhotoOpen(true)}
                >
                  <Camera className="size-4" aria-hidden="true" />
                </Button>
              </div>

              <div className="min-w-0 flex-1 space-y-1 text-center sm:text-left">
                <p className="truncate text-lg font-semibold">{displayName}</p>
                <p className="text-muted-foreground truncate text-sm">
                  {user.email}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 sm:justify-start">
                  <Badge variant={user.isActive ? "default" : "secondary"}>
                    {user.isActive ? t("profile.active") : t("profile.inactive")}
                  </Badge>
                  {user.roles.map((role) => (
                    <Badge key={role} variant="outline">
                      {role}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCopying(true);
                    void handleShare();
                  }}
                  disabled={copying}
                >
                  <Share2 className="size-4" aria-hidden="true" />
                  {t("profile.shareProfile")}
                </Button>
                <Button type="button" onClick={() => setEditOpen(true)}>
                  <Pencil className="size-4" aria-hidden="true" />
                  {t("profile.editProfile")}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("profile.personalInfoTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                <InfoRow label={t("profile.firstName")}>{user.firstName}</InfoRow>
                <InfoRow label={t("profile.lastName")}>{user.lastName}</InfoRow>
                <InfoRow label={t("profile.email")}>{user.email}</InfoRow>
                <InfoRow label={t("profile.identifier")}>{user.id}</InfoRow>
                <InfoRow label={t("profile.memberSince")}>
                  {formatDate(user.createdAt)}
                </InfoRow>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t("profile.completionTitle")}</CardTitle>
                  <CardDescription>
                    {completion} {t("profile.completed")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Progress value={completion} />
                  <ul className="space-y-2">
                    {checklist.map((item) => (
                      <li key={item.key} className="flex items-center gap-2 text-sm">
                        <span
                          className={cn(
                            "flex size-5 items-center justify-center rounded-full",
                            item.done
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          <Check className="size-3" aria-hidden="true" />
                        </span>
                        <span className={cn(!item.done && "text-muted-foreground")}>
                          {t(`profile.checklist.${item.key}`)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t("profile.accountInfoTitle")}</CardTitle>
                </CardHeader>
                <CardContent className="divide-y">
                  <InfoRow label={t("profile.roleLabel")}>
                    {user.roles.join(", ")}
                  </InfoRow>
                  <InfoRow label={t("profile.statusLabel")}>
                    {user.isActive ? t("profile.active") : t("profile.inactive")}
                  </InfoRow>
                  {user.company && (
                    <InfoRow label={t("settings.company")}>
                      {user.company}
                    </InfoRow>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

        </TabsContent>

        <TabsContent value="wallet" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {t("profile.wallet.balance")}
                </CardTitle>
                <Wallet className="text-muted-foreground size-4" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                {cardsLoading ? (
                  <Skeleton className="h-8 w-36" />
                ) : cardsError ? (
                  <p className="text-destructive text-sm">
                    {t("profile.wallet.loadError")}
                  </p>
                ) : (
                  <p className="text-2xl font-bold">
                    {formatMontantXOF(walletBalance)}
                  </p>
                )}
                {!cardsLoading && !cardsError && (
                  <p className="text-muted-foreground mt-1 text-xs">
                    {t("profile.wallet.balanceDescription")}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {t("profile.wallet.ceiling")}
                </CardTitle>
                <Gauge className="text-muted-foreground size-4" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                {cardsLoading || (isEnterprise && profilesLoading) ? (
                  <Skeleton className="h-8 w-28" />
                ) : cardsError || (isEnterprise && profilesError) ? (
                  <p className="text-muted-foreground text-sm">
                    {t("profile.wallet.ceilingError")}
                  </p>
                ) : linkedCeilings.length > 0 ? (
                  <div className="space-y-2">
                    {linkedCeilings.map((ceiling) => (
                      <InfoRow key={ceiling.id} label={ceiling.name}>
                        {formatVolume(ceiling.volume)}
                      </InfoRow>
                    ))}
                  </div>
                ) : isEnterprise ? (
                  <p className="text-2xl font-bold">—</p>
                ) : (
                  <>
                    <p className="text-2xl font-bold">
                      {formatVolume(MOCK_WALLET_CEILING)}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {t("profile.wallet.mockValue")}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="size-5" aria-hidden="true" />
                {t("profile.wallet.cards")}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {cardsLoading ? (
                <>
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </>
              ) : cardsError ? (
                <EmptyState
                  title={t("profile.wallet.loadError")}
                  description={t("profile.wallet.cardsErrorDesc")}
                />
              ) : cards?.length ? (
                cards.map((card) => (
                  <div
                    key={card.id}
                    className="border-muted flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center"
                  >
                    <CreditCard
                      className="text-muted-foreground size-5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="min-w-0 flex-1 truncate font-mono text-sm font-medium">
                      {card.numero_unique}
                    </p>
                    <StatusBadge
                      status={card.statut_support_id === 1 ? "active" : "blocked"}
                    />
                    <p className="font-semibold sm:min-w-36 sm:text-right">
                      {formatMontantXOF(card.solde_montant)}
                    </p>
                  </div>
                ))
              ) : (
                <EmptyState
                  title={t("profile.wallet.noCards")}
                  description={t("profile.wallet.noCardsDesc")}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="size-5" aria-hidden="true" />
                {t("profile.wallet.tickets")}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {ticketsLoading ? (
                <>
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </>
              ) : ticketsError ? (
                <EmptyState
                  title={t("profile.wallet.loadError")}
                  description={t("profile.wallet.ticketsErrorDesc")}
                />
              ) : tickets?.length ? (
                tickets.map((ticket) => {
                  const status =
                    ticket.statut_support_id === 1
                      ? "valid"
                      : ticket.statut_support_id === 3
                        ? "cancelled"
                        : ticket.statut_support_id === 4
                          ? "expired"
                          : "used";

                  return (
                    <div
                      key={ticket.id}
                      className="border-muted flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center"
                    >
                      <Ticket
                        className="text-muted-foreground size-5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-sm font-medium">
                          {ticket.numero_unique}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {ticket.beneficiaire_nom ?? t("profile.wallet.noBeneficiary")}
                        </p>
                      </div>
                      <StatusBadge status={status} />
                      <p className="font-semibold sm:min-w-36 sm:text-right">
                        {formatMontantXOF(ticket.solde_montant)}
                      </p>
                    </div>
                  );
                })
              ) : (
                <EmptyState
                  title={t("profile.wallet.noTickets")}
                  description={t("profile.wallet.noTicketsDesc")}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <AccountSecuritySettings />
        </TabsContent>
      </Tabs>

      {/* Edit profile -------------------------------------------------------- */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        bodyClassName="px-0 pb-0"
        className="rounded-2xl sm:max-w-3xl"
      >
        <form onSubmit={handleSaveProfile}>
          <FormModalLayout
            aside={{
              icon: UserRound,
              title: t("formModal.profile.title"),
              description: t("formModal.profile.description"),
            }}
            title={t("profile.editProfileTitle")}
            hint={t("profile.editProfileDesc")}
            onClose={() => setEditOpen(false)}
            footer={
              <ModalFooter className="mt-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? t("profile.saving") : t("common.save")}
                </Button>
              </ModalFooter>
            }
          >
            <FormSection title={t("formModal.sections.identity")}>
              <div className="grid gap-2">
                <Label htmlFor="firstName">{t("profile.firstName")}</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  defaultValue={user.firstName}
                  aria-invalid={!!errors.firstName}
                />
                {errors.firstName && (
                  <p className="text-destructive text-xs">{errors.firstName}</p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lastName">{t("profile.lastName")}</Label>
                <Input
                  id="lastName"
                  name="lastName"
                  defaultValue={user.lastName}
                  aria-invalid={!!errors.lastName}
                />
                {errors.lastName && (
                  <p className="text-destructive text-xs">{errors.lastName}</p>
                )}
              </div>
            </FormSection>
            <FormSection title={t("formModal.sections.contact")}>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="email">{t("profile.email")}</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={user.email}
                  aria-invalid={!!errors.email}
                />
                {errors.email && (
                  <p className="text-destructive text-xs">{errors.email}</p>
                )}
              </div>
            </FormSection>
          </FormModalLayout>
        </form>
      </Modal>

      {/* Avatar -------------------------------------------------------------- */}
      <FormModal
        open={photoOpen}
        onClose={() => {
          setPhotoOpen(false);
          setPhotoPreview(null);
          setSelectedPhoto(null);
        }}
        aside={{
          icon: Camera,
          title: t("formModal.avatar.title"),
          description: t("formModal.avatar.description"),
        }}
        title={t("profile.editAvatar")}
        hint={t("profile.photoDialogDesc")}
        footer={
          <ModalFooter className="mt-0">
            {photo && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => void handleRemovePhoto()}
                disabled={removingPhoto}
                className="text-destructive hover:text-destructive sm:mr-auto"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                {t("common.delete")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPhotoOpen(false);
                setPhotoPreview(null);
                setSelectedPhoto(null);
              }}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              onClick={() => void handleSavePhoto()}
              disabled={!photoPreview || updatePhoto.isPending}
            >
              {t("common.save")}
            </Button>
          </ModalFooter>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3">
            <Avatar className="size-32">
              {(photoPreview ?? photo) && (
                <AvatarImage
                  src={photoPreview ?? (photo as string)}
                  alt={displayName}
                />
              )}
              <AvatarFallback className="bg-primary text-primary-foreground text-3xl">
                {initials || <UserRound className="size-10" />}
              </AvatarFallback>
            </Avatar>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePickPhoto}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="size-4" aria-hidden="true" />
              {t("profile.photoChoose")}
            </Button>
          </div>
        </div>
      </FormModal>
    </div>
  );
}
