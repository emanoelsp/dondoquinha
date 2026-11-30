import { collection, doc, setDoc } from "firebase/firestore"
import { db, isFirebaseConfigured } from "../firebase/config"

export interface SupportTicketPayload {
  name: string
  email: string
  phone: string
  subject: string
  orderCode?: string
  rating: number
  message: string
}

const CONTACTS_COLLECTION = "contatos_suporte"

/**
 * Salva um chamado / feedback enviado pela cliente na coleção `contatos_suporte` do Firestore.
 */
export async function submitCustomerSupportTicket(
  payload: SupportTicketPayload
): Promise<string> {
  const ticketId = `SAC-${Date.now()}`
  const nowIso = new Date().toISOString()

  if (!isFirebaseConfigured) {
    return ticketId
  }

  try {
    const colRef = collection(db, CONTACTS_COLLECTION)
    await setDoc(doc(colRef, ticketId), {
      id: ticketId,
      ...payload,
      status: "aberto",
      createdAtIso: nowIso,
    })
  } catch {
    // Fallback silencioso caso offline
  }

  return ticketId
}
