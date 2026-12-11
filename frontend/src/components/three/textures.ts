import * as THREE from 'three'

const make = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647) })()

/** Warm wooden planks, tiles seamlessly. */
export function woodTexture(light = 0) {
  const t = make(512, 512, (g) => {
    const n = 8, ph = 512 / n
    for (let i = 0; i < n; i++) {
      let x = 0
      while (x < 512) {
        const len = 150 + rnd() * 200
        const l = 28 + rnd() * 9 + light
        g.fillStyle = `hsl(${24 + rnd() * 6},${42 + rnd() * 10}%,${l}%)`
        g.fillRect(x, i * ph, Math.min(len, 512 - x), ph - 2)
        for (let k = 0; k < 14; k++) {
          g.strokeStyle = `rgba(30,16,6,${0.05 + rnd() * 0.08})`
          g.beginPath(); const y = i * ph + rnd() * ph
          g.moveTo(x, y); g.lineTo(x + len, y + (rnd() - 0.5) * 4); g.stroke()
        }
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, i * ph, 2, ph)
        x += len
      }
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, i * ph + ph - 2, 512, 2)
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function gravelTexture() {
  const t = make(256, 256, (g) => {
    g.fillStyle = '#8c7e6b'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      const v = 90 + rnd() * 90
      g.fillStyle = `rgb(${v + 14},${v + 5},${v - 12})`
      g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 2)
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function grassTexture() {
  const t = make(256, 256, (g) => {
    g.fillStyle = '#1c3a1e'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `hsl(${100 + rnd() * 30},${40 + rnd() * 25}%,${14 + rnd() * 14}%)`
      g.fillRect(rnd() * 256, rnd() * 256, 1, 2 + rnd() * 3)
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function skyTexture() {
  return make(16, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512)
    gr.addColorStop(0, '#05060f'); gr.addColorStop(0.55, '#16193a'); gr.addColorStop(0.85, '#5a3a4a'); gr.addColorStop(1, '#c0784a')
    g.fillStyle = gr; g.fillRect(0, 0, 16, 512)
  })
}

export function signTexture(text: string, sub = '') {
  return make(1024, 256, (g) => {
    g.fillStyle = '#14100c'; g.fillRect(0, 0, 1024, 256)
    g.strokeStyle = '#f5b83d'; g.lineWidth = 6; g.strokeRect(14, 14, 996, 228)
    g.fillStyle = '#f5b83d'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '600 120px "Cormorant Garamond", Georgia, serif'
    g.fillText(text, 512, sub ? 100 : 128)
    if (sub) { g.font = '500 38px Georgia, serif'; g.fillStyle = '#e8d6b0'; g.fillText(sub, 512, 196) }
  })
}

/** Little table-number card; gold when open, grey and "Reserved" when not. */
export function cardTexture(id: string, seats: number, open: boolean) {
  return make(256, 160, (g) => {
    g.fillStyle = open ? '#f7efe0' : '#cfc9bd'; g.fillRect(0, 0, 256, 160)
    g.strokeStyle = open ? '#c8902a' : '#8b857a'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 148)
    g.fillStyle = '#1c150d'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '700 70px Georgia, serif'; g.fillText(id, 128, 66)
    g.font = '500 26px Georgia, serif'; g.fillStyle = open ? '#6b5320' : '#7a2f2f'
    g.fillText(open ? `seats ${seats}` : 'RESERVED', 128, 122)
  })
}

export function blobTexture() {
  return make(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62)
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  })
}

export function artTexture(seed: number) {
  return make(256, 192, (g) => {
    g.fillStyle = ['#2b3a4a', '#4a2b2b', '#2b4a3a'][seed % 3]; g.fillRect(0, 0, 256, 192)
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `hsla(${(seed * 70 + i * 28) % 360},55%,${40 + rnd() * 25}%,.8)`
      g.beginPath(); g.arc(rnd() * 256, rnd() * 192, 14 + rnd() * 46, 0, 7); g.fill()
    }
  })
}
