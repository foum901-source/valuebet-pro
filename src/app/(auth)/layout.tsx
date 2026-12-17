import { Providers } from '@/features/shell/Providers'
import { AuthStage } from '@/features/auth/AuthStage'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers user={null}>
      <AuthStage>{children}</AuthStage>
    </Providers>
  )
}
