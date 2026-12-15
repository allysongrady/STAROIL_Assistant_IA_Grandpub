// Users page: sub-user management of the connected entreprise client.
//
// The admin creates sub-users with exactly ONE functional group
// ("Gestionnaire de flotte" / "Directeur finance", read from
// `/authentication/groups/` and allow-listed), then activates, deactivates,
// changes the role or deletes them. The admin can never act on their own row,
// and sets an initial password during creation.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { isValidPhoneNumber } from 'libphonenumber-js/max'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Lock,
  Mail,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserRound,
  UserX,
  Users,
} from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import {
  ConfirmDialog,
  DetailModal,
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
  FORM_DIALOG_CONTENT_CLASS,
  FORM_DIALOG_TITLE_CLASS,
  FORM_FIELD_CLASS,
  FORM_SECTION_CLASS,
  FormModal,
  FormModalLayout,
  FormSection,
  FormSectionHeading,
  FormStepper,
  type StepperStep,
} from '@/components/common'
import { InputField, PhoneField, PrimeSelectField } from '@/components/forms'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KpiCard } from '@/components/ui/kpi-card'
import { Label } from '@/components/ui/label'
import { ModalFooter } from '@/components/ui/modal'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import {
  CLIENT_ROLE_ORDER,
  CLIENT_ROLE_GROUPS,
  getClientRoleLabel,
  isClientAdminGroup,
  isClientRoleGroup,
  resolveClientRole,
} from '@/lib/clientRoles'
import { useConducteurList, useUpdateConducteur } from '@/pages/client/flotte/drivers/hooks'
import type { Conducteur, ConducteurFormValues } from '@/pages/client/flotte/drivers/types'
import { useAuthStore } from '@/store'
import {
  useActivateClientUser,
  useAssignableGroups,
  useClientUsers,
  useCreateClientUser,
  useDeactivateClientUser,
  useDeleteClientUser,
  useUpdateClientUser,
  useGroupCatalog,
} from '../hooks/useClientUsers'
import type { ClientUser, ClientUserCreatePayload } from '../types'
import { UserDetailPage } from './UserDetailPage'

interface UserFormState {
  nom: string
  prenom: string
  email: string
  password: string
  telephone: string
  /** Selected group id as string; empty until the admin chooses. */
  roleId: string
  est_actif: boolean
}

const EMPTY_FORM: UserFormState = {
  nom: '',
  prenom: '',
  email: '',
  password: '',
  telephone: '',
  roleId: '',
  est_actif: true,
}

const toForm = (user: ClientUser): UserFormState => ({
  nom: user.last_name,
  prenom: user.first_name,
  email: user.email,
  password: '',
  telephone: user.telephone ?? '',
  roleId: user.groups.length > 0 ? String(user.groups[0]) : '',
  est_actif: user.is_active,
})

function getConducteurFormValues(driver: Conducteur, est_actif: boolean): ConducteurFormValues {
  return {
    nom: driver.nom,
    prenom: driver.prenom,
    telephone: driver.telephone,
    email: driver.email,
    numero_permis: driver.numero_permis,
    vehicule: driver.vehicule,
    est_actif,
  }
}

const ALL_TAB = 'all'
const DEFAULT_PAGE_SIZE = 10

/** Accent- and case-insensitive comparison key for the list search. */
const normalizeSearch = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// Primary violet at 60% with white text, no hover and a not-allowed cursor.
const DISABLED_SAVE_CLASS =
  'disabled:bg-primary/60 disabled:text-white disabled:opacity-100 disabled:pointer-events-auto disabled:cursor-not-allowed disabled:shadow-none disabled:hover:bg-primary/60 disabled:hover:text-white'

export function EnterpriseUsersPage() {
  const { t } = useTranslation()
  const [detailId, setDetailId] = useState<string | null>(null)

  const createStepperSteps: StepperStep[] = [
    { id: 'identity', label: t('users.stepIdentity'), icon: UserRound },
    { id: 'security', label: t('users.stepSecurity'), icon: ShieldCheck },
    { id: 'review', label: t('users.stepReview'), icon: Eye },
  ]

  const { toast } = useToast()
  const currentUserId = useAuthStore((state) => state.user?.id ?? null)
  const currentUserGroups = useAuthStore((state) => state.user?.groups ?? [])
  const clientId = useAuthStore((state) => state.user?.clientId ?? null)

  const {
    data: allUsers = [],
    isLoading,
    isError,
    refetch,
  } = useClientUsers()
  const {
    data: groups = [],
    isLoading: isGroupsLoading,
    isError: isGroupsError,
    error: groupsError,
  } = useAssignableGroups()
  const { data: conducteursData, isLoading: isConducteursLoading } = useConducteurList({ no_pagination: true })
  const { data: allGroups = [] } = useGroupCatalog()
  const createClientUser = useCreateClientUser()
  const updateClientUser = useUpdateClientUser()
  const activateClientUser = useActivateClientUser()
  const deactivateClientUser = useDeactivateClientUser()
  const deleteClientUser = useDeleteClientUser()
  const updateConducteur = useUpdateConducteur()

  const [search, setSearch] = useState('')
  const [userTab, setUserTab] = useState<string>(ALL_TAB)
  const [statusFilter, setStatusFilter] = useState('')
  const [sort, setSort] = useState('-created_at')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const [editing, setEditing] = useState<ClientUser | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM)
  const [createStep, setCreateStep] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [submitLoading, setSubmitLoading] = useState(false)

  const [confirming, setConfirming] = useState<{
    type: 'delete' | 'deactivate'
    user: ClientUser
  } | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  const [roleTarget, setRoleTarget] = useState<ClientUser | null>(null)
  const [roleValue, setRoleValue] = useState('')
  const [roleError, setRoleError] = useState('')
  const [roleLoading, setRoleLoading] = useState(false)

  const groupNameById = useMemo(
    () => new Map(groups.map((group) => [String(group.id), group.name] as const)),
    [groups],
  )
  const allGroupNameById = useMemo(
    () => new Map(allGroups.map((group) => [String(group.id), group.name] as const)),
    [allGroups],
  )

  // Keep the fleet role followed by Conducteurs; finance remains after them.
  const orderedGroups = useMemo(
    () => [...groups].sort((a, b) => {
      const aOrder = CLIENT_ROLE_ORDER.indexOf(resolveClientRole([a.name])!)
      const bOrder = CLIENT_ROLE_ORDER.indexOf(resolveClientRole([b.name])!)
      return aOrder - bOrder || a.name.localeCompare(b.name, 'fr')
    }),
    [groups],
  )
  const selectedRoleGroup = groups.find((group) => String(group.id) === form.roleId)
  const selectedRole = selectedRoleGroup ? resolveClientRole([selectedRoleGroup.name]) : null

  // Rôle métier uniquement :
  // sans groupe métier, l'utilisateur est l'admin de l'entreprise.
  const roleNameOf = (user: ClientUser): string | null => {
    const match = [...(user.groups_display ?? []), ...user.groups
      .map((id) => groupNameById.get(String(id)))]
      .find((name): name is string => typeof name === 'string' && isClientRoleGroup(name))
    return match ? getClientRoleLabel(match) : null
  }
  const isClientAdminUser = (user: ClientUser) =>
    (user.groups_display ?? []).some(isClientAdminGroup) ||
    (user.id === currentUserId && currentUserGroups.some(isClientAdminGroup)) ||
    (user.id === currentUserId && !currentUserGroups.some(isClientRoleGroup)) ||
    user.groups.some((id) => isClientAdminGroup(allGroupNameById.get(String(id)) ?? ''))

  const conductorGroupIds = useMemo(
    () => new Set(groups.filter((group) => resolveClientRole([group.name]) === 'conductor').map((group) => String(group.id))),
    [groups],
  )
  const conducteursByEmail = useMemo(
    () => new Map((conducteursData?.results ?? []).filter((driver) => driver.email).map((driver) => [driver.email!.trim().toLowerCase(), driver] as const)),
    [conducteursData],
  )
  const isConductorUser = (user: ClientUser) =>
    (user.groups_display ?? []).some((name) => resolveClientRole([name]) === 'conductor') ||
    user.groups.some((id) => conductorGroupIds.has(String(id)))
  const conductorForUser = (user: ClientUser) =>
    isConductorUser(user) ? conducteursByEmail.get(user.email.trim().toLowerCase()) : undefined
  const isUserActive = (user: ClientUser) => {
    const driver = conductorForUser(user)
    return driver ? driver.est_actif && user.is_active : user.is_active
  }
  const fullName = (user: ClientUser) => {
    const driver = conductorForUser(user)
    return driver
      ? [driver.prenom, driver.nom].filter(Boolean).join(' ')
      : `${user.first_name} ${user.last_name}`.trim()
  }
  const telephoneOf = (user: ClientUser) => {
    const driver = conductorForUser(user)
    return driver ? driver.telephone ?? '—' : user.telephone ?? '—'
  }
  const emailOf = (user: ClientUser) => conductorForUser(user)?.email ?? user.email

  // The allow-listed names that the server did NOT return: explicit message,
  // never a silently incomplete role selector.
  const missingGroups = useMemo(
    () =>
      CLIENT_ROLE_GROUPS.filter(
        (name) => !groups.some((group) => resolveClientRole([group.name]) === resolveClientRole([name])),
      ),
    [groups],
  )

  const identitySchema = useMemo(
    () =>
      z.object({
        nom: z.string().min(2, t('users.errorNom')),
        prenom: z.string().min(2, t('users.errorPrenom')),
        email: z
          .string()
          .min(1, t('users.errorEmailRequired'))
          .refine((value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value), {
            message: t('users.errorEmail'),
          }),
        telephone: z
          .string()
          .min(1, t('common.required'))
          .refine((value) => isValidPhoneNumber(value), t('settings.errorPhone')),
      }),
    [t],
  )
  const securitySchema = useMemo(
    () =>
      z.object({
        password: z.string().min(1, t('users.errorPasswordRequired')),
        roleId: z.string().min(1, t('users.errorRole')),
      }),
    [t],
  )
  const creationIdentitySchema = useMemo(
    () => identitySchema.extend({ roleId: securitySchema.shape.roleId }),
    [identitySchema, securitySchema],
  )
  const schema = useMemo(
    () =>
      identitySchema.extend({
        password: editing ? z.string() : securitySchema.shape.password,
        roleId: securitySchema.shape.roleId,
      }),
    [editing, identitySchema, securitySchema],
  )

  // Live validity: required fields, email and phone, plus password/role on
  // creation. The submit buttons stay visible but disabled until it passes.
  const formIsValid = useMemo(() => schema.safeParse(form).success, [form, schema])

  const scopedUsers = useMemo(() => {
    // Interim client scoping: the endpoint has no `client` filter. Staff
    // accounts have no linked client and legitimately see every user.
    const scoped = clientId
      ? allUsers.filter((user) => user.client === clientId)
      : allUsers
    const query = normalizeSearch(search.trim())
    const digitsQuery = query.replace(/\D/g, '')
    const filtered = query
      ? scoped.filter((user) => {
          const driver = conductorForUser(user)
          const matchesText = [
            driver?.nom,
            driver?.prenom,
            driver?.email,
            driver?.telephone,
            user.first_name,
            user.last_name,
            user.email,
            user.telephone,
            user.username,
          ]
            .filter((value): value is string => typeof value === 'string')
            .some((value) => normalizeSearch(value).includes(query))
          const matchesDigits =
            digitsQuery !== '' &&
            normalizeSearch(driver?.telephone ?? user.telephone ?? '')
              .replace(/\D/g, '')
              .includes(digitsQuery)
          return matchesText || matchesDigits
        })
      : scoped
    const byStatus =
      statusFilter === ''
        ? filtered
        : filtered.filter((user) => String(isUserActive(user)) === statusFilter)
    const byTab =
      userTab === ALL_TAB
        ? byStatus
        : byStatus.filter((user) => user.groups.includes(Number(userTab)))
    const descending = sort.startsWith('-')
    const field = sort.replace(/^-/, '') as keyof Pick<
      ClientUser,
      'first_name' | 'last_name' | 'email' | 'is_active' | 'created_at'
    >
    return [...byTab].sort((a, b) => {
      const driverA = conductorForUser(a)
      const driverB = conductorForUser(b)
      const valueForSort = (user: ClientUser, driver: Conducteur | undefined) => {
        if (field === 'first_name') return driver?.prenom ?? user.first_name
        if (field === 'last_name') return driver?.nom ?? user.last_name
        if (field === 'email') return driver?.email ?? user.email
        if (field === 'created_at') return driver?.created_at ?? user.created_at
        if (field === 'is_active') return String(isUserActive(user))
        return user[field]
      }
      const av = String(valueForSort(a, driverA) ?? '')
      const bv = String(valueForSort(b, driverB) ?? '')
      const cmp = av.localeCompare(bv, 'fr', { numeric: true })
      return descending ? -cmp : cmp
    })
  }, [allUsers, clientId, search, userTab, statusFilter, sort, conducteursByEmail, conductorGroupIds, allGroupNameById])

  const total = scopedUsers.length
  const activeCount = scopedUsers.filter(isUserActive).length
  const inactiveCount = total - activeCount
  const items = scopedUsers.slice((page - 1) * pageSize, page * pageSize)

  const resetPage = () => setPage(1)
  const isSelf = (user: ClientUser) => currentUserId !== null && user.id === currentUserId

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setCreateStep(0)
    setErrors({})
    setSubmitError('')
    setFormOpen(true)
  }

  const openEdit = (user: ClientUser) => {
    setEditing(user)
    const driver = conductorForUser(user)
    setForm(driver
      ? {
          ...toForm(user),
          nom: driver.nom,
          prenom: driver.prenom ?? '',
          email: driver.email ?? user.email,
          telephone: driver.telephone ?? user.telephone ?? '',
          est_actif: driver.est_actif && user.is_active,
        }
      : toForm(user))
    setCreateStep(0)
    setErrors({})
    setSubmitError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (submitLoading) return
    setFormOpen(false)
    setEditing(null)
    setForm(EMPTY_FORM)
    setCreateStep(0)
    setErrors({})
    setSubmitError('')
  }

  const handleCreateNext = () => {
    const result = createStep === 0
      ? creationIdentitySchema.safeParse(form)
      : securitySchema.safeParse(form)
    if (!result.success) {
      const next: Record<string, string> = {}
      for (const issue of result.error.issues) next[String(issue.path[0])] = issue.message
      setErrors(next)
      return
    }
    setErrors({})
    setCreateStep((step) => step + 1)
  }

  const handleCreate = async () => {
    // Full form (identity + security): a direct call can never bypass step 1.
    const result = schema.safeParse(form)
    if (!result.success) {
      const next: Record<string, string> = {}
      for (const issue of result.error.issues) next[String(issue.path[0])] = issue.message
      setErrors(next)
      return
    }

    setSubmitLoading(true)
    setSubmitError('')
    try {
      const telephone = form.telephone.trim()
      const payload: ClientUserCreatePayload = {
        email: form.email.trim(),
        password: form.password,
        first_name: form.prenom.trim(),
        last_name: form.nom.trim(),
        is_active: form.est_actif,
        groups: [Number(form.roleId)],
      }
      if (telephone) payload.telephone = telephone

      await createClientUser.mutateAsync(payload)
      toast.success(t('common.saved'))
      setFormOpen(false)
      setEditing(null)
      setForm(EMPTY_FORM)
      setCreateStep(0)
      setErrors({})
      resetPage()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : t('common.error'))
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleSubmit = async () => {
    const result = schema.safeParse(form)
    if (!result.success) {
      const next: Record<string, string> = {}
      for (const issue of result.error.issues) next[String(issue.path[0])] = issue.message
      setErrors(next)
      return
    }
    setSubmitLoading(true)
    setSubmitError('')
    try {
      const telephone = form.telephone.trim()
      // Identity, status and ONE group id only; no client or privileged flags.
      const payload: Omit<ClientUserCreatePayload, 'password'> = {
        email: form.email.trim(),
        first_name: form.prenom.trim(),
        last_name: form.nom.trim(),
        is_active: form.est_actif,
        groups: [Number(form.roleId)],
      }
      if (telephone) payload.telephone = telephone

      if (editing) {
        const driver = conductorForUser(editing)
        await Promise.all([
          updateClientUser.mutateAsync({ id: editing.id, payload }),
          ...(driver
            ? [updateConducteur.mutateAsync({
                id: driver.id,
                values: {
                  ...getConducteurFormValues(driver, form.est_actif),
                  nom: form.nom.trim(),
                  prenom: form.prenom.trim() || null,
                  telephone: telephone || null,
                  email: form.email.trim(),
                },
              })]
            : []),
        ])
        toast.success(t('common.saved'))
      } else {
        await createClientUser.mutateAsync({ ...payload, password: form.password })
        toast.success(t('common.saved'))
      }
      setFormOpen(false)
      setEditing(null)
      setForm(EMPTY_FORM)
      setCreateStep(0)
      setErrors({})
      resetPage()
    } catch (error) {
      // Backend message in the modal (email already used, etc.), modal stays open.
      setSubmitError(error instanceof Error ? error.message : t('common.error'))
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleActivate = async (user: ClientUser) => {
    try {
      await Promise.all([
        activateClientUser.mutateAsync(user.id),
        ...(conductorForUser(user) ? [updateConducteur.mutateAsync({
          id: conductorForUser(user)!.id,
          values: getConducteurFormValues(conductorForUser(user)!, true),
        })] : []),
      ])
      toast.success(t('users.activated'))
      resetPage()
    } catch {
      toast.error(t('common.error'))
    }
  }

  const handleToggleStatus = (user: ClientUser) => {
    if (isUserActive(user)) setConfirming({ type: 'deactivate', user })
    else void handleActivate(user)
  }

  const handleConfirm = async () => {
    if (!confirming) return
    setConfirmLoading(true)
    try {
      if (confirming.type === 'delete') {
        await deleteClientUser.mutateAsync(confirming.user.id)
        toast.success(t('common.deleted'))
      } else {
        const driver = conductorForUser(confirming.user)
        await Promise.all([
          deactivateClientUser.mutateAsync(confirming.user.id),
          ...(driver ? [updateConducteur.mutateAsync({
            id: driver.id,
            values: getConducteurFormValues(driver, false),
          })] : []),
        ])
        toast.success(t('users.deactivated'))
      }
      setConfirming(null)
      resetPage()
    } catch {
      toast.error(t('common.error'))
    } finally {
      setConfirmLoading(false)
    }
  }

  const openChangeRole = (user: ClientUser) => {
    setRoleTarget(user)
    setRoleValue(user.groups.length > 0 ? String(user.groups[0]) : '')
    setRoleError('')
  }

  const handleChangeRole = async () => {
    if (!roleTarget || !roleValue) {
      setRoleError(t('users.errorRole'))
      return
    }
    setRoleLoading(true)
    setRoleError('')
    try {
      await updateClientUser.mutateAsync({
        id: roleTarget.id,
        payload: { groups: [Number(roleValue)] },
      })
      toast.success(t('common.saved'))
      setRoleTarget(null)
      resetPage()
    } catch (error) {
      setRoleError(error instanceof Error ? error.message : t('common.error'))
    } finally {
      setRoleLoading(false)
    }
  }

  const isConductorTab =
    userTab !== ALL_TAB && groups.some((group) => String(group.id) === userTab && resolveClientRole([group.name]) === 'conductor')

  const columns: ReusableTableColumn<ClientUser>[] = [
    {
      key: 'last_name',
      header: t('users.nom'),
      sortable: true,
      render: (user) => (
        <span className="flex items-center gap-2 font-medium">
          <UserRound className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          {fullName(user)}
          {isSelf(user) && (
            <Badge variant="outline" className="text-muted-foreground px-1.5 py-0 text-[10px] leading-4">
              {t('users.you')}
            </Badge>
          )}
        </span>
      ),
    },
    {
      key: 'email',
      header: t('users.email'),
      render: (user) => <span className="text-muted-foreground">{emailOf(user)}</span>,
    },
    {
      key: 'telephone',
      header: t('users.telephone'),
      className: 'hidden md:table-cell',
      render: (user) => <span className="text-muted-foreground">{telephoneOf(user)}</span>,
    },
    {
      key: 'role',
      header: t('users.role'),
      render: (user) => {
        const roleName = roleNameOf(user)
        if (roleName) return <Badge variant="secondary">{roleName}</Badge>
        if (isClientAdminUser(user)) {
          return (
            <Badge className="border-transparent bg-violet-800 text-white">
              <ShieldCheck aria-hidden="true" />
              {t('users.admin')}
            </Badge>
          )
        }
        return <Badge variant="outline">{t('users.noRole')}</Badge>
      },
    },
    {
      key: 'is_active',
      header: t('common.status'),
      render: (user) =>
        isUserActive(user) ? (
          <Badge>{t('common.active')}</Badge>
        ) : (
          <Badge variant="secondary">{t('common.inactive')}</Badge>
        ),
    },
  ]

  const rowActionsFor = (user: ClientUser) => {
    if (isSelf(user)) return []
    const active = isUserActive(user)
    return [
      {
        label: t('users.viewDetails'),
        icon: Eye,
        onClick: () => setDetailId(user.id),
      },
      { label: t('common.edit'), icon: Pencil, onClick: () => openEdit(user) },
      {
        label: t('users.changeRole'),
        icon: ShieldCheck,
        onClick: () => openChangeRole(user),
      },
      {
        label: active ? t('users.deactivate') : t('users.activate'),
        icon: active ? UserX : UserCheck,
        onClick: () => handleToggleStatus(user),
      },
      {
        label: t('common.delete'),
        icon: Trash2,
        destructive: true,
        onClick: () => setConfirming({ type: 'delete', user }),
      },
    ]
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('account.users')}</h1>
          <p className="text-muted-foreground text-sm">{t('users.subtitle')}</p>
        </div>
        {!isConductorTab && (
          <Button onClick={openCreate} disabled={isGroupsLoading}>
            <Plus className="size-4" aria-hidden="true" />
            {t('users.add')}
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t('users.kpi.count')}
          value={total}
          hint={t('users.kpi.countHint')}
          tone="brand"
          icon={<Users className="size-4" aria-hidden="true" />}
        />
        <KpiCard
          label={t('users.kpi.active')}
          value={activeCount}
          hint={t('users.kpi.activeHint')}
          tone="secondary"
          icon={<UserCheck className="size-4" aria-hidden="true" />}
        />
        <KpiCard
          label={t('users.kpi.inactive')}
          value={inactiveCount}
          hint={t('users.kpi.inactiveHint')}
          tone="brand"
          icon={<UserX className="size-4" aria-hidden="true" />}
        />
        <KpiCard
          label={t('users.kpi.roles')}
          value={orderedGroups.length}
          hint={t('users.kpi.rolesHint')}
          tone="tertiary"
          icon={<ShieldCheck className="size-4" aria-hidden="true" />}
        />
      </div>

      <Tabs defaultValue={ALL_TAB} value={userTab} onValueChange={(value) => { setUserTab(value); resetPage() }} className="space-y-4">
        <TabsList className="h-auto w-fit flex-wrap justify-start p-1">
          <TabsTrigger value={ALL_TAB}>{t('users.tabs.all')}</TabsTrigger>
          {orderedGroups.map((group) => (
            <TabsTrigger key={group.id} value={String(group.id)}>
              {getClientRoleLabel(group.name)}
            </TabsTrigger>
          ))}
        </TabsList>
        <ReusableTable
          columns={columns}
          data={items}
          rowKey="id"
          searchable
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value)
            resetPage()
          }}
          searchPlaceholder={t('common.search')}
          selectFilters={[
            {
              key: 'statusFilter',
              label: t('common.status'),
              value: statusFilter,
              options: [
                { value: 'true', label: t('common.active') },
                { value: 'false', label: t('common.inactive') },
              ],
              allValue: '',
              allLabel: t('users.allStatus'),
              onChange: (value) => {
                setStatusFilter(value)
                resetPage()
              },
            },
          ]}
          banner={
            (isGroupsError || (!isGroupsLoading && missingGroups.length > 0)) ? (
              <p className="text-destructive text-sm" role="alert">
                {isGroupsError
                  ? groupsError.message
                  : t('users.missingGroups', { names: missingGroups.join(', ') })}
              </p>
            ) : undefined
          }
          selectable={false}
          sort={sort ?? null}
          onSortChange={(value) => {
            setSort(value ?? '-created_at')
            resetPage()
          }}
          pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
          loading={isLoading || isGroupsLoading || isConducteursLoading}
          error={isError ? true : undefined}
          errorTitle={t('common.error')}
          errorMessage={t('common.loadError')}
          onRetry={() => void refetch()}
          emptyMessage="Aucun utilisateur pour le moment. Les membres de votre équipe apparaîtront ici."
          exportFilename={t('users.title', 'Utilisateurs')}
          exportRows={scopedUsers}
          exportColumns={[
            { label: t('users.nom'), value: (user) => fullName(user) },
            { label: t('users.email'), value: emailOf },
            { label: t('users.telephone'), value: telephoneOf },
            { label: t('users.role'), value: (user) => roleNameOf(user) ?? (isClientAdminUser(user) ? t('users.admin') : t('users.noRole')) },
            { label: t('common.status'), value: (user) => (isUserActive(user) ? t('common.active') : t('common.inactive')) },
          ]}
          rowActions={rowActionsFor}
        />
      </Tabs>

      {!editing ? (
        <Dialog
          open={formOpen}
          onOpenChange={(open) => {
            if (!open) closeForm()
          }}
        >
          <DialogContent
            showCloseButton={false}
            className={cn(FORM_DIALOG_CONTENT_CLASS, 'sm:max-w-3xl')}
          >
            <FormModalLayout
              title={<DialogTitle className={FORM_DIALOG_TITLE_CLASS}>{t('users.addTitle')}</DialogTitle>}
              hint={t('users.addDescription')}
              onClose={closeForm}
              footer={
                <DialogFooter className="flex-row justify-between">
                  {createStep === 0 ? (
                    <>
                      <Button type="button" variant="outline" onClick={closeForm} disabled={submitLoading} className={FORM_BUTTON_SECONDARY_CLASS}>
                        {t('common.cancel')}
                      </Button>
                      <Button type="button" onClick={handleCreateNext} disabled={submitLoading} className={FORM_BUTTON_PRIMARY_CLASS}>
                        {t('users.next')}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    </>
                  ) : createStep === 1 ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCreateStep(0)}
                        disabled={submitLoading}
                        className={FORM_BUTTON_SECONDARY_CLASS}
                      >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        {t('users.back')}
                      </Button>
                      <Button
                        type="button"
                        onClick={handleCreateNext}
                        disabled={submitLoading}
                        className={FORM_BUTTON_PRIMARY_CLASS}
                      >
                        {t('users.next')}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button type="button" variant="outline" onClick={() => setCreateStep(1)} disabled={submitLoading} className={FORM_BUTTON_SECONDARY_CLASS}>
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        {t('users.back')}
                      </Button>
                      <Button
                        type="button"
                        onClick={() => void handleCreate()}
                        disabled={submitLoading || groups.length === 0 || !formIsValid}
                        className={cn(FORM_BUTTON_PRIMARY_CLASS, DISABLED_SAVE_CLASS)}
                      >
                        {submitLoading ? t('common.loading') : t('users.createUser')}
                      </Button>
                    </>
                  )}
                </DialogFooter>
              }
            >
              <FormStepper
                steps={createStepperSteps}
                current={createStep + 1}
                label={t('users.stepsLabel', 'Étapes')}
                completedTone="primary"
              />
              <section className={cn('space-y-3', FORM_SECTION_CLASS)}>
                <FormSectionHeading
                  icon={
                    createStep === 0 ? UserRound : createStep === 1 ? ShieldCheck : UserCheck
                  }
                >
                  {createStep === 0
                    ? t('users.stepIdentity')
                    : createStep === 1
                      ? t('users.stepSecurity')
                      : t('users.stepReview')}
                </FormSectionHeading>
                {createStep === 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      id="user-nom"
                      name="nom"
                      label={t('users.nom')}
                      required
                      error={errors.nom}
                      icon={UserRound}
                      maxLength={150}
                      autoComplete="family-name"
                      placeholder={t('users.placeholders.nom')}
                      value={form.nom}
                      onChange={(event) => {
                        setForm((prev) => ({ ...prev, nom: event.target.value }))
                        setErrors((prev) => ({ ...prev, nom: '' }))
                      }}

                      className={FORM_FIELD_CLASS}
                    />
                    <InputField
                      id="user-prenom"
                      name="prenom"
                      label={t('users.prenom')}
                      required
                      error={errors.prenom}
                      icon={UserRound}
                      maxLength={150}
                      autoComplete="given-name"
                      placeholder={t('users.placeholders.prenom')}
                      value={form.prenom}
                      onChange={(event) => {
                        setForm((prev) => ({ ...prev, prenom: event.target.value }))
                        setErrors((prev) => ({ ...prev, prenom: '' }))
                      }}

                      className={FORM_FIELD_CLASS}
                    />
                    <InputField
                      id="user-email"
                      name="email"
                      label={t('users.email')}
                      required
                      error={errors.email}
                      icon={Mail}
                      type="email"
                      maxLength={254}
                      autoComplete="email"
                      placeholder={t('users.placeholders.email')}
                      value={form.email}
                      onChange={(event) => {
                        setForm((prev) => ({ ...prev, email: event.target.value }))
                        setErrors((prev) => ({ ...prev, email: '' }))
                      }}

                      className={FORM_FIELD_CLASS}
                    />
                    <PhoneField
                      id="user-tel"
                      name="telephone"
                      label={t('users.telephone')}
                      error={errors.telephone}
                      required
                      value={form.telephone}
                      onChange={(telephone) => {
                        setForm((prev) => ({ ...prev, telephone }))
                        setErrors((prev) => ({ ...prev, telephone: '' }))
                      }}
                    />
                    <PrimeSelectField
                      id="user-role"
                      label={t('users.role')}
                      required
                      error={errors.roleId}
                      // icon={ShieldCheck}
                      placeholder={t('users.chooseRole')}
                      value={form.roleId}
                      options={orderedGroups.map((group) => ({
                        value: String(group.id),
                        label: getClientRoleLabel(group.name),
                      }))}
                      onValueChange={(roleId) => {
                        setForm((prev) => ({ ...prev, roleId }))
                        setErrors((prev) => ({ ...prev, roleId: '' }))
                      }}
                      appendTo="self"
                      wrapperClassName="relative focus-within:z-20 sm:col-span-2"
                    />
                  </div>
                ) : createStep === 1 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <p className="text-muted-foreground rounded-lg border border-border bg-muted/40 p-3 text-sm sm:col-span-2">
                      {selectedRole ? t(`users.roleDescriptions.${selectedRole}`) : ''}
                    </p>
                    <InputField
                      id="user-password"
                      name="password"
                      label={t('users.password')}
                      required
                      error={errors.password}
                      icon={Lock}
                      type="password"
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(event) => {
                        setForm((prev) => ({ ...prev, password: event.target.value }))
                        setErrors((prev) => ({ ...prev, password: '' }))
                      }}

                      className={FORM_FIELD_CLASS}
                    />
                    <div className="flex items-center justify-between gap-4 sm:col-span-2">
                      <div className="space-y-0.5">
                        <Label htmlFor="user-actif">{t('users.estActif')}</Label>
                        <p className="text-muted-foreground text-xs">{t('users.activeDescription')}</p>
                      </div>
                      <Switch
                        id="user-actif"
                        checked={form.est_actif}
                        onCheckedChange={(checked) => setForm((prev) => ({ ...prev, est_actif: checked }))}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-2">
                    <div><p className="text-muted-foreground text-xs">{t('users.nom')}</p><p className="text-sm font-medium">{form.nom}</p></div>
                    <div><p className="text-muted-foreground text-xs">{t('users.prenom')}</p><p className="text-sm font-medium">{form.prenom}</p></div>
                    <div><p className="text-muted-foreground text-xs">{t('users.email')}</p><p className="text-sm font-medium">{form.email}</p></div>
                    <div><p className="text-muted-foreground text-xs">{t('users.telephone')}</p><p className="text-sm font-medium">{form.telephone}</p></div>
                    <div><p className="text-muted-foreground text-xs">{t('users.role')}</p><p className="text-sm font-medium">{selectedRoleGroup ? getClientRoleLabel(selectedRoleGroup.name) : '—'}</p></div>
                    <div><p className="text-muted-foreground text-xs">{t('users.password')}</p><p className="text-sm font-medium">{t('users.passwordSet')}</p></div>
                    <div><p className="text-muted-foreground text-xs">{t('common.status')}</p><p className="text-sm font-medium">{form.est_actif ? t('common.active') : t('common.inactive')}</p></div>
                  </div>
                )}
                {submitError && (
                  <p className="text-destructive text-sm" role="alert">
                    {submitError}
                  </p>
                )}
              </section>
            </FormModalLayout>
          </DialogContent>
        </Dialog>
      ) : (
        <FormModal
          open={formOpen}
          onClose={closeForm}
          title={t('users.editTitle')}
          hint={t('users.subtitle')}
          footer={
            <ModalFooter className="mt-0">
              <Button variant="outline" onClick={closeForm} disabled={submitLoading} className={FORM_BUTTON_SECONDARY_CLASS}>
                {t('common.cancel')}
              </Button>
              <Button
                onClick={() => void handleSubmit()}
                disabled={submitLoading || groups.length === 0 || !formIsValid}
                className={cn(FORM_BUTTON_PRIMARY_CLASS, DISABLED_SAVE_CLASS)}
              >
                {submitLoading ? t('common.loading') : t('common.save')}
              </Button>
            </ModalFooter>
          }
        >
          <FormSection title={t('formModal.sections.identity')} icon={UserRound} className={FORM_SECTION_CLASS}>
            <InputField
              id="user-nom"
              name="nom"
              label={t('users.nom')}
              required
              error={errors.nom}
              icon={UserRound}
              maxLength={150}
              autoComplete="family-name"
              placeholder={t('users.placeholders.nom')}
              value={form.nom}
              onChange={(event) => setForm((prev) => ({ ...prev, nom: event.target.value }))}

              className={FORM_FIELD_CLASS}
            />
            <InputField
              id="user-prenom"
              name="prenom"
              label={t('users.prenom')}
              required
              error={errors.prenom}
              icon={UserRound}
              maxLength={150}
              autoComplete="given-name"
              placeholder={t('users.placeholders.prenom')}
              value={form.prenom}
              onChange={(event) => setForm((prev) => ({ ...prev, prenom: event.target.value }))}

              className={FORM_FIELD_CLASS}
            />
          </FormSection>
          <FormSection title={t('formModal.sections.contact')} icon={Mail} className={FORM_SECTION_CLASS}>
            <InputField
              id="user-email"
              name="email"
              label={t('users.email')}
              required
              error={errors.email}
              icon={Mail}
              type="email"
              maxLength={254}
              autoComplete="email"
              placeholder={t('users.placeholders.email')}
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}

              className={FORM_FIELD_CLASS}
            />
            <PhoneField
              id="user-tel"
              name="telephone"
              label={t('users.telephone')}
              error={errors.telephone}
              required
              value={form.telephone}
              onChange={(telephone) => setForm((prev) => ({ ...prev, telephone }))}
            />
          </FormSection>
          <FormSection title={t('formModal.sections.details')} icon={ShieldCheck} className={FORM_SECTION_CLASS}>
            <PrimeSelectField
              id="user-role"
              label={t('users.role')}
              required
              error={errors.roleId}
              icon={ShieldCheck}
              placeholder={t('users.chooseRole')}
              value={form.roleId}
              options={orderedGroups.map((group) => ({
                value: String(group.id),
                label: getClientRoleLabel(group.name),
              }))}
              onValueChange={(roleId) => setForm((prev) => ({ ...prev, roleId }))}
              appendTo="self"
              wrapperClassName="sm:col-span-2"
            />
            <div className="flex items-center gap-2 sm:col-span-2">
              <Switch
                id="user-actif"
                checked={form.est_actif}
                onCheckedChange={(checked) => setForm((prev) => ({ ...prev, est_actif: checked }))}
              />
              <Label htmlFor="user-actif">{t('users.estActif')}</Label>
            </div>
          </FormSection>
          {submitError && (
            <p className="text-destructive text-sm" role="alert">
              {submitError}
            </p>
          )}
        </FormModal>
      )}

      <FormModal
        open={roleTarget !== null}
        onClose={() => setRoleTarget(null)}
        title={t('users.changeRoleTitle', { name: roleTarget ? fullName(roleTarget) : '' })}
        footer={
          <ModalFooter className="mt-0">
            <Button variant="outline" onClick={() => setRoleTarget(null)} disabled={roleLoading} className={FORM_BUTTON_SECONDARY_CLASS}>
              {t('common.cancel')}
            </Button>
            <Button onClick={() => void handleChangeRole()} disabled={roleLoading} className={FORM_BUTTON_PRIMARY_CLASS}>
              {roleLoading ? t('common.loading') : t('common.save')}
            </Button>
          </ModalFooter>
        }
      >
        <PrimeSelectField
          id="user-change-role"
          label={t('users.role')}
          required
          error={roleError}
          icon={ShieldCheck}
          placeholder={t('users.chooseRole')}
          value={roleValue}
          options={orderedGroups.map((group) => ({
            value: String(group.id),
            label: getClientRoleLabel(group.name),
          }))}
          onValueChange={setRoleValue}
          appendTo="self"
        />
      </FormModal>

      <ConfirmDialog
        open={confirming !== null}
        title={t('common.confirmDelete')}
        description={
          confirming?.type === 'deactivate'
            ? t('users.deactivateConfirm', { name: confirming ? fullName(confirming.user) : '' })
            : t('users.deleteConfirm', { name: confirming ? fullName(confirming.user) : '' })
        }
        loading={confirmLoading}
        onConfirm={() => void handleConfirm()}
        onClose={() => setConfirming(null)}
      />

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title={t('users.detailTitle')}
      >
        {detailId !== null ? <UserDetailPage id={detailId} embedded /> : null}
      </DetailModal>
    </div>
  )
}
