import * as T from 'three'
import {builder,material,seq} from './bodyKit.js'
import {castingKit,X,Y,Z} from './castings.js'

// Actual MY2024 display diagonals; panel aspect, mounting points and electronics
// internals are illustrative, fitted to the supplied modified cabin.
export function installM3Cockpit(part){
  const b=builder(part),textures=[]
  const black=material('Display bezel',0x0d1016,.18,.24),glass=material('Display glass',0x172336,.1,.12,0x07101b)
  const alloy=material('Pedal aluminium',0xbfc5cd,.72,.24),rubber=material('Pedal rubber',0x181a1d,.03,.78)
  b.begin('Curved display backing and lower dashboard bridge',[-.31,.62,.12],'cab')
  const shell=(z,v,d=0)=>[-.476+.17*(z-.4)**2-.13*v+d,.958+v,z]
  for(const d of [-.023,-.002])b.skin(black,[-.077,.079].map(v=>seq(32,t=>shell(-.112+t*.684,v,d))))
  for(const v of [-.077,.079])b.skin(black,[-.023,-.002].map(d=>seq(32,t=>shell(-.112+t*.684,v,d))))
  const dashMat=material('Dashboard stitched leather',0x161a20,.04,.65)
  b.skin(dashMat,[[-.648,.875],[-.555,.879],[-.43,.843],[-.398,.809]].map(([x,y])=>seq(24,t=>[x,y-.012*Math.sin(t*Math.PI),-.17+t*.81])))
  b.skin(dashMat,[[.809,-.398],[.78,-.421]].map(([y,x])=>seq(24,t=>[x,y,-.17+t*.81])))
  const display=(name,inches,center,width,height,draw)=>{
    b.begin(name,[-.27,.72,center],'cab')
    const diagonal=inches*.0254,scale=diagonal/Math.hypot(width,height);width*=scale;height*=scale
    const curve=(u,v,d=0)=>[-.476+.17*(center+u-.4)**2-.13*v+d,.958+v,center+u]
    const m=glass.clone()
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=768;const c=canvas.getContext('2d');draw(c,canvas.width,canvas.height)
      const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;textures.push(t);m.map=t;m.emissiveMap=t;m.emissive.setHex(0xffffff);m.emissiveIntensity=.35
    }
    // One genuinely curved indexed panel with stable UVs, no per-frame canvas work.
    const geom=new T.PlaneGeometry(width,height,24,1);const a=geom.attributes.position
    for(let i=0;i<a.count;i++){const u=a.getX(i),v=a.getY(i);a.setXYZ(i,...curve(-u,v,.004))}geom.computeVertexNormals()
    const owner=part(name+' pixels','cab',[-.27,.72,center]);owner.add(new T.Mesh(geom,m))
    // Both panels share the continuous curved backing above.
  }
  display('12.3-inch M instrument display',12.3,.419,.282,.132,(c,w,h)=>{
    c.fillStyle='#07101a';c.fillRect(0,0,w,h);c.strokeStyle='#147be6';c.lineWidth=15;c.beginPath();c.moveTo(w*.13,h*.79);c.lineTo(w*.04,h*.3);c.lineTo(w*.28,h*.12);c.lineTo(w*.73,h*.12);c.lineTo(w*.96,h*.3);c.lineTo(w*.87,h*.79);c.stroke();
    c.fillStyle='#f3f7fb';c.textAlign='center';c.font='bold 245px Arial';c.fillText('0',w*.34,h*.56);c.font='60px Arial';c.fillText('km/h',w*.34,h*.69);c.font='bold 210px Arial';c.fillText('P',w*.68,h*.55);c.font='44px Arial';c.fillText('M3   COMPETITION',w*.5,h*.88);
    for(let i=0;i<9;i++){c.fillStyle=i>6?'#ee2435':'#57b9ef';c.fillRect(w*(.22+i*.065),h*.2,w*.05,12)}
  })
  display('14.9-inch iDrive 8 control display',14.9,.075,.351,.132,(c,w,h)=>{
    c.fillStyle='#07101a';c.fillRect(0,0,w,h);c.strokeStyle='#374c67';c.lineWidth=12;for(let i=0;i<5;i++){c.beginPath();c.moveTo(0,h*i/4);c.lineTo(w*.62,h*(i+.4)/4);c.stroke()}c.strokeStyle='#258bfa';c.lineWidth=22;c.beginPath();c.moveTo(w*.22,h);c.lineTo(w*.4,h*.54);c.lineTo(w*.32,h*.31);c.lineTo(w*.56,0);c.stroke();c.fillStyle='#17283d';c.fillRect(w*.66,0,w*.34,h);c.fillStyle='#eaf3ff';c.font='bold 66px Arial';c.fillText('M SETUP',w*.7,h*.2);c.font='48px Arial';for(const [i,t]of ['ENGINE   SPORT','CHASSIS  COMFORT','STEERING  SPORT','BRAKE    COMFORT'].entries())c.fillText(t,w*.69,h*(.39+i*.15))
  })
  const kit=castingKit(part),{item}=kit
  const hud=item('M head-up display projector and combiner','cab',[-.4,.9,.44])
  hud.box(0x10151d,[-.669,.914,.421],[.144,.021,.19],.012)
  hud.box(0x283e52,[-.665,.926,.421],[.096,.006,.137],.004)
  for(let i=0;i<4;i++)hud.box(0x708392,[-.663,.929,.363+i*.036],[.075,.002,.004])
  const driver=.405,base=-.688,floor=.27
  for(const [name,z,width,length] of [['Accelerator',driver-.127,.055,.166],['Brake',driver+.014,.105,.073],['Footrest',driver+.17,.085,.21]]){
    const pedal=item(name+' pedal','cab',[-.18,-.14,z+.21]),y=floor+(name==='Accelerator'?.084:.15),x=base+.12
    pedal.box(0x929ca9,[x,y,z],[.016,length,width],.007)
    for(let i=0;i<(name==='Brake'?4:8);i++)pedal.box(0x111419,[x+.01,y-length*.41+i*length*.105,z],[.009,.006,width*.8],.002)
    if(name==='Brake'){pedal.bar(0x606d7b,[x,y,z],[base-.025,.58,z],.017,.024);pedal.disk(0xadb7c1,[base-.025,.58,z],Z,.018,.07,18)}
    if(name==='Accelerator'){pedal.disk(0x606d7b,[x,floor+.008,z],Z,.012,.072,16);pedal.box(0x23272d,[x-.025,floor+.025,z],[.038,.034,.055],.006)}
  }
  const electronics=item('Cockpit controller, display connectors and harness','cab',[-.34,.42,-.22])
  electronics.box(0x28313b,[-.64,.78,.05],[.145,.06,.208],.008)
  for(let i=0;i<8;i++)electronics.box(0x929ba6,[-.64,.815,-.04+i*.025],[.118,.006,.005])
  for(const z of [-.03,.12,.41]){electronics.box(0x11151b,[-.56,.786,z],[.034,.026,.031],.003);electronics.path(0x313947,[[-.56,.786,z],[-.49,.81,z],[-.49,.9,z]],.006,12)}
  const column=item('Steering column universal joints and intermediate shaft','cab',[-.28,.33,.48])
  const joints=[[-.271,.831,.405],[-.54,.676,.405],[-.72,.452,.271],[-.925,.424,.271]]
  for(let i=1;i<joints.length;i++)column.rod(0x788692,joints[i-1],joints[i],i===1?.024:.013,.013,20)
  for(const p of joints.slice(1,-1)){column.disk(0xb2bdc4,p,Z,.017,.044,18);column.disk(0x505e6b,p,X,.017,.04,18)}
  b.begin('Steering wheel roundel',[-.19,.63,.53],'cab')
  const badge=(r,a,d=0)=>[-.243+.94*d-.34*r*Math.sin(a),.849+.34*d+.94*r*Math.sin(a),.405+r*Math.cos(a)]
  b.rod(black,badge(0,0,-.009),badge(0,0,.003),.023,40)
  const white=material('Roundel white',0xf4f6f8,.2,.2),blue=material('Roundel blue',0x1769b8,.25,.2)
  for(let q=0;q<4;q++)b.skin(q%2?white:blue,[0,.018].map(r=>seq(12,t=>badge(r,(q+t)*Math.PI/2,.004))))
  b.begin('M head-up display projection',[-.4,.9,.44],'cab')
  const glow=material('HUD light',0xd8f3ff,0,.3,0xa9dfff,.7),red=material('HUD shift light',0xf12738,0,.3,0xc91d2b,.7)
  const H=(u,v)=>[-.68+v*1.2,1.092+v,.405+u]
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2,b=(i+1)/20*Math.PI*2;bypass(glow,H(.009*Math.cos(a),.014*Math.sin(a)),H(.009*Math.cos(b),.014*Math.sin(b)),.0008)}
  for(let i=0;i<9;i++)bypass(i>6?red:glow,H(-.04+i*.01,.03),H(-.033+i*.01,.03),.001)
  function bypass(mat,a,c,r){b.rod(mat,a,c,r,6)}
  installBulkhead(b)
  b.finish();kit.finish();return textures
}

// Approximate stamped bulkhead fitted between the imported dash and the S58.
// The lower edge follows the gearbox tunnel and meets the two footwells.
function installBulkhead(b){
  b.begin('Firewall and windshield cowl',[-.14,.48,0],'body')
  const liner=material('Firewall insulation',0x25282b,.03,.86)
  const flange=material('Cowl crossmember',0x363a40,.32,.52)
  const seal=material('Plenum seals',0x101216,.02,.78)
  const rows=[[-.63,.259],[-.78,.392],[-.823,.59],[-.849,.768],[-.905,.874]]
  const at=([x,y],z)=>{
    const side=Math.abs(z)/.765
    const tunnel=Math.max(0,1-Math.pow(Math.abs(z)/.225,4))
    return [x+.12*side**3,y+Math.max(0,.47-y)*tunnel,z]
  }
  const span=row=>seq(48,t=>at(row,(t-.5)*1.53))
  b.skin(liner,rows.map(span))
  b.skin(flange,[rows[4],[-.947,.89],[-.937,.908],[-.772,.924],[-.738,.882]].map(span))
  for(const edge of [[-.937,.908],[-.912,.878]]){
    const points=span(edge)
    for(let i=1;i<points.length;i++)b.rod(seal,points[i-1],points[i],.009,6)
  }
  for(const s of [-1,1]){
    b.skin(liner,rows.map(row=>{
      const [x,y,z]=at(row,s*.765)
      return [[x,y,z],[x+.106,y,s*.791]]
    }))
    for(const offset of [.247,.407,.567]){
      b.skin(flange,rows.slice(1,4).map(row=>[-.019,-.012,.012,.019].map(d=>{
        const [x,y,z]=at(row,s*offset+d)
        return [x-(Math.abs(d)<.015?.008:.001),y,z]
      })))
    }
  }
}
