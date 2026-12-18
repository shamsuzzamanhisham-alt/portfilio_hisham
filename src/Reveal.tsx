import { Fragment, type CSSProperties } from 'react'

export const delay=(ms:number)=>({'--step':ms+'ms'} as CSSProperties)

// Keep real spaces and whole words for selection and responsive wrapping.
export function Reveal({text}:{text:string}){
  return <>{text.split(' ').map((word,i)=><Fragment key={i}>{i>0?' ':null}<span
    className="reveal-word" style={delay(i*38)}>{word}</span></Fragment>)}</>
}

export function SectionTitle({text,id}:{text:string,id?:string}){
  return <h2 id={id} aria-label={text}><Reveal text={text}/></h2>
}
