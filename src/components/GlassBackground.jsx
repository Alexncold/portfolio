import { motion } from 'framer-motion'
import './GlassBackground.css'

const floatingSpheres = [
  {
    id: 1,
    size: 400,
    color: 'rgba(165, 180, 252, 0.3)',
    initialX: '10%',
    initialY: '20%',
    animation: { x: [0, 100, -50, 0], y: [0, -80, 50, 0] },
    duration: 25
  },
  {
    id: 2,
    size: 350,
    color: 'rgba(196, 181, 253, 0.3)',
    initialX: '70%',
    initialY: '60%',
    animation: { x: [0, -120, 80, 0], y: [0, 60, -40, 0] },
    duration: 28
  },
  {
    id: 3,
    size: 450,
    color: 'rgba(253, 186, 116, 0.3)',
    initialX: '50%',
    initialY: '80%',
    animation: { x: [0, 90, -70, 0], y: [0, -100, 30, 0] },
    duration: 22
  }
]

export default function GlassBackground() {
  return (
    <div className="glass-background">
      {/* Retícula se aplica con CSS */}
      
      {/* Esferas flotantes */}
      {floatingSpheres.map(sphere => (
        <motion.div
          key={sphere.id}
          className="floating-sphere"
          style={{
            width: sphere.size,
            height: sphere.size,
            backgroundColor: sphere.color,
            left: sphere.initialX,
            top: sphere.initialY,
          }}
          animate={sphere.animation}
          transition={{
            duration: sphere.duration,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
        />
      ))}
    </div>
  )
}
