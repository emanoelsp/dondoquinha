import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  deleteUser,
  type User as FirebaseUser,
} from "firebase/auth"
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
} from "firebase/firestore"
import { auth, db, isFirebaseConfigured } from "../firebase/config"
import type { FormSchema } from "../app/clientes/utilitarios/validacampos"

export interface RegisterCustomerResult {
  uid: string
  email: string
}

export type CustomerStatus = "ativo" | "inativo"

export interface CustomerProfileData {
  uid: string
  fullName: string
  email: string
  cpf: string
  phoneNumber: string
  birthDate: string
  zipCode: string
  address: string
  number: string
  complement: string
  city: string
  state: string
  status?: CustomerStatus
  active?: boolean
  createdAt?: string
  updatedAt?: string
  deactivatedAt?: string
}

export const DEFAULT_CUSTOMER_PROFILE: CustomerProfileData = {
  uid: "demo-uid",
  fullName: "Mariana Oliveira",
  email: "mariana.oliveira@email.com",
  cpf: "123.456.789-09",
  phoneNumber: "(11) 98765-4321",
  birthDate: "1992-05-14",
  zipCode: "01310-100",
  address: "Avenida Paulista",
  number: "1578",
  complement: "Apto 42 - Bloco B",
  city: "São Paulo",
  state: "SP",
  status: "ativo",
  active: true,
}

const REGISTERED_EMAILS_KEY = "dondoquinha:registered_emails"
const INITIAL_KNOWN_EMAILS = [
  "mariana.oliveira@email.com",
  "joao.silva@example.com",
]

function getKnownRegisteredEmails(): string[] {
  if (typeof window === "undefined") return INITIAL_KNOWN_EMAILS
  try {
    const raw = localStorage.getItem(REGISTERED_EMAILS_KEY)
    if (!raw) {
      localStorage.setItem(REGISTERED_EMAILS_KEY, JSON.stringify(INITIAL_KNOWN_EMAILS))
      return INITIAL_KNOWN_EMAILS
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return INITIAL_KNOWN_EMAILS
    return Array.from(new Set([...INITIAL_KNOWN_EMAILS, ...parsed]))
  } catch {
    return INITIAL_KNOWN_EMAILS
  }
}

function recordRegisteredEmail(email: string): void {
  if (typeof window === "undefined") return
  const clean = email.trim().toLowerCase()
  const current = getKnownRegisteredEmails()
  if (!current.includes(clean)) {
    localStorage.setItem(REGISTERED_EMAILS_KEY, JSON.stringify([...current, clean]))
  }
}

function removeRegisteredEmail(email: string): void {
  if (typeof window === "undefined" || !email) return
  const clean = email.trim().toLowerCase()
  try {
    const raw = localStorage.getItem(REGISTERED_EMAILS_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      localStorage.setItem(
        REGISTERED_EMAILS_KEY,
        JSON.stringify(parsed.filter((item) => String(item).toLowerCase() !== clean))
      )
    }
  } catch {
    // Ignora falha de leitura local
  }
}

export function isEmailAlreadyRegisteredLocally(email: string): boolean {
  const clean = email.trim().toLowerCase()
  if (!clean) return false
  return getKnownRegisteredEmails().includes(clean)
}

export function isEmailAlreadyInUseError(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    if ("code" in error && (error as { code?: unknown }).code === "auth/email-already-in-use") {
      return true
    }
    if (
      error instanceof Error &&
      (error.message.toLowerCase().includes("já está cadastrado") ||
        error.message.toLowerCase().includes("já está em uso") ||
        error.message.toLowerCase().includes("email-already-in-use"))
    ) {
      return true
    }
  }
  return false
}

function mapFirebaseErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = String((error as { code: unknown }).code)
    switch (code) {
      case "auth/email-already-in-use":
        return "Este e-mail já está cadastrado. Tente fazer login ou recuperar sua senha."
      case "auth/invalid-email":
        return "O formato do e-mail informado é inválido."
      case "auth/weak-password":
        return "Sua senha precisa ter pelo menos 6 caracteres."
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "E-mail ou senha incorretos. Verifique os dados e tente novamente."
      case "auth/too-many-requests":
        return "Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente."
      case "auth/network-request-failed":
        return "Falha de conexão. Verifique sua internet e tente novamente."
      default:
        break
    }
  }
  return "Não foi possível concluir a operação agora. Verifique seus dados e tente novamente."
}

export async function registerCustomer(values: FormSchema): Promise<RegisterCustomerResult> {
  const cleanEmail = values.email.trim().toLowerCase()

  if (isEmailAlreadyRegisteredLocally(cleanEmail)) {
    const duplicateError = new Error(
      "Este e-mail já está em uso. Escolha outro e-mail ou recupere sua senha."
    ) as Error & { code?: string }
    duplicateError.code = "auth/email-already-in-use"
    throw duplicateError
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      cleanEmail,
      values.password
    )
    const { user } = userCredential

    const profileData: CustomerProfileData = {
      uid: user.uid,
      fullName: values.fullName.trim(),
      email: cleanEmail,
      cpf: values.cpf,
      phoneNumber: values.phoneNumber,
      birthDate: "",
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim().toUpperCase(),
      zipCode: values.zipCode,
      number: values.number.trim(),
      complement: values.complement?.trim() || "",
      status: "ativo",
      active: true,
      createdAt: new Date().toISOString(),
    }

    await setDoc(doc(db, "clientes", user.uid), profileData)

    if (typeof window !== "undefined") {
      localStorage.setItem("dondoquinha:customer_profile", JSON.stringify(profileData))
      recordRegisteredEmail(cleanEmail)
    }

    return { uid: user.uid, email: cleanEmail }
  } catch (error) {
    if (isEmailAlreadyInUseError(error)) {
      recordRegisteredEmail(cleanEmail)
      const duplicateError = new Error(
        "Este e-mail já está em uso. Escolha outro e-mail ou recupere sua senha."
      ) as Error & { code?: string }
      duplicateError.code = "auth/email-already-in-use"
      throw duplicateError
    }
    throw new Error(mapFirebaseErrorMessage(error))
  }
}

export async function sendCustomerPasswordResetEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase()
  if (!cleanEmail) {
    throw new Error("Informe seu endereço de e-mail para recuperar a senha.")
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail)
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error) {
      const code = String((error as { code?: unknown }).code)
      if (code === "auth/invalid-email") {
        throw new Error("O formato do e-mail informado é inválido.")
      }
    }
  }
}

export async function loginCustomer(
  email: string,
  password: string
): Promise<{ uid: string; email: string }> {
  try {
    const cleanEmail = email.trim().toLowerCase()
    const credential = await signInWithEmailAndPassword(auth, cleanEmail, password)
    return {
      uid: credential.user.uid,
      email: credential.user.email || cleanEmail,
    }
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error))
  }
}

export async function logoutCustomer(): Promise<void> {
  await signOut(auth)
  if (typeof window !== "undefined") {
    localStorage.removeItem("dondoquinha:customer_profile")
  }
}

export function subscribeToAuthState(
  callback: (user: FirebaseUser | null) => void
): () => void {
  if (!isFirebaseConfigured) {
    queueMicrotask(() => callback(null))
    return () => {}
  }
  return onAuthStateChanged(auth, callback)
}

function normalizeCustomerDocument(
  uid: string,
  data: Partial<CustomerProfileData>,
  fallbackEmail?: string | null
): CustomerProfileData {
  const resolvedStatus: CustomerStatus =
    data.status === "inativo" || data.active === false ? "inativo" : "ativo"

  return {
    uid: data.uid || uid,
    fullName: (data.fullName || "").trim(),
    email: (data.email || fallbackEmail || "").trim().toLowerCase(),
    cpf: data.cpf || "",
    phoneNumber: data.phoneNumber || "",
    birthDate: data.birthDate || "",
    zipCode: data.zipCode || "",
    address: data.address || "",
    number: data.number || "",
    complement: data.complement ?? "",
    city: data.city || "",
    state: (data.state || "").toUpperCase(),
    status: resolvedStatus,
    active: resolvedStatus === "ativo",
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    deactivatedAt: data.deactivatedAt,
  }
}

export async function getCustomerProfile(
  uid?: string | null,
  fallbackEmail?: string | null
): Promise<CustomerProfileData> {
  if (typeof window !== "undefined") {
    const cached = localStorage.getItem("dondoquinha:customer_profile")
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as CustomerProfileData
        if (!uid || parsed.uid === uid) {
          return parsed
        }
      } catch {
        // Ignora cache inválido
      }
    }
  }

  if (uid && isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(db, "clientes", uid))
      if (snap.exists()) {
        const data = snap.data() as Partial<CustomerProfileData>
        const resolved = normalizeCustomerDocument(uid, data, fallbackEmail)
        if (typeof window !== "undefined") {
          localStorage.setItem("dondoquinha:customer_profile", JSON.stringify(resolved))
        }
        return resolved
      }
    } catch {
      // Fallback para dados locais caso o Firestore esteja indisponível
    }
  }

  return {
    ...DEFAULT_CUSTOMER_PROFILE,
    uid: uid || DEFAULT_CUSTOMER_PROFILE.uid,
    email: fallbackEmail || DEFAULT_CUSTOMER_PROFILE.email,
  }
}

export async function updateCustomerProfile(
  uid: string | null | undefined,
  updates: Partial<CustomerProfileData>
): Promise<CustomerProfileData> {
  const current = await getCustomerProfile(uid, updates.email)
  const updated: CustomerProfileData = {
    ...current,
    ...updates,
    state: (updates.state ?? current.state).toUpperCase(),
    updatedAt: new Date().toISOString(),
  }

  if (typeof window !== "undefined") {
    localStorage.setItem("dondoquinha:customer_profile", JSON.stringify(updated))
  }

  if (uid && uid !== "demo-uid") {
    try {
      await setDoc(doc(db, "clientes", uid), updated, { merge: true })
    } catch {
      // Mantém persistência no localStorage mesmo se as regras do Firestore bloquearem escrita
    }
  }

  return updated
}

export async function deleteCustomerAccount(uid?: string | null): Promise<void> {
  if (typeof window !== "undefined") {
    localStorage.removeItem("dondoquinha:customer_profile")
  }

  if (uid && uid !== "demo-uid") {
    try {
      await deleteDoc(doc(db, "clientes", uid))
    } catch {
      // Ignora erro caso coleção não permita deleção direta
    }
  }

  if (auth.currentUser) {
    try {
      await deleteUser(auth.currentUser)
    } catch {
      await signOut(auth)
    }
  }
}

// ============================================================================
// Operações Administrativas (Back Office / Gestor) — Base de Dados Real Firestore
// ============================================================================

export async function listAllCustomersFromDb(): Promise<CustomerProfileData[]> {
  if (!isFirebaseConfigured) return []
  try {
    const snapshot = await getDocs(collection(db, "clientes"))
    const list: CustomerProfileData[] = []

    snapshot.forEach((docSnap) => {
      const raw = docSnap.data() as Partial<CustomerProfileData>
      list.push(normalizeCustomerDocument(docSnap.id, raw))
    })

    return list.sort((a, b) => {
      const dateA = a.updatedAt || a.createdAt || ""
      const dateB = b.updatedAt || b.createdAt || ""
      if (dateA && dateB) return dateB.localeCompare(dateA)
      return (a.fullName || "").localeCompare(b.fullName || "")
    })
  } catch {
    return []
  }
}

export async function updateCustomerByAdmin(
  uid: string,
  updates: Partial<CustomerProfileData>
): Promise<CustomerProfileData> {
  if (!uid) {
    throw new Error("Identificador (UID) do cliente não informado.")
  }

  const snap = await getDoc(doc(db, "clientes", uid))
  const existing = snap.exists()
    ? normalizeCustomerDocument(uid, snap.data() as Partial<CustomerProfileData>)
    : normalizeCustomerDocument(uid, updates)

  const resolvedStatus: CustomerStatus =
    updates.status ?? existing.status ?? "ativo"

  const payload: CustomerProfileData = {
    ...existing,
    ...updates,
    uid,
    fullName: (updates.fullName ?? existing.fullName).trim(),
    email: (updates.email ?? existing.email).trim().toLowerCase(),
    cpf: (updates.cpf ?? existing.cpf).trim(),
    phoneNumber: (updates.phoneNumber ?? existing.phoneNumber).trim(),
    birthDate: updates.birthDate ?? existing.birthDate ?? "",
    zipCode: (updates.zipCode ?? existing.zipCode).trim(),
    address: (updates.address ?? existing.address).trim(),
    number: (updates.number ?? existing.number).trim(),
    complement: (updates.complement ?? existing.complement ?? "").trim(),
    city: (updates.city ?? existing.city).trim(),
    state: (updates.state ?? existing.state).trim().toUpperCase(),
    status: resolvedStatus,
    active: resolvedStatus === "ativo",
    updatedAt: new Date().toISOString(),
  }

  await setDoc(doc(db, "clientes", uid), payload, { merge: true })

  // Se o cliente atualizado for o mesmo salvo no cache local da sessão atual, sincroniza
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem("dondoquinha:customer_profile")
      if (cached) {
        const parsed = JSON.parse(cached) as CustomerProfileData
        if (parsed.uid === uid) {
          localStorage.setItem("dondoquinha:customer_profile", JSON.stringify(payload))
        }
      }
    } catch {
      // Ignora erro de sincronização local
    }
  }

  return payload
}

export async function toggleCustomerStatusByAdmin(
  uid: string,
  nextStatus: CustomerStatus
): Promise<CustomerProfileData> {
  const now = new Date().toISOString()
  return updateCustomerByAdmin(uid, {
    status: nextStatus,
    active: nextStatus === "ativo",
    deactivatedAt: nextStatus === "inativo" ? now : "",
  })
}

export async function deleteCustomerByAdmin(
  uid: string,
  email?: string
): Promise<void> {
  if (!uid) {
    throw new Error("Identificador (UID) do cliente inválido para exclusão.")
  }

  await deleteDoc(doc(db, "clientes", uid))

  if (email) {
    removeRegisteredEmail(email)
  }

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem("dondoquinha:customer_profile")
      if (cached) {
        const parsed = JSON.parse(cached) as CustomerProfileData
        if (parsed.uid === uid) {
          localStorage.removeItem("dondoquinha:customer_profile")
        }
      }
    } catch {
      // Ignora erro de limpeza local
    }
  }
}
