import React,{useState} from 'react'
import {ChevronDown} from 'lucide-react'
import {useText} from '../uiText.js'
import {detailText} from '../detailText.js'

function Dimension({x,y,size,vertical=false,children}){
  return <g transform={`translate(${x} ${y}) rotate(${vertical?90:0})`}>
    <path d={`M0 -5V5 M0 0H${size} M${size} -5V5`} stroke="#99a5b4" fill="none"/>
    <text x={size/2} y={-4} textAnchor="middle">{children}</text>
  </g>
}

// X increases rearward. The R34 transfer clutch is behind its front gearbox.
// On the R35 the main shaft goes to the rear transaxle and a second shaft
// carries torque back toward the front differential.
function Layout({v,dim,unit,label}){
  const scale=308/v.length,B=scale*v.wheelbaseMm,F=(360-B)/2,R=F+B
  const tx=v.rearTransaxle?R-28:F+42,transfer=tx+(v.rearTransaxle?-16:16)
  const cylinders=v.rearTransaxle?[[-9,3],[9,3]]:[[0,6]]
  return <svg viewBox="0 0 360 214" role="img" aria-label={label}>
    <Dimension x={26} y={22} size={308}>{dim(v.length)+' '+unit}</Dimension>
    <rect x={26} y={109-v.width*scale/2} width={308} height={v.width*scale} rx="24" fill="#f5f7fa" stroke="#aab2bc" strokeDasharray="4 2"/>
    <g transform="translate(0 109)">
      {[-1,1].map(side=><path key={side} d={`M42 ${side*25}H115L133 ${side*39}H227L245 ${side*25}H318`} fill="none" stroke="#d1d9e2" strokeWidth="5"/>)}
      <path d={`M${F} 0H${R}`} stroke="#c51c2e" strokeWidth="5"/>
      <path d={`M${transfer} 0V-22H${F}V0`} fill="none" stroke="#08786e" strokeWidth="4" strokeLinejoin="round"/>
      <path d={`M${F+25} -22l10 -6v12Z`} fill="#08786e"/>
      <path d={`M${F+92} 0l-10 -6v12Z`} fill="#c51c2e"/>
      {[[F,v.frontTrack,v.frontTire],[R,v.rearTrack,v.rearTire]].map(([x,track,tire])=>{
        const w=track*scale,[width,aspect,rim]=tire.split(/[/R]/).map(Number)
        const diameter=(rim*25.4+width*aspect/50)*scale
        return <g key={x}>
          <Dimension x={x===F?13:342} y={-w/2} size={w} vertical>{dim(track)}</Dimension>
          <path d={`M${x} ${-w/2}v${w}`} stroke="#c51c2e" strokeWidth="4"/>
          <circle cx={x} cy="0" r="9" fill="#a41627" stroke="#fff"/>
          {[-1,1].map(side=><g key={side} transform={`translate(${x} ${side*w/2}) scale(1 ${side})`}>
            <path d="M-17 -25L0 -9L17 -25" fill="none" stroke="#68788a" strokeWidth={3}/>
            <rect x={-diameter/2} y={-width*scale/2} width={diameter} height={width*scale} rx="5" fill="#243145"/>
            <path d="M-13 -11H13" stroke="#8b96a3" strokeWidth="3"/>
            <rect x={x===F?6:-13} y="-14" width="7" height="6" rx="1.5" fill="#cc6b15"/>
          </g>)}
        </g>
      })}
      <rect x={F-21} y="-15" width="46" height="30" rx="5" fill="#376899"/>
      {cylinders.map(([y,n])=><g key={y}>
        {Array.from({length:n},(_,i)=><circle key={i} cx={F-21+(i+.5)*46/n} cy={y} r={n===6?3:4.5} fill="#9fc5e2" stroke="#e0f1fe"/>)}
      </g>)}
      <rect x={tx-14} y="-11" width="28" height="22" rx="4" fill="#c51c2e"/>
      <circle cx={transfer} cy="-12" r="5" fill="#08786e"/>
      <g textAnchor="middle" fill="white">
        <circle cx={F+2} r="8" fill="#234966"/>
        <text x={F+2} y={4}>1</text><text x={tx} y={4}>2</text>
        <circle cx={transfer-15} cy="-22" r="8" fill="#08786e"/>
        <text x={transfer-15} y="-18">3</text>
      </g>
    </g>
    <Dimension x={F} y={201} size={B}>{dim(v.wheelbaseMm)+' '+unit}</Dimension>
  </svg>
}

export function GtrSchematic({spec:v}){
  const t=useText(detailText)
  const [metric,setMetric]=useState(true)
  const unit=metric?'mm':'in'
  const dim=x=>metric?x:(x/25.4).toFixed(1)
  const bore=x=>metric?x:(x/25.4).toFixed(3)
  const rows=[
    ['Length × width × height',[v.length,v.width,v.height].map(dim).join(' × ')+' '+unit],
    ['Wheelbase',dim(v.wheelbaseMm)+' '+unit],
    ['Track, front / rear',dim(v.frontTrack)+' / '+dim(v.rearTrack)+' '+unit],
    ['Tires',[...new Set([v.frontTire,v.rearTire])].join(' · ')],
    ['Front suspension',t(v.frontSuspension)],['Rear suspension',t(v.rearSuspension)],
    ['Front / rear brake pistons',v.pistons],
    ['Displacement',v.cc.toLocaleString('en-US')+' cm³'],
    ['Bore × stroke',bore(v.bore)+' × '+bore(v.stroke)+' '+unit],
    ['Gear ratios',v.ratios.join(' · ')],
  ]
  return <details className="schematic">
    <summary>{t('Chassis & dimensions')} <ChevronDown size={17}/></summary>
    <div className="row">
      <strong>{t('Top view · {drive}',{drive:v.drive})}</strong>
      <div className="drawingUnits">{['mm','in'].map(u=>
        <button key={u} type="button" aria-label={t(u==='mm'?'Millimeters':'Inches')} aria-pressed={u===unit} onClick={()=>setMetric(u==='mm')}>{u}</button>)}</div>
    </div>
    {v.rearTransaxle&&<p>{t('The diagram shows factory dimensions before the Liberty Walk conversion.')}</p>}
    <Layout v={v} dim={dim} unit={unit} label={t('{car} wheelbase, tracks and {drive} power flow in {unit}',{car:v.name,drive:t(v.drive),unit:t(metric?'Millimeters':'Inches')})}/>
    <div className="legend">
      <span>1 · {t('Engine')}</span>
      <span>2 · {t('Transmission and driven axles')}</span>
      <span style={{color:'#08786e'}}>3 · {t('Front drive shaft')}</span>
    </div>
    <p>{t('Axle spacing, track and nominal tire sizes use the listed dimensions. Body outline, overhang split and internal locations are schematic.')}</p>
    <dl className="specRows">{rows.map(([name,value])=><div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}</dl>
  </details>
}
