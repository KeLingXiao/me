<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { data } from '../graph.data.mts'
import { createHeroGraph } from '../hero-graph'

const canvas = ref<HTMLCanvasElement>()
const paused = ref(false), sensor = ref(false), reduced = ref(false)
const sensorMessage = ref('')
const graph = createHeroGraph(data.nodes, data.edges)
const hub = graph.nodes.find(node => node.active)
// Recorded relationship strength controls orbital distance and speed.
const points = graph.nodes.map(node => {
  const direct = graph.edges.find(edge =>
    (edge.from === hub?.id && edge.to === node.id) || (edge.to === hub?.id && edge.from === node.id))
  const ring = direct ? 0 : node.importance > .3 ? 1 : 2
  return { ...node, ring, radius: node.active ? 0 : [132, 214, 296][ring],
    speed: node.active ? 0 : .055 + (direct?.strength ?? node.importance) * .035 }
})
for (const ring of [0, 1, 2]) {
  const members = points.filter(node => !node.active && node.ring === ring).sort((a,b) => a.id.localeCompare(b.id))
  members.forEach((node,index) => Object.assign(node, { phase: index / members.length * Math.PI * 2 + ring * 1.15 }))
}
const lookup = new Map(points.map((node,index) => [node.id,index]))
const dust = Array.from({ length: 150 }, (_,i) => ({ phase: i * 2.399963,
  radius: 90 + Math.sqrt(((i * 73) % 151) / 151) * 238, size: i % 9 === 0 ? 1.1 : .55,
  elevation: Math.sin(i * 13.37) * 10 }))

let frame = 0, last = 0, time = 0, width = 0, height = 0, visible = true
let yaw = -.2, pitch = .7, targetYaw = -.2, targetPitch = .7
let dragging = false, px = 0, py = 0, baseBeta: number | null = null, baseGamma = 0
let observer: IntersectionObserver, resize: ResizeObserver, themeObserver: MutationObserver, media: MediaQueryList
let sensorTimeout: ReturnType<typeof setTimeout> | undefined
let dark = false, brand = '#365f99', foreground = '#555f6e', background = '#ffffff'
let fontFamily = 'sans-serif'

function requestDraw() { if (!frame) frame = requestAnimationFrame(draw) }
function themeChanged() {
  if (!canvas.value) return
  const style = getComputedStyle(canvas.value)
  dark = document.documentElement.classList.contains('dark')
  brand = style.getPropertyValue('--vp-c-brand-1').trim()
  foreground = style.getPropertyValue('--vp-c-text-2').trim()
  background = style.getPropertyValue('--vp-c-bg').trim()
  fontFamily = style.getPropertyValue('--vp-font-family-base').trim()
  requestDraw()
}
function orientation(event: DeviceOrientationEvent) {
  if (!sensor.value || event.beta === null || event.gamma === null) return
  clearTimeout(sensorTimeout)
  sensorMessage.value = '倾斜手机查看'
  if (baseBeta === null) { baseBeta = event.beta; baseGamma = event.gamma }
  const a = (screen.orientation?.angle || 0) * Math.PI / 180
  const x = (event.gamma - baseGamma) * Math.PI / 180, y = (event.beta - baseBeta) * Math.PI / 180
  targetYaw = -.2 + Math.max(-.7, Math.min(.7, x * Math.cos(a) + y * Math.sin(a)))
  targetPitch = .7 + Math.max(-.3, Math.min(.3, y * Math.cos(a) - x * Math.sin(a)))
  requestDraw()
}
async function enableSensor() {
  if (sensor.value) { sensor.value = false; clearTimeout(sensorTimeout); sensorMessage.value = ''; return }
  try {
    if (!window.isSecureContext) { sensorMessage.value = '体感需要 HTTPS，可拖动查看'; return }
    if (!window.DeviceOrientationEvent) { sensorMessage.value = '设备不支持体感，可拖动查看'; return }
    const ctor = DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }
    if (ctor.requestPermission && await ctor.requestPermission() !== 'granted') {
      sensorMessage.value = '未开启体感，可拖动查看'; return
    }
    sensor.value = true; baseBeta = null; sensorMessage.value = '等待方向传感器'
    sensorTimeout = setTimeout(() => { sensor.value = false; sensorMessage.value = '未收到方向数据，可拖动查看' }, 5000)
  } catch { sensorMessage.value = '无法开启体感，可拖动查看' }
}
function down(event: PointerEvent) {
  if (event.button !== 0) return
  dragging = true; px = event.clientX; py = event.clientY
  canvas.value?.setPointerCapture(event.pointerId)
}
function move(event: PointerEvent) {
  if (!dragging) return
  targetYaw += (event.clientX - px) * .005
  targetPitch = Math.max(.4, Math.min(1.05, targetPitch + (event.clientY - py) * .004))
  px = event.clientX; py = event.clientY; requestDraw()
}
function up() { dragging = false }
function keydown(event: KeyboardEvent) {
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key)) return
  event.preventDefault()
  if (event.key === 'Home') { targetYaw = -.2; targetPitch = .7 }
  else if (event.key === 'ArrowLeft') targetYaw -= .12
  else if (event.key === 'ArrowRight') targetYaw += .12
  else targetPitch = Math.max(.4, Math.min(1.05, targetPitch + (event.key === 'ArrowUp' ? -.08 : .08)))
  requestDraw()
}
function draw(now: number) {
  frame = 0
  const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now
  if (!visible || document.hidden || !width) return
  const moving = !paused.value && !reduced.value
  if (moving) time += dt
  const easing = reduced.value ? 1 : 1 - Math.exp(-dt * 6)
  yaw += (targetYaw - yaw) * easing; pitch += (targetPitch - pitch) * easing
  const ctx = canvas.value?.getContext('2d'); if (!ctx) return
  ctx.clearRect(0,0,width,height)
  const scale = Math.min(width / (width < 500 ? 570 : 780), height / 370), cx = width / 2, cy = height * .52
  function project(x: number,y: number,z: number) {
    const xx = x * Math.cos(yaw) + z * Math.sin(yaw), zz = -x * Math.sin(yaw) + z * Math.cos(yaw)
    const yy = y * Math.cos(pitch) - zz * Math.sin(pitch), depth = y * Math.sin(pitch) + zz * Math.cos(pitch)
    const k = 1000 / (1000 + depth)
    return { x: cx + xx * scale * k, y: cy + yy * scale * k, depth, k }
  }
  // Quiet dust gives the disk volume without adding graph relationships.
  for (const star of dust) {
    const a = star.phase + time * .012
    const p = project(Math.cos(a) * star.radius, star.elevation, Math.sin(a) * star.radius)
    ctx.globalAlpha = p.depth > 0 ? .09 : .24; ctx.fillStyle = brand
    ctx.beginPath(); ctx.arc(p.x,p.y,star.size * scale,0,Math.PI * 2); ctx.fill()
  }
  for (const radius of [132,214,296]) {
    for (let i = 0; i < 100; i++) {
      const a = i / 100 * Math.PI * 2, b = (i + 1) / 100 * Math.PI * 2
      const p = project(Math.cos(a) * radius,0,Math.sin(a) * radius)
      const q = project(Math.cos(b) * radius,0,Math.sin(b) * radius)
      ctx.globalAlpha = p.depth > 0 ? .07 : .2; ctx.strokeStyle = brand; ctx.lineWidth = .65
      ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke()
    }
  }
  const projected = points.map(node => {
    const a = ((node as typeof node & { phase?: number }).phase || 0) + time * node.speed
    return project(Math.cos(a) * node.radius, Math.sin(a * 2) * (node.active ? 0 : 7), Math.sin(a) * node.radius)
  })
  // Highlight only a few real connections; orbital rings are navigation geometry.
  const selectedEdges = graph.edges.filter(edge => edge.from === hub?.id || edge.to === hub?.id).slice(0,3)
  for (const edge of selectedEdges) {
    const a = projected[lookup.get(edge.from)!], b = projected[lookup.get(edge.to)!]
    const qx = (a.x + b.x) / 2, qy = (a.y + b.y) / 2 - 14 * scale
    ctx.globalAlpha = .08 + edge.strength * .09; ctx.strokeStyle = brand; ctx.lineWidth = .8
    ctx.setLineDash([2,5]); ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.quadraticCurveTo(qx,qy,b.x,b.y); ctx.stroke(); ctx.setLineDash([])
    const t = ((time / edge.duration - edge.delay / 15) % 1 + 1) % 1
    const x = (1-t)**2*a.x+2*(1-t)*t*qx+t*t*b.x, y = (1-t)**2*a.y+2*(1-t)*t*qy+t*t*b.y
    ctx.globalAlpha = .6 * Math.sin(t * Math.PI); ctx.fillStyle = brand
    ctx.beginPath(); ctx.arc(x,y,1.5*scale,0,Math.PI*2); ctx.fill()
  }
  const ordered = projected.map((p,index) => ({p,n:points[index]})).sort((a,b)=>b.p.depth-a.p.depth)
  for (const {p,n} of ordered) {
    const r = Math.max(1.5, (n.active ? 4.5 : 1.8 + n.importance * 1.7) * scale * p.k)
    ctx.globalAlpha = p.depth > 0 ? .38 : .9
    ctx.fillStyle = n.active ? brand : foreground
    ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.fill()
    if (n.active) {
      ctx.globalAlpha = .24; ctx.strokeStyle = brand; ctx.lineWidth = .8
      ctx.beginPath(); ctx.arc(p.x,p.y,r+5,0,Math.PI*2); ctx.stroke()
    }
  }
  // Show no more than four labels; reserve label rectangles to avoid collisions.
  const occupied: {x:number;y:number;w:number;h:number}[] = []
  const candidates = projected.map((p,index)=>({p,n:points[index]}))
    .filter(({p,n})=>n.active || p.depth < 40)
    .sort((a,b)=>Number(b.n.active)-Number(a.n.active) || b.n.importance-a.n.importance)
  for (const {p,n} of candidates) {
    if (occupied.length >= (width < 500 ? 3 : 4)) break
    const fontSize = width < 500 ? 11 : 12
    ctx.font = `${n.active ? 600 : 400} ${fontSize}px ${fontFamily}`
    const label = n.label.length > 19 ? n.label.slice(0,18)+'…' : n.label
    const w = ctx.measureText(label).width, x = p.x-w/2, y = p.y + (n.active ? 28 : 18)*scale
    const box = {x:x-8,y:y-12,w:w+16,h:25}
    if (x < 8 || x+w > width-8 || y > height-42 || occupied.some(b=>box.x<b.x+b.w && box.x+box.w>b.x && box.y<b.y+b.h && box.y+box.h>b.y)) continue
    occupied.push(box);ctx.globalAlpha = n.active ? 1 : .75
    ctx.fillStyle=background;ctx.fillRect(x-4,y-12,w+8,18)
    ctx.fillStyle=foreground;ctx.fillText(label,x,y)
  }
  ctx.globalAlpha=1
  if (moving || Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)>.001) requestDraw()
}
function syncReduced(){reduced.value=media.matches;requestDraw()}
function visibilityChanged(){last=0;requestDraw()}
watch(paused,requestDraw)
onMounted(()=>{
  media=matchMedia('(prefers-reduced-motion: reduce)');syncReduced();media.addEventListener('change',syncReduced)
  themeChanged();themeObserver=new MutationObserver(themeChanged);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
  resize=new ResizeObserver(()=>{
    const el=canvas.value!;width=el.clientWidth;height=el.clientHeight
    const ratio=Math.min(devicePixelRatio,2);el.width=width*ratio;el.height=height*ratio
    el.getContext('2d')?.setTransform(ratio,0,0,ratio,0,0);requestDraw()
  });resize.observe(canvas.value!)
  observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;requestDraw()});observer.observe(canvas.value!)
  window.addEventListener('deviceorientation',orientation);document.addEventListener('visibilitychange',visibilityChanged)
})
onUnmounted(()=>{
  cancelAnimationFrame(frame);clearTimeout(sensorTimeout);observer?.disconnect();resize?.disconnect();themeObserver?.disconnect()
  media?.removeEventListener('change',syncReduced);window.removeEventListener('deviceorientation',orientation)
  document.removeEventListener('visibilitychange',visibilityChanged)
})
</script>
<template>
  <div class="home-network">
    <canvas ref="canvas" tabindex="0" role="img" aria-label="三维知识星系。拖动或使用方向键调整视角，Home 键复位。" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up" @keydown="keydown" />
    <div class="galaxy-controls"><span role="status">{{ sensorMessage }}</span>
      <button class="sensor-button" :aria-pressed="sensor" :disabled="reduced" @click="enableSensor">{{ sensor ? '关闭体感' : '开启体感' }}</button>
      <button :aria-pressed="paused" :disabled="reduced" @click="paused=!paused">{{ reduced ? '静态显示' : paused ? '继续旋转' : '暂停旋转' }}</button>
    </div>
  </div>
</template>
<style scoped>
.home-network { position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden; }
canvas { position:absolute;top:300px;left:0;width:100%;height:calc(100% - 300px);pointer-events:auto;touch-action:pan-y;cursor:grab; }
canvas:active { cursor:grabbing; }
canvas:focus-visible { outline-offset:-4px; }
.galaxy-controls { position:absolute;bottom:0;right:8px;display:flex;align-items:center;gap:12px;pointer-events:auto;color:var(--vp-c-text-3);font-size:12px; }
.galaxy-controls button { min-height:44px;padding:8px; }
.galaxy-controls button:disabled { opacity:.5; }
.galaxy-controls span { max-width:180px; }
@media (hover:hover) and (pointer:fine) { .galaxy-controls button:hover:not(:disabled) { color:var(--vp-c-brand-1); } .sensor-button { display:none; } }
@media(max-width:639px) { canvas { top:290px;height:calc(100% - 290px); } .galaxy-controls { gap:4px;font-size:11px; } .galaxy-controls span { max-width:135px; } }
</style>
