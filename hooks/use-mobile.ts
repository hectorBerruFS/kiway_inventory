import * as React from 'react'

/** Ancho a partir del cual la interfaz deja de considerarse móvil (en píxeles). */
const MOBILE_BREAKPOINT = 768

/**
 * Indica si el ancho actual de la ventana es inferior al punto de corte móvil.
 *
 * Escucha cambios en la media query y elimina el listener al desmontarse.
 * Durante el primer renderizado devuelve `false`, hasta que el efecto evalúa la ventana.
 *
 * @returns `true` si el ancho de la ventana es menor que 768 píxeles.
 */


export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener('change', onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return !!isMobile
}
