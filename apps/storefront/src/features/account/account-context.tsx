"use client"

import { createContext, useContext } from "react"

import type { Customer } from "@/lib/medusa/customer"

export type AccountContextValue = {
  customer: Customer
  busy: boolean
  refreshCustomer: () => Promise<Customer | null>
  logout: () => Promise<void>
}

export const AccountContext = createContext<AccountContextValue | null>(null)

export function useAccount() {
  const value = useContext(AccountContext)
  if (!value) throw new Error("useAccount debe usarse dentro de AccountShell")
  return value
}
