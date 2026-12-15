import { Car, Gauge, Hash, QrCode, UserRound, Fuel } from 'lucide-react'
import { CheckboxField, InputField, SelectField } from '@/components/forms'
import { FORM_SECTION_CLASS, FormSection } from '@/components/common'
import { sortByLabel } from '@/utils'
import type { ProfilConsommation, TypeCarburant, VehiculeFormValues } from '../types'

interface VehiculeFormFieldsProps {
  form: VehiculeFormValues
  errors: Record<string, string>
  onChange: (name: keyof VehiculeFormValues, value: unknown) => void
  typesCarburant: TypeCarburant[]
  profils: ProfilConsommation[]
  /** Affiche les champs entreprise (profil de consommation, dotation). */
  showProfil: boolean
  /** Wizard step: 0 = identification, 1 = carburant & suivi. */
  step: 0 | 1
  fieldClassName: string
  yearInput: string
  onYearChange: (value: string) => void
}

export function VehiculeFormFields({
  form,
  errors,
  onChange,
  typesCarburant,
  profils,
  showProfil,
  step,
  fieldClassName,
  yearInput,
  onYearChange,
}: VehiculeFormFieldsProps) {
  if (step === 0) {
    return (
      <FormSection
        title="Identification"
        icon={Car}
        className={FORM_SECTION_CLASS}
        gridClassName="gap-x-6 gap-y-4"
      >
        <InputField
          id="vehicule-field-immatriculation"
          label="Immatriculation"
          required
          error={errors.immatriculation}
          icon={Car}
          placeholder="Ex. BUR 2323 A"
          value={form.immatriculation}
          onChange={(e) => onChange('immatriculation', e.target.value)}
          className={fieldClassName}
        />
        <InputField
          id="vehicule-field-marque"
          label="Marque"
          error={errors.marque}
          icon={Car}
          placeholder="Ex. Toyota"
          value={form.marque ?? ''}
          onChange={(e) => onChange('marque', e.target.value)}
          className={fieldClassName}
        />
        <InputField
          id="vehicule-field-modele"
          label="Modèle"
          error={errors.modele}
          icon={UserRound}
          placeholder="Ex. Hilux"
          value={form.modele ?? ''}
          onChange={(e) => onChange('modele', e.target.value)}
          className={fieldClassName}
        />
        <InputField
          id="vehicule-field-annee_fabrication"
          label="Année fabrication"
          error={errors.annee_fabrication}
          icon={Hash}
          type="text"
          inputMode="numeric"
          maxLength={4}
          pattern="[0-9]{0,4}"
          placeholder="Ex. 2022"
          value={yearInput}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, '').slice(0, 4)
            onYearChange(value)
          }}
          className={fieldClassName}
        />
      </FormSection>
    )
  }

  return (
    <FormSection
      title="Carburant & suivi"
      icon={Fuel}
      className={FORM_SECTION_CLASS}
      gridClassName="gap-x-6 gap-y-4"
    >
      <SelectField
        id="vehicule-field-type_carburant"
        label="Type carburant"
        required
        error={errors.type_carburant}
        // icon={Fuel}
        placeholder="Sélectionner"
        value={form.type_carburant != null ? String(form.type_carburant) : ''}
        appendTo="self"
        options={sortByLabel(typesCarburant, (type) =>
          type.description ? `${type.code} — ${type.description}` : type.code,
        ).map((type) => ({
          value: String(type.id),
          label: type.description ? `${type.code} — ${type.description}` : type.code,
        }))}
        onValueChange={(value) => onChange('type_carburant', value === '' ? null : Number(value))}
      />
      {showProfil && (
        <>
          <SelectField
            id="vehicule-field-profil"
            label="Profil consommation"
            error={errors.profil}
            // icon={UserRound}
            placeholder="Selectionner"
            value={form.profil ?? ''}
            appendTo="self"
            options={sortByLabel(profils, (profil) => profil.nom).map((profil) => ({
              value: profil.id,
              label: profil.nom,
            }))}
            onValueChange={(value) => onChange('profil', value || null)}
          />
          <InputField
            id="vehicule-field-dotation_volume"
            label="Dotation volume"
            error={errors.dotation_volume}
            icon={Gauge}
            placeholder="Ex. 100"
            value={form.dotation_volume ?? ''}
            onChange={(e) =>
              onChange('dotation_volume', e.target.value === '' ? null : e.target.value)
            }
            className={fieldClassName}
          />
        </>
      )}
      <InputField
        id="vehicule-field-tag_qr"
        label="Tag QR"
        error={errors.tag_qr}
        icon={QrCode}
        placeholder="Ex. QR-000123"
        value={form.tag_qr ?? ''}
        onChange={(e) => onChange('tag_qr', e.target.value)}
        className={fieldClassName}
      />
      <CheckboxField
        id="vehicule-field-est_actif"
        label="Actif"
        checked={Boolean(form.est_actif)}
        onCheckedChange={(checked) => onChange('est_actif', Boolean(checked))}
        wrapperClassName="sm:col-span-2"
      />
    </FormSection>
  )
}
