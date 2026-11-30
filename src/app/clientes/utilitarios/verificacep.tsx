export async function handleCepVerify(cep: string): Promise<unknown> {
  const cleanCep = cep.replace(/\D/g, "")
  if (cleanCep.length !== 8) {
    throw new Error("CEP deve conter 8 dígitos numéricos.")
  }

  const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`)
  if (!response.ok) {
    throw new Error(`Erro ao buscar CEP: ${response.statusText}`)
  }

  const data: unknown = await response.json()
  if (typeof data === "object" && data !== null && "erro" in data && (data as { erro?: unknown }).erro) {
    return { erro: true }
  }

  return data
}
