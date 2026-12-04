<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../page-previews.data.mts'

const canvas = ref<HTMLCanvasElement>()
const reduced = ref(false)
const viewportWidth = ref('100%')
const articles = data.filter(article => article.topic).sort((a,b) => a.url.localeCompare(b.url))
const articleLinks = new Map<string, HTMLAnchorElement>()
let interacting = false
function registerLink(url: string, element: any) {
  if (element) articleLinks.set(url, element)
  else articleLinks.delete(url)
}
function hold() { interacting = true }
function release(event: FocusEvent | PointerEvent) {
  if (event.currentTarget instanceof HTMLElement && event.currentTarget.contains(event.relatedTarget as Node)) return
  interacting = false; requestDraw()
}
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
  const moving = !reduced.value && !interacting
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
  }
  // Titles and dots form one real HTML link, sharing the track geometry.
  const occupied: {x:number;y:number;w:number;h:number}[] = []
  const counts = orbits.map((_,index) => articles.filter((_,i)=>i%orbits.length===index).length)
  articles.forEach((article,index) => {
    const link = articleLinks.get(article.url); if (!link) return
    const orbitIndex=index%orbits.length, orbit=orbits[orbitIndex]
    const {cx,cy,rx,ry,tilt,period,phases}=orbit
    const phase=phases[0]+Math.floor(index/orbits.length)/counts[orbitIndex]*Math.PI*2
    const a=phase+time*Math.PI*2/period
    const x=(cx+rx*Math.cos(a)*Math.cos(tilt)-ry*Math.sin(a)*Math.sin(tilt))*sx
    const y=(cy+rx*Math.cos(a)*Math.sin(tilt)+ry*Math.sin(a)*Math.cos(tilt))*sy
    const w=Math.min(width<600?145:220,Math.max(112,article.title.length*13+28)),h=44
    const left=x+w>width-8?x-w+10:x-10
    const box={x:left,y:y-h/2,w,h}
    const central = y<height*.42 && x>width*.24 && x<width*.76
    const collides=occupied.some(b=>box.x<b.x+b.w+12&&box.x+box.w+12>b.x&&box.y<b.y+b.h+4&&box.y+box.h+4>b.y)
    const show=x>12&&x<width-12&&y>28&&y<height-24&&!central&&!collides
    link.style.visibility=show?'visible':'hidden'
    link.style.transform=`translate3d(${left}px,${y-h/2}px,0)`
    link.style.width=`${w}px`
    link.classList.toggle('dot-at-end',left<x-11)
    if(show)occupied.push(box)
  })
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
<template><div class="home-network" :style="{width:viewportWidth}"><canvas ref="canvas" aria-hidden="true"/><nav class="orbit-articles" aria-label="沿轨道探索技术文章" @pointerenter="hold" @pointerleave="release" @focusin="hold" @focusout="release"><a v-for="article in articles" :key="article.url" :ref="element => registerLink(article.url,element)" :href="withBase(article.url)" class="orbit-article" :title="article.title"><i aria-hidden="true"/><span>{{ article.title }}</span></a></nav></div></template>
<style scoped>
.home-network { position:absolute;top:-56px;bottom:0;left:50%;transform:translateX(-50%);z-index:0;pointer-events:none;overflow:hidden; }
canvas { display:block;width:100%;height:100%; }
.orbit-articles { position:absolute;inset:0;pointer-events:none; }
.orbit-article { position:absolute;left:0;top:0;display:flex;align-items:center;gap:10px;height:44px;padding:0 8px;pointer-events:auto;color:var(--vp-c-text-2);font-size:13px;visibility:hidden;white-space:nowrap;border-radius:5px; }
.orbit-article span { overflow:hidden;text-overflow:ellipsis; }
.orbit-article i { flex-shrink:0;width:5px;height:5px;border-radius:50%;background:var(--vp-c-brand-1);box-shadow:0 0 0 3px var(--vp-c-brand-soft); }
.orbit-article.dot-at-end { flex-direction:row-reverse; }
.orbit-article:hover,.orbit-article:focus-visible { color:var(--vp-c-text-1);background:var(--vp-c-bg); }
@media(max-width:639px) { .home-network { top:-32px; } }
</style>
