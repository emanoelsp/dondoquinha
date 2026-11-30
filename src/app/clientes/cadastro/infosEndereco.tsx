import type React from "react"
import type { UseFormRegister, FieldErrors, UseFormSetValue } from "react-hook-form"
import {
  MapPin,
  Building2,
  Hash,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Truck,
} from "lucide-react"
import type { FormSchema } from "../utilitarios/validacampos"
import { maskCEP } from "../utilitarios/mascaras"
import type { FieldValidationStatus } from "./infosPessoal"

interface AddressFormProps {
  register: UseFormRegister<FormSchema>
  errors: FieldErrors<FormSchema>
  setValue: UseFormSetValue<FormSchema>
  handleCepBlur: (event: React.FocusEvent<HTMLInputElement>) => void
  cepStatus: FieldValidationStatus
  cepMessage: string
  isLoadingCep: boolean
  addressPreview?: string
  cityPreview?: string
  statePreview?: string
}

const BRAZILIAN_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
  "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
]

export const AddressForm: React.FC<AddressFormProps> = ({
  register,
  errors,
  handleCepBlur,
  cepStatus,
  cepMessage,
  isLoadingCep,
  addressPreview = "",
  cityPreview = "",
  statePreview = "",
}) => {
  const cepRegistration = register("zipCode")
  const hasCepError = Boolean(errors.zipCode) || cepStatus === "invalid"
  const isCepValid = !errors.zipCode && cepStatus === "valid"

  const baseInputWithIconClasses =
    "block w-full h-14 pl-14 pr-11 text-base sm:text-sm font-medium text-gray-900 bg-gray-50/70 hover:bg-white focus:bg-white border-2 rounded-2xl transition-all duration-200 placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:ring-4"

  const baseInputPlainClasses =
    "block w-full h-14 px-4 text-base sm:text-sm font-medium text-gray-900 bg-gray-50/70 hover:bg-white focus:bg-white border-2 rounded-2xl transition-all duration-200 placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:ring-4"

  return (
    <div className="space-y-7">
      <div className="border-b border-pink-100/80 pb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-600 bg-pink-50 border border-pink-200/80 px-3 py-1 rounded-full mb-2">
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            Destino da Entrega
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
            Onde entregamos seus acessórios?
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Digite os 8 números do CEP para preenchermos sua rua, cidade e UF na hora.
          </p>
        </div>
        <a
          href="https://buscacepinter.correios.com.br/app/endereco/index.php"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-600 hover:text-pink-700 bg-pink-50 hover:bg-pink-100/80 border border-pink-200 rounded-xl min-h-[40px] px-3.5 py-2 transition-colors"
        >
          <span>Não sei meu CEP</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Card visual quando o CEP é localizado */}
      {isCepValid && (addressPreview || cityPreview) && !isLoadingCep && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 px-4 py-3.5 text-emerald-900">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Endereço localizado
              </p>
              <p className="text-sm font-semibold text-emerald-950">
                {addressPreview ? `${addressPreview} · ` : ""}
                {cityPreview}
                {statePreview ? ` / ${statePreview}` : ""}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-6 gap-x-6 gap-y-6">
        {/* CEP */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label htmlFor="zipCode" className="block text-sm font-bold text-gray-800">
              CEP <span className="text-pink-600">*</span>
            </label>
            {isCepValid && !isLoadingCep && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Válido
              </span>
            )}
          </div>
          <div className="relative group">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${
                hasCepError
                  ? "bg-red-100 text-red-600 border-red-200"
                  : isCepValid
                  ? "bg-emerald-100 text-emerald-600 border-emerald-200"
                  : "bg-pink-50 text-pink-500 border-pink-100 group-focus-within:bg-pink-500 group-focus-within:text-white"
              }`}
            >
              <MapPin className="h-4 w-4" />
            </span>
            <input
              id="zipCode"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="00000-000"
              maxLength={9}
              aria-invalid={hasCepError}
              aria-describedby={hasCepError ? "zipCode-error" : undefined}
              {...cepRegistration}
              onBlur={(e) => {
                cepRegistration.onBlur(e)
                handleCepBlur(e)
              }}
              onChange={(e) => {
                e.target.value = maskCEP(e.target.value)
                cepRegistration.onChange(e)
              }}
              className={`${baseInputWithIconClasses} tabular-nums ${
                hasCepError
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : isCepValid
                  ? "border-emerald-400 bg-emerald-50/30 focus:border-emerald-500 focus:ring-emerald-500/15"
                  : "border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15"
              }`}
            />
          </div>
          {(errors.zipCode || (cepStatus === "invalid" && cepMessage)) && (
            <div
              id="zipCode-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.zipCode?.message || cepMessage}</span>
            </div>
          )}
        </div>

        {/* Endereço / Logradouro */}
        <div className="sm:col-span-4">
          <label
            htmlFor="address"
            className="block text-sm font-bold text-gray-800 mb-2"
          >
            Rua / Avenida <span className="text-pink-600">*</span>
          </label>
          {isLoadingCep ? (
            <div
              aria-label="Buscando endereço pelo CEP..."
              className="h-14 w-full rounded-2xl bg-pink-100/70 animate-pulse border-2 border-pink-200"
            />
          ) : (
            <div className="relative group">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border bg-pink-50 text-pink-500 border-pink-100 group-focus-within:bg-pink-500 group-focus-within:text-white flex items-center justify-center transition-all duration-200"
              >
                <Building2 className="h-4 w-4" />
              </span>
              <input
                id="address"
                type="text"
                autoComplete="street-address"
                placeholder="Ex.: Avenida Paulista"
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? "address-error" : undefined}
                {...register("address")}
                className={`${baseInputWithIconClasses} ${
                  errors.address
                    ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                    : "border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15"
                }`}
              />
            </div>
          )}
          {errors.address && (
            <div
              id="address-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.address.message}</span>
            </div>
          )}
        </div>

        {/* Número */}
        <div className="sm:col-span-2">
          <label
            htmlFor="number"
            className="block text-sm font-bold text-gray-800 mb-2"
          >
            Número <span className="text-pink-600">*</span>
          </label>
          <div className="relative group">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border bg-pink-50 text-pink-500 border-pink-100 group-focus-within:bg-pink-500 group-focus-within:text-white flex items-center justify-center transition-all duration-200"
            >
              <Hash className="h-4 w-4" />
            </span>
            <input
              id="number"
              type="text"
              inputMode="text"
              placeholder="Ex.: 120"
              aria-invalid={Boolean(errors.number)}
              aria-describedby={errors.number ? "number-error" : undefined}
              {...register("number")}
              className={`${baseInputWithIconClasses} tabular-nums ${
                errors.number
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : "border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15"
              }`}
            />
          </div>
          {errors.number && (
            <div
              id="number-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.number.message}</span>
            </div>
          )}
        </div>

        {/* Complemento */}
        <div className="sm:col-span-4">
          <label
            htmlFor="complement"
            className="block text-sm font-bold text-gray-800 mb-2"
          >
            Complemento <span className="text-xs font-normal text-gray-400">(opcional)</span>
          </label>
          <input
            id="complement"
            type="text"
            placeholder="Apto, bloco, condomínio, ponto de referência..."
            {...register("complement")}
            className={`${baseInputPlainClasses} border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15`}
          />
        </div>

        {/* Cidade */}
        <div className="sm:col-span-4">
          <label
            htmlFor="city"
            className="block text-sm font-bold text-gray-800 mb-2"
          >
            Cidade <span className="text-pink-600">*</span>
          </label>
          {isLoadingCep ? (
            <div className="h-14 w-full rounded-2xl bg-pink-100/70 animate-pulse border-2 border-pink-200" />
          ) : (
            <input
              id="city"
              type="text"
              autoComplete="address-level2"
              placeholder="Ex.: São Paulo"
              aria-invalid={Boolean(errors.city)}
              aria-describedby={errors.city ? "city-error" : undefined}
              {...register("city")}
              className={`${baseInputPlainClasses} ${
                errors.city
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : "border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15"
              }`}
            />
          )}
          {errors.city && (
            <div
              id="city-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.city.message}</span>
            </div>
          )}
        </div>

        {/* Estado (UF) */}
        <div className="sm:col-span-2">
          <label
            htmlFor="state"
            className="block text-sm font-bold text-gray-800 mb-2"
          >
            Estado (UF) <span className="text-pink-600">*</span>
          </label>
          {isLoadingCep ? (
            <div className="h-14 w-full rounded-2xl bg-pink-100/70 animate-pulse border-2 border-pink-200" />
          ) : (
            <select
              id="state"
              autoComplete="address-level1"
              aria-invalid={Boolean(errors.state)}
              aria-describedby={errors.state ? "state-error" : undefined}
              {...register("state")}
              className={`${baseInputPlainClasses} ${
                errors.state
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : "border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15"
              }`}
            >
              <option value="">Selecione</option>
              {BRAZILIAN_STATES.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          )}
          {errors.state && (
            <div
              id="state-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.state.message}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
