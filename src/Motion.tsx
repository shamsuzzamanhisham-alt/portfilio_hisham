import { useEffect, useRef, useState } from 'react'
import { Play, Pause } from 'lucide-react'

const fps = 24
const motionQuery = '(prefers-reduced-motion: reduce)'

// A downloaded blob is locally seekable even on hosts that respond to
// Range requests with a complete MP4. Use the embedded data in offline builds.
function useSeekableClip(active: boolean, file:string) {
  const [url,setUrl] = useState<string>()
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    let local = ''
    async function load() {
      if (file.startsWith('data:')) { setUrl(file); return }
      try {
        const response = await fetch(file, {signal: controller.signal})
        if (!response.ok) throw Error('Clip unavailable')
        const bytes = await response.blob()
        if (controller.signal.aborted) return
        local = URL.createObjectURL(bytes.slice(0,bytes.size,'video/mp4'))
        setUrl(local)
      } catch {
        if (!controller.signal.aborted) setUrl(file)
      }
    }
    void load()
    return () => {
      controller.abort()
      if (local) URL.revokeObjectURL(local)
    }
  },[active,file])
  return active ? url : undefined
}


export function Motion({wave=false}:{wave?:boolean}){
  const portrait=useRef<HTMLElement>(null)
  const ref=useRef<HTMLVideoElement>(null)
  const timeline=useRef<HTMLInputElement>(null)
  const [playing,setPlaying]=useState(false)
  const [failed,setFailed]=useState(false)
  const [reduced,setReduced]=useState(()=>matchMedia(motionQuery).matches)
  const [near,setNear]=useState(wave)
  const [visible,setVisible]=useState(false)
  const mobile=matchMedia('(max-width: 760px)').matches
  const file=wave ? (mobile?'/wave-small.mp4':'/wave.mp4') : (mobile?'/typing-small.mp4':'/typing.mp4')
  const poster=wave?'/hello.jpg':'/typing.jpg'
  const src=useSeekableClip(near && !reduced,file)

  function syncRange(){
    const input=timeline.current, v=ref.current
    if(!input || !v || !Number.isFinite(v.duration))return
    const lastTime=Math.max(1/fps,v.duration-1/fps)
    input.max=String(lastTime)
    input.value=String(v.currentTime)
    input.style.setProperty('--position',Math.min(100,v.currentTime/lastTime*100)+'%')
  }

  useEffect(()=>{
    const media=matchMedia(motionQuery)
    const update=()=>setReduced(media.matches)
    media.addEventListener('change',update)
    const el=portrait.current!
    const preload=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setNear(true);preload.disconnect()}
    },{rootMargin:'650px'})
    const watch=new IntersectionObserver(entries=>{
      const entry=entries[entries.length-1]
      setVisible(entry.isIntersecting && entry.intersectionRatio>=.15)
    },{threshold:[0,.15]})
    preload.observe(el)
    watch.observe(el)
    return ()=>{media.removeEventListener('change',update);watch.disconnect();preload.disconnect()}
  },[])

  // Only a new visit starts playback. Movement within the section never seeks
  // the clip or overrides a manual pause.
  useEffect(()=>{
    const v=ref.current
    if(!v || !src || !visible || failed)return
    const start=()=>{
      v.muted=true
      v.currentTime=0
      void v.play().catch(()=>setPlaying(false))
    }
    const delay=wave && document.querySelector('.arrival')?900:0
    const timer=window.setTimeout(start,delay)
    return ()=>{
      clearTimeout(timer)
      v.pause()
    }
  },[visible,src,failed,wave])

  useEffect(()=>{
    if(!playing || !visible)return
    let frame=0
    const tick=()=>{
      syncRange()
      frame=requestAnimationFrame(tick)
    }
    tick()
    return ()=>cancelAnimationFrame(frame)
  },[visible,playing])

  const play=()=>{
    const v=ref.current!
    if(reduced){setReduced(false);return}
    if(!v.paused){v.pause();return}
    void v.play().catch(()=>setPlaying(false))
  }
  const label=reduced?'Enable animation':playing?'Pause animation':'Play animation'
  return <aside ref={portrait} className={wave?'portrait greeting':'portrait typing'} aria-label={wave?'Greeting':'At the keyboard'}>
    <div className="movie">
      {failed?<img src={poster} alt={wave?'Hisham waving':'Hisham typing'}/>:
      <video ref={ref} loop muted playsInline preload="auto" poster={poster} src={src}
        aria-label={wave?'Hisham waves hello':'Hisham types, takes a coffee break and waves goodbye'}
        onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
        onLoadedMetadata={syncRange} onSeeked={syncRange}
        onError={()=>{if(src)setFailed(true)}}/>}
      {!failed && <div className="controls">
        <button className="player" type="button" disabled={!src&&!reduced} onClick={play} aria-label={label}>
          {playing?<Pause size={15} fill="currentColor"/>:<Play size={15} fill="currentColor"/>}
        </button>
        {src && <input ref={timeline} className="timeline" type="range" min="0" step={1/fps} defaultValue="0"
          aria-label={wave?'Scrub greeting':'Scrub work animation'} onChange={e=>{
            const v=ref.current!
            v.pause()
            v.currentTime=e.currentTarget.valueAsNumber
            syncRange()
          }}/>}
      </div>}
    </div>
  </aside>
}
