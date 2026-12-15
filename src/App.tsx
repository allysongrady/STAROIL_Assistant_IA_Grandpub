// Root application component.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { AppRouter } from '@/routes'
import { Toaster } from '@/components/ui'
import { GlobalLoadingScreen } from '@/components/common'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30_000, refetchOnWindowFocus: false },
  },
})

// Délais du écran de chargement global (ouverture / actualisation de l'app).
const LOADER_MIN_DISPLAY_MS = 500
const LOADER_APPEAR_DELAY_MS = 200

export function App() {
  // L'application est considérée comme "prête" quand le store auth est
  // réhydraté et que le routeur peut être rendu.
  const [isAppReady, setIsAppReady] = useState(false)
  const startTime = useRef<number>(0)

  useEffect(() => {
    startTime.current = Date.now()

    // Réhydratation du store auth + initialisation React Query : quand c'est
    // terminé, l'app est prête.
    const readyTimer = setTimeout(() => {
      setIsAppReady(true)
    }, 0)

    return () => clearTimeout(readyTimer)
  }, [])

  // Le loader est affiché si :
  //   - on a dépassé le délai d'apparition (200 ms) pour éviter le flash,
  //   - ET (l'app n'est pas encore prête OU le délai minimum (500 ms) n'est pas écoulé).
  const elapsed = Date.now() - startTime.current
  const showLoader =
    elapsed >= LOADER_APPEAR_DELAY_MS &&
    (!isAppReady || elapsed < LOADER_MIN_DISPLAY_MS)

  // Écran de chargement global pendant l'initialisation.
  if (showLoader) {
    return <GlobalLoadingScreen />
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AppRouter />
      <Toaster />
    </QueryClientProvider>
  )
}

export default App
