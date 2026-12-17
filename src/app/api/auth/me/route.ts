import { userRoute } from '@/server/http/route'

export const GET = userRoute(async ({ user }) => ({ user }))
