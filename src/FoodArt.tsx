/** Original illustrated project cover, not a screenshot of the storefront. */
export function FoodArt({night=false}:{night?:boolean}){
  const background=night?"#422d22":"#f7bd78"
  return <svg className="preview food" style={{background}} viewBox="0 0 320 204" aria-hidden="true">
    <rect width="320" height="204" fill={background}/>
    <circle cx="236" cy="94" r="82" fill={night?"#634125":"#FFD394"}/>
    <g transform="translate(20 25)">
      <rect x="0" y="5" width="280" height="155" rx="11" fill="#a15126" opacity=".20"/>
      <rect width="280" height="155" rx="11" fill={night?"#241f1c":"#fff9e9"}/>
      <g fontFamily="Jakarta" fill={night?"#fff4db":"#482614"}>
        <circle cx="16" cy="14" r="2.5" fill="#ed7740"/><circle cx="24" cy="14" r="2.5" fill="#f4ba75"/><circle cx="32" cy="14" r="2.5" fill="#80a58a"/>
        <text fontWeight="800" fontSize="8" x="114" y="17">Fresh orders</text>
        <path d="M250 10h3l2 7h8l2-5h-11m3 8h1m4 0h1" stroke="#502815" fill="none" strokeWidth="1.5"/>
        <path d="M0 27H280" stroke={night?"#604739":"#e9d5bd"}/>
        <text fontSize="26" fontWeight="700" fontFamily="Fraunces" letterSpacing="-1" x="17" y="64">Burgers</text>
        <text fontSize="26" fontWeight="700" fontFamily="Fraunces" letterSpacing="-1" x="17" y="89" fill={night?"#fc996e":"#bc4420"}>to go.</text>
        <rect x="17" y="106" width="72" height="22" rx="11" fill="#bd4521"/>
        <text fontSize="9" fill="white" fontWeight="700" x="30" y="120">Order now</text>
      </g>
      <g className="burger" transform="translate(132 38)"><Burger night={night}/></g>
    </g>
  </svg>
}

export function Burger({night=false}:{night?:boolean}){return <>
        <ellipse cx="69" cy="94" rx="57" ry="6" fill={night?"#62422b":"#e8c796"}/>
        <path d="M18 72H120Q118 93 100 93H39Q20 93 18 72Z" fill="#e99536" stroke="#713514" strokeWidth="2"/>
        <rect x="14" y="55" width="110" height="22" rx="11" fill="#80371c" stroke="#542711" strokeWidth="2"/>
        <path d="M15 55L70 73 122 55Z" fill="#ffcc39" stroke="#c57914" strokeWidth="1.5"/>
        <rect x="17" y="42" width="104" height="16" rx="7" fill="#d8522b" stroke="#a33a1f" strokeWidth="2"/>
        <path d="M19 32Q1 54 28 48T54 48T80 48T107 48T119 32Z" fill="#7da454" stroke="#355e2a" strokeWidth="2"/>
        <path d="M17 34Q23 0 69 0T121 34Q122 39 113 39H24Q16 39 17 34Z" fill="#f6a840" stroke="#723611" strokeWidth="2.2"/>
        <path d="M34 22l4-2m9 6l4 2m6-16l3 2m12 12l4-1m5-14l3 2m11 10l4-2" stroke="#fff2ba" strokeWidth="3.5" strokeLinecap="round"/>
      </>}
