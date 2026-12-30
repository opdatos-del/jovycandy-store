import { renderAccountTokenPage } from "@/features/account/account-token-page"
import { PasswordReset } from "@/features/account/password-reset"

type PageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string | string[] }>
}

export default async function PasswordResetPage(props: PageProps) {
  return renderAccountTokenPage(props, ({ locale, token, dictionary }) => ({
    title: token ? dictionary.account.resetTitle : dictionary.account.resetRequestTitle,
    lead: token ? dictionary.account.resetLead : dictionary.account.resetRequestLead,
    content: <PasswordReset token={token} locale={locale} dictionary={dictionary} />,
  }))
}

export const instant = false
