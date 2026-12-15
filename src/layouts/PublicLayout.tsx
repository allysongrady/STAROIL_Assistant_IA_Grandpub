// Public layout: shared shell for all public pages.
import { Outlet } from 'react-router-dom'
import { Footer, Header, RegistrationPendingNotice } from '@/components/layout'

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <RegistrationPendingNotice />
    </div>
  )
}
