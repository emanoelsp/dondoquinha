import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { storage, isFirebaseConfigured } from "../firebase/config"

/**
 * Redimensiona e comprime uma imagem no cliente (Canvas) para uso como fallback
 * ou otimização antes do upload para o Firebase Storage.
 */
async function compressImageToDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.84
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : ""
      if (!result) {
        reject(new Error("Não foi possível ler o arquivo de imagem."))
        return
      }
      const img = new window.Image()
      img.onload = () => {
        const canvas = document.createElement("canvas")
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          resolve(result)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL("image/webp", quality))
      }
      img.onerror = () => resolve(result)
      img.src = result
    }
    reader.onerror = () =>
      reject(new Error("Erro ao processar o arquivo selecionado."))
    reader.readAsDataURL(file)
  })
}

function sanitizeFileName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .toLowerCase()
}

/**
 * Faz o upload de uma foto de produto para o Firebase Storage (`produtos/{sku}-{timestamp}-{nome}`)
 * e retorna a URL pública de download. Caso o bucket/regras do Storage restrinjam o upload direto,
 * converte automaticamente para WebP otimizado para nunca travar o cadastro do produto.
 */
export async function uploadProductImageToStorage(
  file: File,
  skuOrPrefix = "prod"
): Promise<{ url: string; source: "firebase-storage" | "compressed-inline" }> {
  const safePrefix = sanitizeFileName(skuOrPrefix || "prod")
  const safeName = sanitizeFileName(file.name || "imagem.webp")
  const storagePath = `produtos/${safePrefix}-${Date.now()}-${safeName}`

  if (!isFirebaseConfigured) {
    const compressedDataUrl = await compressImageToDataUrl(file, 900, 0.84)
    return { url: compressedDataUrl, source: "compressed-inline" }
  }

  try {
    const storageRef = ref(storage, storagePath)
    // Timeout curto de segurança para não prender a UI se o bucket não estiver ativo
    const uploadPromise = (async () => {
      const snapshot = await uploadBytes(storageRef, file, {
        contentType: file.type || "image/jpeg",
      })
      const downloadUrl = await getDownloadURL(snapshot.ref)
      return downloadUrl
    })()

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Storage upload timeout")), 6000)
    )

    const url = await Promise.race([uploadPromise, timeoutPromise])
    return { url, source: "firebase-storage" }
  } catch {
    const compressedDataUrl = await compressImageToDataUrl(file, 900, 0.84)
    return { url: compressedDataUrl, source: "compressed-inline" }
  }
}

/**
 * Faz o upload de foto de perfil de cliente para o Firebase Storage (`clientes/{uid}/avatar-{timestamp}`).
 */
export async function uploadCustomerAvatarToStorage(
  file: File,
  uid: string
): Promise<string> {
  const safeName = sanitizeFileName(file.name || "avatar.webp")
  const storagePath = `clientes/${uid}/avatar-${Date.now()}-${safeName}`

  if (!isFirebaseConfigured) {
    return compressImageToDataUrl(file, 500, 0.84)
  }

  try {
    const storageRef = ref(storage, storagePath)
    const uploadPromise = (async () => {
      const snapshot = await uploadBytes(storageRef, file, {
        contentType: file.type || "image/jpeg",
      })
      return getDownloadURL(snapshot.ref)
    })()

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Storage upload timeout")), 6000)
    )

    return await Promise.race([uploadPromise, timeoutPromise])
  } catch {
    return compressImageToDataUrl(file, 500, 0.84)
  }
}
