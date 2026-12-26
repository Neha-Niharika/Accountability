// The pictures on vision cards, drawn in SVG. Order matches VISION_THEMES.
const ART = [
  ['#23405c', <path key="a" d="M8 170V92h24v78zM38 170V60h26v110zM70 170v-66h20v66zM96 170V76h28v94zM130 170v-60h22v60z" fill="#000" opacity=".35" />, <circle key="b" className="vision-float" cx="118" cy="34" r="12" fill="#ffd97a" />],
  ['#2f5446', <path key="a" d="M-240 128H0l48-54 32 34 30-26 50 54h240v42h-640z" fill="#000" opacity=".3" />, <circle key="b" className="vision-float" cx="118" cy="46" r="22" fill="#f4c65a" />],
  ['#4a5f9a', <path key="a" d="M-240 124q20-12 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0v46h-640z" fill="#000" opacity=".25" />, <path key="b" className="vision-float" d="M70 46l52-22-18 44-9-17z" fill="#fff" />],
  ['#6a4a7c', <path key="a" d="M24 30h62a10 10 0 0110 10v24a10 10 0 01-10 10H50L34 88V74H24a10 10 0 01-10-10V40a10 10 0 0110-10z" fill="#fff" />, <text key="b" x="55" y="59" fontSize="20" textAnchor="middle" fill="#6a4a7c">ಅ Aa</text>],
  ['#7a5a1e', <g key="a" fill="#f4c65a">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x="56" y={128 - i * 12} width="48" height="10" rx="5" />)}</g>, <circle key="b" className="vision-float" cx="122" cy="40" r="15" fill="#f4c65a" />],
  ['#8a3f52', <g key="a" className="vision-float" fill="#fff" opacity=".92"><circle cx="50" cy="58" r="14" /><path d="M28 104a22 22 0 0144 0z" /><circle cx="100" cy="46" r="17" /><path d="M73 102a27 27 0 0154 0z" /></g>],
  ['#8a4b2a', <path key="a" d="M40 74h88v34a20 20 0 01-20 20H60a20 20 0 01-20-20z" fill="#fff" />, <path key="b" className="vision-float" d="M62 60q-8-10 0-20M84 60q-8-10 0-20M106 60q-8-10 0-20" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />],
  ['#33485c', <path key="a" className="vision-float" d="M84 34l8 18 20 3-15 14 4 20-17-10-17 10 4-20-15-14 20-3z" fill="#f4c65a" />],
]

// `whole` shows the full picture in a wide space, with the sky and ground
// carried out to the sides, instead of cropping it to fill.
function VisionArt({ theme, whole = false }) {
  const [sky, ...shapes] = ART[theme] ?? ART[ART.length - 1]
  return (
    <svg viewBox="0 0 160 170" preserveAspectRatio={whole ? 'xMidYMid meet' : 'xMidYMid slice'} aria-hidden="true">
      <rect x="-240" width="640" height="170" fill={sky} />
      {shapes}
    </svg>
  )
}

export default VisionArt
