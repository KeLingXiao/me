<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const canvas = ref<HTMLCanvasElement>()
const reduced = ref(false)
const viewportWidth = ref('100%')
let frame = 0, last = 0, time = 0, width = 0, height = 0, visible = true
let observer: IntersectionObserver, resize: ResizeObserver, themeObserver: MutationObserver, media: MediaQueryList
let dark = false, brand = '#365f99'

function requestDraw() { if (!frame) frame = requestAnimationFrame(draw) }
function themeChanged() {
  if (!canvas.value) return
  const style = getComputedStyle(canvas.value)
  dark = document.documentElement.classList.contains('dark')
  brand = style.getPropertyValue('--vp-c-brand-1').trim()
  requestDraw()
}
function draw(now: number) {
  frame = 0
  const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now
  if (!visible || document.hidden || !width) return
  const moving = !reduced.value
  if (moving) time += dt
  const ctx = canvas.value?.getContext('2d'); if (!ctx) return
  ctx.clearRect(0,0,width,height)
  // Reference geometry is drawn in the supplied image's 2540 × 1050 space.
  // The ellipse and its orbiting points share the exact same equation.
  const orbits = [
    { cx:1260,cy:760,rx:850,ry:450,tilt:.34,period:180,phases:[3.08,5.1] },
    { cx:1260,cy:760,rx:1100,ry:590,tilt:.34,period:230,phases:[4.02,5.15] },
    { cx:1260,cy:760,rx:1340,ry:730,tilt:.34,period:280,phases:[5.35,3.28] },
    { cx:1260,cy:760,rx:1550,ry:860,tilt:.34,period:330,phases:[3.7] },
    { cx:240,cy:1320,rx:1240,ry:650,tilt:.32,period:220,phases:[4.7] },
    { cx:220,cy:1450,rx:1120,ry:650,tilt:.32,period:260,phases:[4.48] },
    { cx:170,cy:1570,rx:1050,ry:620,tilt:.32,period:300,phases:[4.24] }
  ]
  const sx=width/2540,sy=height/1050
  ctx.save();ctx.scale(sx,sy)
  for(let i=0;i<40;i++) {
    ctx.fillStyle=brand;ctx.globalAlpha=i%4===0?.65:.32
    ctx.beginPath();ctx.ellipse(((i*353+106)%2510),((i*173+83)%1030),i%6===0?2.7:1.7,(i%6===0?2.7:1.7)*sx/sy,0,0,Math.PI*2);ctx.fill()
  }
  for(const orbit of orbits) {
    const {cx,cy,rx,ry,tilt,period,phases}=orbit
    ctx.strokeStyle=brand;ctx.globalAlpha=dark?.14:.18;ctx.lineWidth=1.1
    ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,tilt,0,Math.PI*2);ctx.stroke()
    for(const phase of phases) {
      const a=phase+time*Math.PI*2/period
      const x=cx+rx*Math.cos(a)*Math.cos(tilt)-ry*Math.sin(a)*Math.sin(tilt)
      const y=cy+rx*Math.cos(a)*Math.sin(tilt)+ry*Math.sin(a)*Math.cos(tilt)
      ctx.save();ctx.translate(x,y);ctx.scale(1,sx/sy)
      ctx.fillStyle=brand;ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill()
      ctx.fillStyle=dark?'#e2e7ef':brand;ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(0,0,4.4,0,Math.PI*2);ctx.fill()
      ctx.restore()
    }
  }
  if(width>700) {
    ctx.font="20px 'Segoe UI', 'Microsoft YaHei', sans-serif";ctx.fillStyle=brand;ctx.globalAlpha=.5
    for(const [x,y,label] of [[310,590,'计算机基础'],[2110,695,'工程实践']] as const){ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.fillText(label,x+17,y+7)}
  }
  ctx.restore()
  ctx.globalAlpha=1
  if (moving) requestDraw()
}
function syncReduced(){reduced.value=media.matches;requestDraw()}
function visibilityChanged(){last=0;requestDraw()}
function viewportChanged(){viewportWidth.value=`${document.documentElement.clientWidth}px`}

onMounted(()=>{
  viewportChanged();window.addEventListener('resize',viewportChanged)
  media=matchMedia('(prefers-reduced-motion: reduce)');syncReduced();media.addEventListener('change',syncReduced)
  themeChanged();themeObserver=new MutationObserver(themeChanged);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
  resize=new ResizeObserver(()=>{
    const el=canvas.value!;width=el.clientWidth;height=el.clientHeight
    const ratio=Math.min(devicePixelRatio,2);el.width=width*ratio;el.height=height*ratio
    el.getContext('2d')?.setTransform(ratio,0,0,ratio,0,0);requestDraw()
  });resize.observe(canvas.value!)
  observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;requestDraw()});observer.observe(canvas.value!)
  document.addEventListener('visibilitychange',visibilityChanged)
})
onUnmounted(()=>{
  window.removeEventListener('resize',viewportChanged);cancelAnimationFrame(frame);observer?.disconnect();resize?.disconnect();themeObserver?.disconnect()
  media?.removeEventListener('change',syncReduced);
  document.removeEventListener('visibilitychange',visibilityChanged)
})
</script>
<template><div class="home-network" :style="{width:viewportWidth}"><canvas ref="canvas" aria-hidden="true"/></div></template>
<style scoped>
.home-network { position:absolute;top:-56px;bottom:0;left:50%;transform:translateX(-50%);z-index:0;pointer-events:none;overflow:hidden; }
canvas { display:block;width:100%;height:100%; }
@media(max-width:639px) { .home-network { top:-32px; } }
</style>
