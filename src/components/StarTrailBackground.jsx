import React, { useState, useEffect, useRef, useCallback } from 'react'

const CONFIG = {
  backgroundColor: '#161616',
  grid: {
    size: 100,
    color: 'rgba(255, 255, 255, 0.03)',
    lineWidth: 0.5
  },
  stars: {
    count: 10,
    minSpeed: 0.5,
    maxSpeed: 1.5,
    minSize: 2,
    maxSize: 3,
    trailLength: 20,
    trailColor: 'rgba(255, 255, 255, 0.6)',
    glowSize: 4
  },
  cursor: {
    influenceRadius: 150,
    accelerationFactor: 1.5
  }
}

export default function StarTrailBackground() {
  const canvasRef = useRef(null)
  const animationFrameRef = useRef()
  const starsRef = useRef([])
  const mouseRef = useRef({ x: -1000, y: -1000 })
  const gridCanvasRef = useRef(null)
  
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  // Inicializar estrellas
  const initializeStars = useCallback((width, height) => {
    const stars = []
    for (let i = 0; i < CONFIG.stars.count; i++) {
      // Elegir si se moverá en horizontal o vertical
      const isHorizontal = Math.random() < 0.5
      const speed = CONFIG.stars.minSpeed + Math.random() * (CONFIG.stars.maxSpeed - CONFIG.stars.minSpeed)
      
      // Posicionar en una intersección del grid
      const gridX = Math.floor(Math.random() * Math.floor(width / CONFIG.grid.size)) * CONFIG.grid.size
      const gridY = Math.floor(Math.random() * Math.floor(height / CONFIG.grid.size)) * CONFIG.grid.size
      
      stars.push({
        x: gridX,
        y: gridY,
        vx: isHorizontal ? speed : 0,
        vy: isHorizontal ? 0 : speed,
        isHorizontal: isHorizontal,
        trail: [],
        size: CONFIG.stars.minSize + Math.random() * (CONFIG.stars.maxSize - CONFIG.stars.minSize),
        brightness: 0.6 + Math.random() * 0.3
      })
    }
    starsRef.current = stars
  }, [])

  // Dibujar retícula (grid)
  const drawGrid = useCallback((ctx, width, height) => {
    ctx.strokeStyle = CONFIG.grid.color
    ctx.lineWidth = CONFIG.grid.lineWidth
    
    // Líneas verticales
    for (let x = 0; x <= width; x += CONFIG.grid.size) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    
    // Líneas horizontales
    for (let y = 0; y <= height; y += CONFIG.grid.size) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }, [])

  // Actualizar posición de estrellas
  const updateStars = useCallback((width, height) => {
    starsRef.current.forEach(star => {
      // Aplicar influencia del cursor
      const distToMouse = Math.sqrt(
        Math.pow(star.x - mouseRef.current.x, 2) + 
        Math.pow(star.y - mouseRef.current.y, 2)
      )
      
      let vx = star.vx
      let vy = star.vy
      
      if (distToMouse < CONFIG.cursor.influenceRadius) {
        const influence = 1 - (distToMouse / CONFIG.cursor.influenceRadius)
        const acceleration = 1 + influence * (CONFIG.cursor.accelerationFactor - 1)
        vx *= acceleration
        vy *= acceleration
      }
      
      // Actualizar posición
      star.x += vx
      star.y += vy
      
      // Wrap around y mantener en las líneas del grid (sin cambios de dirección)
      if (star.isHorizontal) {
        // Movimiento horizontal - siempre se mantiene horizontal
        if (star.x < 0) {
          star.x = width
        } else if (star.x > width) {
          star.x = 0
        }
        
        // Mantener en la línea horizontal del grid
        const gridY = Math.round(star.y / CONFIG.grid.size) * CONFIG.grid.size
        star.y = gridY
      } else {
        // Movimiento vertical - siempre se mantiene vertical
        if (star.y < 0) {
          star.y = height
        } else if (star.y > height) {
          star.y = 0
        }
        
        // Mantener en la línea vertical del grid
        const gridX = Math.round(star.x / CONFIG.grid.size) * CONFIG.grid.size
        star.x = gridX
      }
      
      // Agregar posición actual al trail
      star.trail.push({ x: star.x, y: star.y })
      
      // Mantener solo las últimas posiciones
      if (star.trail.length > CONFIG.stars.trailLength) {
        star.trail.shift()
      }
    })
  }, [])

  // Dibujar estrellas y sus estelas
  const drawStars = useCallback((ctx) => {
    starsRef.current.forEach(star => {
      // Dibujar trail (estela)
      if (star.trail.length > 1) {
        ctx.beginPath()
        ctx.moveTo(star.trail[0].x, star.trail[0].y)
        
        for (let i = 1; i < star.trail.length; i++) {
          ctx.lineTo(star.trail[i].x, star.trail[i].y)
        }
        
        // Gradiente de opacidad para el trail
        const gradient = ctx.createLinearGradient(
          star.trail[0].x, star.trail[0].y,
          star.x, star.y
        )
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)')
        gradient.addColorStop(1, CONFIG.stars.trailColor)
        
        ctx.strokeStyle = gradient
        ctx.lineWidth = star.size * 0.6
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke()
      }
      
      // Dibujar estrella (punto brillante con glow)
      ctx.shadowBlur = CONFIG.stars.glowSize
      ctx.shadowColor = `rgba(255, 255, 255, ${star.brightness})`
      
      ctx.beginPath()
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`
      ctx.fill()
      
      // Reset shadow para no afectar otros elementos
      ctx.shadowBlur = 0
      ctx.shadowColor = 'transparent'
    })
  }, [])

  // Loop de animación
  const animate = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // Limpiar canvas
    ctx.fillStyle = CONFIG.backgroundColor
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    
    // Dibujar grid (estático)
    drawGrid(ctx, canvas.width, canvas.height)
    
    // Actualizar y dibujar estrellas
    updateStars(canvas.width, canvas.height)
    drawStars(ctx)
    
    if (!prefersReducedMotion) {
      animationFrameRef.current = requestAnimationFrame(animate)
    }
  }, [drawGrid, updateStars, drawStars, prefersReducedMotion])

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
    const handleMouseMove = (e) => {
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
    
    const handleChange = (e) => {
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
    
    // Inicializar estrellas
    initializeStars(dimensions.width, dimensions.height)
    
    // Iniciar animación
    if (!prefersReducedMotion) {
      animationFrameRef.current = requestAnimationFrame(animate)
    }
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [dimensions, initializeStars, animate, prefersReducedMotion])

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
