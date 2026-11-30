export function isValidBrazilianCpf(cpf: string): boolean {
  const clean = cpf.replace(/\D/g, "")
  if (clean.length !== 11) return false
  if (/^(\d)\1{10}$/.test(clean)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += Number(clean.charAt(i)) * (10 - i)
  }
  let firstCheck = (sum * 10) % 11
  if (firstCheck === 10 || firstCheck === 11) firstCheck = 0
  if (firstCheck !== Number(clean.charAt(9))) return false

  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += Number(clean.charAt(i)) * (11 - i)
  }
  let secondCheck = (sum * 10) % 11
  if (secondCheck === 10 || secondCheck === 11) secondCheck = 0
  return secondCheck === Number(clean.charAt(10))
}

export async function handleCpfVerify(cpf: string): Promise<string> {
  const cpfClean = cpf.replace(/\D/g, "")

  if (cpfClean.length !== 11) {
    return "CPF inválido."
  }

  if (!isValidBrazilianCpf(cpfClean)) {
    return "CPF inválido."
  }

  return "CPF válido."
}
