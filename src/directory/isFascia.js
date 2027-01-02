import {CanvasTexture,Mesh,PlaneGeometry,SRGBColorSpace} from 'three'
import {material} from '../cars/bodyKit.js'

// Static LCD and printed fascia art. Bake transforms into the vertices so the
// exploded view, bounds and material overrides follow the parent assembly.
export function fascia(group,name,position,w,h,paint,tilt=0){
  const geo=new PlaneGeometry(w,h)
  geo.rotateY(Math.PI/2).rotateZ(tilt).translate(...position)
  const m=material(name,0x0b1017,.04,.44)
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas')
    canvas.width=w>.2?768:w>.1?576:192
    canvas.height=Math.round(canvas.width*h/w)
    const c=canvas.getContext('2d')
    if(c){
      c.scale(canvas.width/(w*1000),canvas.height/(h*1000))
      c.textAlign='center'
      c.textBaseline='middle'
      c.lineCap='round'
      const rect=(x,y,width,height,color,r=0)=>{
        c.fillStyle=color
        c.beginPath()
        c.roundRect(x,y,width,height,r)
        c.fill()
      }
      const label=(value,x,y,size,color='#edf6ff')=>{
        c.font='600 '+size+'px Arial, sans-serif'
        c.fillStyle=color
        c.fillText(value,x,y)
      }
      const arc=(x,y,r,a,b,color,width)=>{
        c.beginPath()
        c.arc(x,y,r,a,b)
        c.lineWidth=width
        c.strokeStyle=color
        c.stroke()
      }
      rect(0,0,w*1000,h*1000,'#080c13')
      paint({rect,label,arc,c})
      const texture=new CanvasTexture(canvas)
      texture.colorSpace=SRGBColorSpace
      texture.anisotropy=4
      m.color.setHex(0x888888)
      m.emissive.setHex(0xbcbcbc)
      m.map=m.emissiveMap=texture
      m.addEventListener('dispose',()=>texture.dispose())
    }
  }
  const mesh=new Mesh(geo,m)
  mesh.name=group.name
  group.add(mesh)
}

export function apps({rect,label,arc,c}){
  const bg=c.createLinearGradient(0,0,240,102)
  bg.addColorStop(0,'#173953')
  bg.addColorStop(.65,'#0b192c')
  bg.addColorStop(1,'#163347')
  rect(0,0,240,102,bg)
  rect(0,0,19,102,'#0c1827')
  label('6:00',9,7,5)
  label('LTE',9,13,4)
  const colors=['#19c966','#fa3861','#faf9ed','#30cf61','#e8e9ef','#efefef','#933dea','#ff8521','#fff','#828995']
  const names=['Phone','Music','Maps','Messages','Now Playing','LEXUS','Podcasts','Audiobooks','Calendar','Settings']
  for(let i=0;i<10;i++){
    const x=42+(i%5)*43,y=i<5?22:66
    rect(x-12,y-12,24,24,colors[i],5)
    if(i<3)rect(4,28+i*15,11,11,colors[i],2)
    if(i===2){
      rect(x-12,y-6,24,5,'#58aa75')
      rect(x-6,y-12,4,24,'#ffbf36')
      label('▲',x,y+1,16,'#337bfb')
    }else if(i===3){
      rect(x-9,y-7,18,13,'white',6)
      label('◢',x-4,y+5,7)
    }else if(i===6||i===9){
      for(const r of [4,8])arc(x,y,r,0,Math.PI*2,'#eee',1)
      label(i===6?'i':'⚙',x,y,13)
    }else if(i===8){
      label('THU',x,y-7,4,'#d83c35')
      label('24',x,y+3,13,'#151729')
    }else{
      label(['☎','♫','','','▶','L','','◧'][i],x,y,i===1?19:15,i===4?'#fa3f68':i===5?'#34343a':'white')
      if(i===5)arc(x,y,10,0,Math.PI*2,'#888',.8)
    }
    label(names[i],x,y+18,5.1)
  }
  for(let k=0;k<3;k++)rect(4,88+k*3,11,1.7,'#ccddeb')
  for(let i=0;i<3;i++)rect(120+i*6,95,2,2,i?'#6f8297':'white',1)
}

export const instruments=ultimate=>({rect,label,arc,c})=>{
  const x=89,y=55,r=Math.PI,accent=ultimate?'#ff992e':'#5eabff'
  const glow=c.createRadialGradient(x,y,22,x,y,56)
  glow.addColorStop(0,'#080e1c')
  glow.addColorStop(.76,ultimate?'#222634':'#163370')
  glow.addColorStop(1,'#070912')
  rect(0,0,179,96,glow)
  for(const s of [-1,1]){
    const angle=s===1?0:r
    arc(x,y,76,angle-.44,angle+.39,'#a1b0cc',1)
    arc(x,y,70,angle-.41,angle+.36,'#27364a',5)
    arc(x,y,70,angle-.14,angle+.34,'#dae6fa',3)
  }
  label('73°F',27,14,5)
  label('6:00',152,14,5)
  for(const [v,a,b] of [['H',10,24],['C',10,83],['F',168,24],['E',168,83]])label(v,a,b,5)
  arc(x,y,48,2.48,6.96,'#888f9f',1.4)
  arc(x,y,45,2.48,6.96,ultimate?'#41485a':'#396cee',3)
  arc(x,y,44,5.99,6.96,'#ff4828',4)
  arc(x,y,44,5.7,6.05,accent,3)
  for(let i=0;i<=40;i++){
    const a=2.5+i*.111
    arc(x,y,i%5?41:40,a,a+.008,'#fff',i%5?.75:2.4)
    if(i%5===0)label(i/5,x+35*Math.cos(a),y+35*Math.sin(a),6.5)
  }
  label('×1000 RPM',x,29,3.8)
  label('0',x,44,15)
  label('MPH',x,54,4)
  label('P',x+19,46,8)
  rect(68,59,42,.6,'#637995')
  label(ultimate?'IS 500':'F SPORT',x,67,5.5)
  label('ODO',26,82,4)
  label('0 mi',148,82,4.5)
}

export function climate({rect,label}){
  rect(0,0,260,142,'#0e0f14')
  label('68',50,14,12)
  label('72',210,14,12)
  label('AUTO       ✣       ↝',130,14,7)
  for(let j=0;j<2;j++){
    const row=j?['FRONT','REAR','↺','A/C','DUAL']:['AUTO','OFF','−   ✣   +','MODE','SYNC']
    row.forEach((v,i)=>{
      const x=50+i*40,y=35+j*17
      rect(x-19.5,y-8,39,15,'#22262c',2)
      label(v,x,y,5.1)
      if((!j&&i===0)||(j&&i>=3))rect(x-3,y-7,6,1.3,'#87e151')
    })
  }
  for(const x of [12,248]){
    label('▲',x,15,6,'#fc4232')
    rect(x-1,23,2,35,'#8997a7')
    label('▼',x,64,6,'#4faaff')
  }
  rect(104,64,52,15,'#26272e',2)
  label('△',130,71,11,'#fa4135')
  label('PWR • VOL',24,88,4.5)
  label('TUNE',236,88,4.5)
  rect(47,102,166,2,'#42454b')
  label('▲       RADIO        MEDIA       ◀  TRACK  ▶       ⏯',130,123,5)
}

export const switches=left=>({rect,label})=>{
  rect(0,0,45,64,'#17191e')
  rect(3,3,39,29,'#282a30',7)
  label(left?'+':'▲',22,8,5)
  label(left?'‹   MODE   ›':'◀     ●     ▶',22,17,5.2)
  label(left?'−':'▼',22,26,5)
  for(let i=0;i<4;i++){
    const x=12+i%2*21,y=i<2?41:56
    rect(x-10,y-7,20,13,'#26282c',2)
    label((left?['☎','⌁','◖','♪']:['▣','↩','⇈','◉'])[i],x,y,6.5)
  }
}
