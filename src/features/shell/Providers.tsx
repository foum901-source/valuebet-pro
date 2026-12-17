'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { SessionUser } from '@/lib/domain'
import { ApiError } from '@/lib/api'
import { ToastProvider } from '@/ui/Toast'

const UserContext = createContext<SessionUser | null>(null)

/** Der angemeldete Nutzer (vom Server ins Layout gereicht). */
export function useUser(): SessionUser {
  const user = useContext(UserContext)
  if (!user) throw new Error('useUser außerhalb des angemeldeten Bereichs')
  return user
}

export function Providers({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            gcTime: 30 * 60_000,
            refetchOnWindowFocus: true,
            // Im Hintergrund-Tab nicht weiter abfragen – spart Anfragen und Kontingent.
            refetchIntervalInBackground: false,
            retry: (count, error) => {
              if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
              return count < 2
            },
            retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
          },
        },
      }),
  )
  return (
    <QueryClientProvider client={client}>
      <UserContext.Provider value={user}>
        <ToastProvider>{children}</ToastProvider>
      </UserContext.Provider>
    </QueryClientProvider>
  )
}
