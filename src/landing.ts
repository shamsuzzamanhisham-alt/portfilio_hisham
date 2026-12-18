import {useEffect, useLayoutEffect, useState} from 'react'

const motion=matchMedia('(prefers-reduced-motion: reduce)')

export function useLanding(home:boolean){
  // The browser can resolve a deep link before React mounts the section.
  useLayoutEffect(()=>{
    if(!location.hash)return
    const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined
    if(nav?.type==='back_forward')return
    const hash=location.hash
    const target=document.getElementById(hash.slice(1))
    if(!target)return
    const align=()=>target.scrollIntoView({behavior:'instant',block:'start'})
    align()
    const original=scrollY
    let active=true
    void document.fonts.ready.then(()=>{
      if(active && location.hash===hash && Math.abs(scrollY-original)<2)align()
    })
    return ()=>{active=false}
  },[home])
  const [entering,setEntering]=useState(()=>{
    const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined
    return home && !location.hash && !motion.matches && nav?.type!=='back_forward'
  })
  useEffect(()=>{
    if(!entering)return
    const finish=()=>setEntering(false)
    const cleanup=window.setTimeout(finish,2200)
    const inputs=['keydown','pointerdown','wheel','touchstart','scroll']
    for(const event of inputs)window.addEventListener(event,finish,{passive:true})
    motion.addEventListener('change',finish)
    return ()=>{
      clearTimeout(cleanup)
      for(const event of inputs)window.removeEventListener(event,finish)
      motion.removeEventListener('change',finish)
    }
  },[entering])
  useEffect(()=>{
    if(!home || motion.matches || !('IntersectionObserver' in window))return
    // Start animations on entry. Content stays visible with scripting or motion disabled.
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(target.matches('h1,h2,.intro p,#about p')){
          target.classList.toggle('entered',isIntersecting)
        }else if(isIntersecting){
          target.classList.add('entered')
          observer.unobserve(target)
        }
      }
    },{rootMargin:'0px 0px -4% 0px'})
    document.querySelectorAll('#home .intro :is(h1,p), #home .bio section > :is(h2,p,.school,.contact-line), .skills details')
      .forEach(el=>observer.observe(el))
    return ()=>observer.disconnect()
  },[home])
  return entering
}
