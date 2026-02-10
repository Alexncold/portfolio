import * as React from 'react'
import { useState, useEffect, useRef, useCallback } from 'react'

interface Particle {
  x: number
  y: number
  radius: number
  opacity: number
  twinklePhase: number
  twinkleSpeed: number
}

interface Trail {
  id: number
  startX: number
  startY: number
  endX: number
  endY: number
  controlX: number
  controlY: number
  progress: number
  duration: number
  startTime: number
  color: string
  width: number
  length: number
}

interface MousePosition {
  x: number
  y: number
}

const CONFIG = {
  backgroundColor: '#161616',
  staticParticles: {
    count: 60,
    minRadius: 1,
    maxRadius: 2,
    minOpacity: 0.2,
    maxOpacity: 0.5,
    twinkleSpeed: 0.001
  },
  trails: {
    count: 6,
    minDuration: 4000,
    maxDuration: 6000,
    spawnInterval: { min: 2000, max: 4000 },
    color: 'rgba(255, 255, 255, 0.15)',
    width: 1.5,
    length: 150,
    curveIntensity: 0.3
  },
  connections: {
    maxDistance: 120,
    color: 'rgba(255, 255, 255, 0.03)',
    width: 0.5
  },
  cursor: {
    influenceRadius: 200,
    magnetStrength: 0.1
  }
}

export default function StarTrailBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationFrameRef = useRef<number | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const trailsRef = useRef<Trail[]>([])
  const mouseRef = useRef<MousePosition>({ x: -1000, y: -1000 })
  const lastTrailSpawnRef = useRef<number>(0)
  const trailIdCounter = useRef<number>(0)
  
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  // Inicializar partículas estáticas
  const initializeParticles = useCallback((width: number, height: number) => {
    const particles: Particle[] = []
    for (let i = 0; i < CONFIG.staticParticles.count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: CONFIG.staticParticles.minRadius + 
                 Math.random() * (CONFIG.staticParticles.maxRadius - CONFIG.staticParticles.minRadius),
        opacity: CONFIG.staticParticles.minOpacity + 
                 Math.random() * (CONFIG.staticParticles.maxOpacity - CONFIG.staticParticles.minOpacity),
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: CONFIG.staticParticles.twinkleSpeed * (0.5 + Math.random())
      })
    }
    particlesRef.current = particles
  }, [])

  // Crear nueva estela
  const createTrail = useCallback((width: number, height: number) => {
    const startX = Math.random() * width
    const startY = Math.random() * height
    const endX = Math.random() * width
    const endY = Math.random() * height
    
    // Punto de control para curva Bézier
    const midX = (startX + endX) / 2
    const midY = (startY + endY) / 2
    const offsetX = (Math.random() - 0.5) * width * CONFIG.trails.curveIntensity
    const offsetY = (Math.random() - 0.5) * height * CONFIG.trails.curveIntensity
    
    const trail: Trail = {
      id: trailIdCounter.current++,
      startX,
      startY,
      endX,
      endY,
      controlX: midX + offsetX,
      controlY: midY + offsetY,
      progress: 0,
      duration: CONFIG.trails.minDuration + 
                Math.random() * (CONFIG.trails.maxDuration - CONFIG.trails.minDuration),
      startTime: Date.now(),
      color: CONFIG.trails.color,
      width: CONFIG.trails.width,
      length: CONFIG.trails.length
    }
    
    return trail
  }, [])

  // Obtener posición en curva Bézier
  const getBezierPoint = (t: number, startX: number, startY: number, 
                          controlX: number, controlY: number, 
                          endX: number, endY: number) => {
    const x = Math.pow(1 - t, 2) * startX + 
              2 * (1 - t) * t * controlX + 
              Math.pow(t, 2) * endX
    const y = Math.pow(1 - t, 2) * startY + 
              2 * (1 - t) * t * controlY + 
              Math.pow(t, 2) * endY
    return { x, y }
  }

  // Dibujar partículas estáticas
  const drawParticles = useCallback((ctx: CanvasRenderingContext2D, timestamp: number) => {
    particlesRef.current.forEach(particle => {
      // Efecto twinkle
      const twinkle = Math.sin(timestamp * particle.twinkleSpeed + particle.twinklePhase) * 0.2 + 0.8
      const currentOpacity = particle.opacity * twinkle
      
      // Aumentar brillo cerca del cursor
      const distToMouse = Math.sqrt(
        Math.pow(particle.x - mouseRef.current.x, 2) + 
        Math.pow(particle.y - mouseRef.current.y, 2)
      )
      const mouseBoost = distToMouse < CONFIG.cursor.influenceRadius ? 
                         1 + (1 - distToMouse / CONFIG.cursor.influenceRadius) * 0.3 : 1
      
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 255, 255, ${currentOpacity * mouseBoost})`
      ctx.fill()
    })
  }, [])

  // Dibujar estelas
  const drawTrails = useCallback((ctx: CanvasRenderingContext2D, timestamp: number) => {
    trailsRef.current = trailsRef.current.filter(trail => {
      const elapsed = timestamp - trail.startTime
      trail.progress = Math.min(elapsed / trail.duration, 1)
      
      if (trail.progress >= 1) {
        return false // Eliminar estela completada
      }
      
      // Calcular puntos de la estela
      const trailPoints: { x: number; y: number }[] = []
      const trailLength = trail.length
      const segments = 20
      
      for (let i = 0; i <= segments; i++) {
        const segmentProgress = Math.max(0, trail.progress - (i / segments) * 0.3)
        if (segmentProgress > 0) {
          let point = getBezierPoint(
            segmentProgress,
            trail.startX,
            trail.startY,
            trail.controlX,
            trail.controlY,
            trail.endX,
            trail.endY
          )
          
          // Efecto magnético del cursor
          const distToMouse = Math.sqrt(
            Math.pow(point.x - mouseRef.current.x, 2) + 
            Math.pow(point.y - mouseRef.current.y, 2)
          )
          
          if (distToMouse < CONFIG.cursor.influenceRadius) {
            const influence = (1 - distToMouse / CONFIG.cursor.influenceRadius) * CONFIG.cursor.magnetStrength
            const angle = Math.atan2(mouseRef.current.y - point.y, mouseRef.current.x - point.x)
            point.x += Math.cos(angle) * influence * 50
            point.y += Math.sin(angle) * influence * 50
          }
          
          trailPoints.push(point)
        }
      }
      
      // Dibujar la estela con gradiente
      if (trailPoints.length > 1) {
        ctx.beginPath()
        ctx.moveTo(trailPoints[0].x, trailPoints[0].y)
        
        for (let i = 1; i < trailPoints.length; i++) {
          ctx.lineTo(trailPoints[i].x, trailPoints[i].y)
        }
        
        // Gradiente de opacidad
        const gradient = ctx.createLinearGradient(
          trailPoints[0].x, trailPoints[0].y,
          trailPoints[trailPoints.length - 1].x, trailPoints[trailPoints.length - 1].y
        )
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)')
        gradient.addColorStop(1, trail.color)
        
        ctx.strokeStyle = gradient
        ctx.lineWidth = trail.width
        ctx.stroke()
      }
      
      return true
    })
  }, [])

  // Dibujar conexiones
  const drawConnections = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = CONFIG.connections.color
    ctx.lineWidth = CONFIG.connections.width
    
    for (let i = 0; i < particlesRef.current.length; i++) {
      for (let j = i + 1; j < particlesRef.current.length; j++) {
        const p1 = particlesRef.current[i]
        const p2 = particlesRef.current[j]
        const distance = Math.sqrt(
          Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2)
        )
        
        if (distance < CONFIG.connections.maxDistance) {
          const opacity = 1 - (distance / CONFIG.connections.maxDistance)
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.03})`
          ctx.stroke()
        }
      }
    }
  }, [])

  // Loop de animación
  const animate = useCallback((timestamp: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // Limpiar canvas
    ctx.fillStyle = CONFIG.backgroundColor
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    
    // Dibujar elementos
    drawConnections(ctx)
    drawParticles(ctx, timestamp)
    drawTrails(ctx, timestamp)
    
    // Generar nuevas estelas
    const now = Date.now()
    const spawnInterval = CONFIG.trails.spawnInterval.min + 
                         Math.random() * (CONFIG.trails.spawnInterval.max - CONFIG.trails.spawnInterval.min)
    
    if (now - lastTrailSpawnRef.current > spawnInterval && 
        trailsRef.current.length < CONFIG.trails.count) {
      trailsRef.current.push(createTrail(canvas.width, canvas.height))
      lastTrailSpawnRef.current = now
    }
    
    if (!prefersReducedMotion) {
      animationFrameRef.current = requestAnimationFrame(animate)
    }
  }, [drawConnections, drawParticles, drawTrails, createTrail, prefersReducedMotion])

  // Manejar resize
  useEffect(() => {
    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight
      })
    }
    
    handleResize()
    window.addEventListener('resize', handleResize)
    
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Manejar movimiento del mouse
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY }
    }
    
    const handleMouseLeave = () => {
      mouseRef.current = { x: -1000, y: -1000 }
    }
    
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseleave', handleMouseLeave)
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [])

  // Detectar preferencia de movimiento reducido
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)
    
    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches)
    }
    
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Inicializar canvas y animación
  useEffect(() => {
    if (dimensions.width === 0 || dimensions.height === 0) return
    
    const canvas = canvasRef.current
    if (!canvas) return
    
    // Actualizar dimensiones del canvas
    canvas.width = dimensions.width
    canvas.height = dimensions.height
    
    // Inicializar partículas
    initializeParticles(dimensions.width, dimensions.height)
    
    // Iniciar animación
    if (!prefersReducedMotion) {
      animationFrameRef.current = requestAnimationFrame(animate)
    }
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [dimensions, initializeParticles, animate, prefersReducedMotion])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: -1,
        backgroundColor: CONFIG.backgroundColor
      }}
    />
  )
}
