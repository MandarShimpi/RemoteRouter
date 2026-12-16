import { useEffect, useRef, useState } from 'react'

/** Reveals the observed element AND every [data-rv] descendant when it enters view. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const targets: HTMLElement[] = []
    if (el.hasAttribute('data-rv')) targets.push(el)
    el.querySelectorAll<HTMLElement>('[data-rv]').forEach((n) => targets.push(n))
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -5% 0px', threshold: 0.05 }
    )
    targets.forEach((t) => observer.observe(t))
    return () => observer.disconnect()
  }, [])
  return ref
}

/** Global fallback: reveals every [data-rv] in the document on route change. */
export function useGlobalReveal(pathname: string) {
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-rv]')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -5% 0px', threshold: 0.05 }
    )
    nodes.forEach((n) => observer.observe(n))
    return () => observer.disconnect()
  }, [pathname])
}

/** Count-up number animation triggered when visible. */
export function useCountUp(target: number, duration = 1400) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const [value, setValue] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let started = false
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started) {
            started = true
            const t0 = performance.now()
            const tick = (t: number) => {
              const k = Math.min(1, (t - t0) / duration)
              setValue(Math.round(target * (1 - Math.pow(1 - k, 4))))
              if (k < 1) requestAnimationFrame(tick)
            }
            requestAnimationFrame(tick)
            observer.unobserve(el)
          }
        })
      },
      { threshold: 0.4 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [target, duration])

  return { ref, value: new Intl.NumberFormat('en-IN').format(value) }
}

/** Progress (0..1) of a tall section scrolling past the viewport. */
export function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = Math.max(1, rect.height - window.innerHeight)
      const p = Math.min(1, Math.max(0, -rect.top / total))
      setProgress(p)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return { ref, progress }
}
