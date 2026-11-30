import * as z from "zod"
import { isValidBrazilianCpf } from "./validacpf"

export const formSchema = z
  .object({
    fullName: z
      .string()
      .min(3, { message: "Informe seu nome e sobrenome (mínimo 3 caracteres)" }),
    email: z.string().email({ message: "Informe um endereço de e-mail válido" }),
    password: z
      .string()
      .min(6, { message: "A senha deve ter no mínimo 6 caracteres" }),
    confirmPassword: z
      .string()
      .min(6, { message: "Confirme sua senha com no mínimo 6 caracteres" }),
    phoneNumber: z
      .string()
      .min(14, { message: "Informe o DDD + número de telefone completo" }),
    zipCode: z
      .string()
      .length(9, { message: "Informe um CEP válido no formato 00000-000" }),
    address: z.string().min(2, { message: "O endereço é obrigatório" }),
    city: z.string().min(2, { message: "A cidade é obrigatória" }),
    state: z
      .string()
      .min(2, { message: "Informe a UF do estado (ex: SP)" })
      .max(2, { message: "Use apenas a sigla de 2 letras do estado (ex: SP)" }),
    number: z.string().min(1, { message: "Informe o número do endereço (ou S/N)" }),
    complement: z.string().optional(),
    cpf: z
      .string()
      .length(14, { message: "Informe o CPF completo no formato 000.000.000-00" })
      .refine((val) => isValidBrazilianCpf(val), {
        message: "CPF inválido. Verifique os dígitos informados",
      }),
    termsAccepted: z
      .boolean()
      .refine((val) => val === true, {
        message: "Você precisa aceitar os termos e condições para criar sua conta",
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "A confirmação de senha não coincide com a senha digitada",
    path: ["confirmPassword"],
  })

export type FormSchema = z.infer<typeof formSchema>
