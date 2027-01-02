import React from 'react'
import {ArrowUpRight} from 'lucide-react'
import {useText} from '../uiText.js'
import {detailText} from '../detailText.js'
import {specDetails} from './index.js'
import {GtrSchematic} from './GtrSchematic.jsx'
import {gtrSpecs} from './gtr.js'
import {Schematic} from '../directory/Schematic.jsx'

const publishers = {
  'uk.nissannews.com':'Nissan UK','usa.nissannews.com':'Nissan USA','nissanusa.com':'Nissan GT-R',
  'toyota.jp':'Toyota Japan','libertywalk.co.jp':'Liberty Walk',
  'yangwangauto.com':'Yangwang', 'byd.com':'BYD', 'press.bydauto.be':'BYD Europe',
  'pressroom.lexus.com.au':'Lexus Australia', 'lexus.com.au':'Lexus Australia',
  'abt-sportsline.com':'ABT Sportsline', 'auto-brochures.com':'Chevrolet brochure', 'press.bmwgroup.com':'BMW',
  'hyundaiusa.com':'Hyundai USA', 'ownersmanual.hyundai.com':'Hyundai', 'cdn.dealereprocess.org':'Hyundai brochure',
  'fueleconomy.gov':'EPA', 'vpic.nhtsa.dot.gov':'NHTSA', 'edmunds.com':'Edmunds',
  'toyota.com':'Toyota', 'tesla.com':'Tesla', 'ford.com':'Ford', 'hondanews.com':'Honda',
  'newsroom.bmwgroup.com':'BMW', 'caranddriver.com':'Car and Driver', 'kbb.com':'KBB',
  'cars.com':'Cars.com', 'kiamedia.com':'Kia', 'filecache.mediaroom.com':'Mazda',
}

// Leave model designations, numerical specifications and unit codes intact.
function localValue(t,value){
  const engine=value.match(/^([\d.]+\s?L )(.+)$/)
  if(engine)return engine[1]+t(engine[2])
  const gearbox=value.match(/^(\d+)-speed (.+)$/)
  if(gearbox)return t('{n}-speed '+gearbox[2],{n:gearbox[1]})
  const peak=value.match(/^(.+) at (\d+) rpm$/)
  if(peak)return t('{power} at {rpm} rpm',{power:peak[1],rpm:peak[2]})
  const combined=value.match(/^(\d+) MPG combined$/)
  if(combined)return t('{n} MPG combined',{n:combined[1]})
  const miles=value.match(/^Up to (\d+) mi$/)
  if(miles)return t('Up to {n} mi',{n:miles[1]})
  return t(value)
}

export function Specs({car,image}) {
  const t=useText(detailText)
  const {metrics,rows,sources,market,hasRatings}=specDetails(car.id)
  return <div className="specs">
    <div className="specModel">
      <div><strong>{car.name}</strong><span>{car.spec?.split(/(\s*·\s*)/).map(field=>localValue(t,field)).join('')}</span></div>
      <img alt="" src={image} width="120" height="68"/>
    </div>
    <dl className="specMetrics">
      {metrics.map(([label,value,unit])=><div key={label}>
        <dt>{t(label)}</dt><dd>{value} <span>{t(unit)}</span></dd>
      </div>)}
    </dl>
    {gtrSpecs[car.id]?<GtrSchematic spec={gtrSpecs[car.id]}/>:<Schematic id={car.id}/>}
    <dl className="specRows">
      {rows.map(([label,value])=><div key={label}><dt>{t(label)}</dt><dd>{localValue(t,value)}</dd></div>)}
    </dl>
    <div className="specSources">
      <span>{market?t(market):hasRatings?t('U.S. model · EPA estimates'):t('U.S. model')}</span>
      <details>
        <summary>{t('Sources')}</summary>
        {sources.map((url,i)=>{
          const host=new URL(url).hostname.replace(/^www\./,'')
          const label=host==='ford.com' && i>0?t('Ford comparison'):publishers[host]||host
          return <a key={url} href={url} target="_blank" rel="noopener noreferrer">
            {label}<ArrowUpRight size={13} aria-hidden="true"/>
          </a>
        })}
      </details>
    </div>
  </div>
}
