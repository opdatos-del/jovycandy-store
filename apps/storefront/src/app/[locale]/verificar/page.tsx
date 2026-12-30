import { renderAccountTokenPage } from "@/features/account/account-token-page"
import { VerificationLink } from "@/features/account/verification-link"

type PageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string | string[] }>
}

export default async function VerifyEmailPage(props: PageProps) {
  return renderAccountTokenPage(props, ({ locale, token, dictionary }) => ({
    title: dictionary.account.confirmTitle,
    lead: dictionary.account.confirmLead,
    content: <VerificationLink token={token} locale={locale} dictionary={dictionary} />,
  }))
}

export const instant = false
