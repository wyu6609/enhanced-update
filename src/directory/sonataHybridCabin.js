import {seq,material,mix} from '../cars/bodyKit.js'

// Left-hand-drive Blue trim. The fixed rear cushion clears the traction
// battery. A column shifter leaves both cupholders free on the console.
export function sonataCabin({begin,bead,rod,box,skin,black,silver,seal,belt,side},imported=false){
  const cloth=material('Charcoal fabric',0x272b32,.051,.823)
  const weave=material('Woven fabric',0x414650,.046,.762)
  const panel=material('Soft touch',0x1c2028,.12,.57)
  const screen=material('Display glass',0x102237,.14,.14,0x0a192c)
  const ink=material('Instrument graphics',0xe0ebfc,.09,.185,0x475a73)
  const aqua=material('Hybrid display',0x338dba,.155,.16,0x0f6594)
  const red=material('Red switch',0xeb3631,.112,.382,0x480100)
  const cab=(name,offset)=>begin(name,offset,'cab')
  cab('Interior carpet and luggage floor',[0,.377,0])
  if(imported){
    // Carpet climbs the toe board and wraps the battery tray, leaving the
    // pack itself independent for the exploded and regenerative views.
    const floor=[[-.998,.749],[-.916,.462],[-.776,.346],[.393,.346],[.534,.35],
      [.545,.466],[.565,.504],[.991,.504],[1.103,.538],[1.248,.542]]
    skin(weave,floor.map(([x,y])=>[[x,y,-.687],[x,y,.687]]))
    for(const side of [-1,1]){
      skin(panel,floor.map(([x,y])=>{
        const sill=x<.77?.319:Math.min(.688,.319+(x-.77)*.925)
        const edge=side*(x<.91?.817:.817-(x-.91)*.36)
        return [[x,y,side*.687],[x,Math.max(sill,y-.015),side*.713],
          [x,sill,side*.751],[x,sill,edge],[x,sill-.037,edge]]
      }))
      box(seal,.765,.433,side*.616,.439,.138,.14,.026)
      box(silver,-.281,.326,side*.771,.519,.005,.027,.002)
    }
    box(panel,.092,.376,0,.773,.084,.183,.031)
  }else{
    box(seal,-.246,.337,0,1.278,.018,1.328)
    box(seal,1.871,.528,0,.464,.027,1.236)
    box(seal,1.434,.528,0,.41,.027,.879)
  }
  box(panel,1.522,.955,0,.636,.041,1.332,.02)
  for(const s of [-1,1]){
    const label=s>0?'Left':'Right'
    if(!imported){
      cab(label+' B pillar',[.163,.426,.949*s])
      skin(panel,seq(31,t=>{
        const x=.309+.062*t,y=.321+1.011*t,z=.815-.141*Math.max(0,(t-.611)/.389)
        return [[x-.061,y,s*z],[x-.061,y,s*(z-.034)],[x+.044,y,s*(z-.034)],[x+.044,y,s*z]]
      }))
    }
    for(const row of [0,1]){
      const [a,b]=imported?(row?[.32,1.17]:[-.875,.195]):(row?[.365,1.002]:[-.875,.226])
      const m=mix(a,b,.464)
      cab(label+(row?' rear':' front')+' door trim',[row?.217:-.224,.28,s*.955])
      if(imported){
        // Follow the donor beltline and rise over the rear tire. Close the
        // inside edge against the steel skin so opened doors have depth.
        const sections=seq(34,t=>{
          const x=mix(a,b,t)
          const top=row?.976+.043*x:.980+.017*x
          const outer=row?.832-.05*x:.818-.012*x
          const bottom=row?Math.max(.321,.331+1.09*(x-.79)):.317
          const shoulder=Math.max(.687,bottom+.028)
          return [[x,top,s*outer],[x,top-.014,s*.747],[x,.811,s*.728],
            [x,shoulder,s*.737],[x,mix(shoulder,bottom,.6),s*.725],[x,bottom,s*.741],
            [x,bottom,s*.838],[x,.738,s*.841],[x,top,s*outer]]
        })
        skin(panel,sections)
        for(const end of [sections[0],sections.at(-1)]){
          const center=[end[0][0],mix(end[0][1],end[5][1],.5),s*.784]
          skin(panel,[end,end.map(()=>center)])
        }
      }else skin(panel,seq(26,t=>{
        const x=mix(a,b,t)
        return [side(s,x,belt(x)-.004,-.014),[x,belt(x)-.018,s*.758],[x,.802,s*.728],
          [x,.674,s*.737],[x,.552,s*.723],[x,.349,s*.738],[x,.279,s*.633]]
      }))
      box(cloth,m,.652,s*.72,.498,.08,.116,.034)
      box(black,m-.141,.762,.733*s,.174,.061,.054,.017)
      box(silver,m-.158,.769,.701*s,.119,.021,.026,.009)
    }
  }
  for(const row of [0,1])for(let i=0;i<(row?3:2);i++){
    const z=row?(i-1)*.457:(i-.5)*.788,x=row?.811:-.109
    const w=row?.459:.513,y=row?.519:.39,head=row?1.119:1.197
    cab('Row '+(row+1)+' seat '+(i+1),[row?.395:-.189,row?.89:.732,z*1.724])
    if(!row)for(const s of [-1,1])box(black,x,.366,z+s*.159,.481,.037,.041,.012)
    box(cloth,x,y+.061,z,.479,.122,w-.007,.053)
    box(weave,x-.019,y+.113,z,.409,.041,w*.657,.019)
    if(!row)box(silver,x-.019,y+.134,z,.376,.002,.011)
    for(const s of [-1,1]){
      box(cloth,x,y+.129,z+s*w*.415,.39,.101,.089,.042)
      const spine=(d,h)=>[x+.109+.13*h,y+.139+(head-y-.215)*h,z+s*d]
      skin(cloth,seq(21,t=>[[.087,-.021],[w*.32,-.039],[w*.391,-.112],[w*.459,-.061],
        [w*.472,.038],[w*.392,.091],[0,.103]].map(([d,b])=>{
        const p=spine(d*(1-.127*t*t),t)
        p[0]+=b
        return p
      })))
      rod(silver,[x+.252,head-.113,z+.063*s],[x+.252,head,z+.063*s],.008)
    }
    skin(weave,seq(15,t=>seq(14,u=>[x+.085+.13*t+.013*(2*u-1)**2,
      y+.123+(head-y-.191)*t,z+w*.329*(2*u-1)])))
    box(cloth,x+.261,head,z,.136,.146,w*.548,.049)
    if(!row||i!==1){
      box(black,x+.11,y+.159,z-Math.sign(z)*w*.451,.06,.092,.041,.01)
      box(red,x+.11,y+.206,z-Math.sign(z)*w*.451,.044,.01,.027)
    }
  }
  if(imported){
    cab('Inside mirror and forward camera',[-.28,.96,0])
    rod(black,[-.395,1.313,0],[-.267,1.246,0],.015)
    box(black,-.265,1.233,0,.045,.075,.247,.019)
    box(silver,-.241,1.233,0,.004,.067,.225)
  }
  cab('Dashboard and full-width vents',[-.458,.961,0])
  box(panel,-.777,.806,0,.314,.251,1.529,.062)
  box(black,-.621,.812,0,.082,.073,1.423,.014)
  for(let i=0;i<4;i++)box(silver,-.578,.788+i*.016,0,.005,.0026,1.393)
  for(const z of [-.64,-.119,.129,.677])box(panel,-.572,.812,z,.015,.048,.033)
  box(silver,-.62,.866,0,.061,.036,1.468,.013)
  cab('4.2-inch instruments and 12.3-inch display',[-.191,1.18,.083])
  box(black,-.665,.97,.191,.059,.178,.753,.023)
  box(screen,-.634,.97,.007,.005,.134,.282)
  box(screen,-.634,.97,.391,.005,.137,.334)
  box(aqua,-.63,.975,-.067,.002,.086,.081)
  for(let j=0;j<4;j++){
    box(ink,-.629,1.011-.019*j,.067,.003,.004,.133-j*.018)
    box(ink,-.628,1.004-.022*j,.391,.003,.004,.061-j*.008)
  }
  for(const z of [.281,.496]){
    bead(aqua,seq(33,t=>[-.629,.968+.046*Math.sin(5*t-.98),z+.046*Math.cos(5*t-.98)]),.0039)
    for(let i=0;i<8;i++)rod(ink,[-.626,.968+.044*Math.sin(.7*i),z+.044*Math.cos(.7*i)],
      [-.626,.968+.04*Math.sin(.7*i),z+.04*Math.cos(.7*i)],.0018,5)
  }
  cab('Dual zone climate controls',[-.27,.78,-.127])
  box(black,-.576,.716,0,.084,.123,.351,.026)
  for(const z of [-.124,.124]){
    rod(silver,[-.536,.705,z],[-.515,.705,z],.032,20)
    rod(black,[-.515,.705,z],[-.509,.705,z],.026,20)
  }
  bead(red,[[-.531,.748,-.013],[-.531,.769,0],[-.531,.748,.013],[-.531,.748,-.013]],.003)
  for(let j=0;j<5;j++)box(ink,-.532,.703,j*.035-.07,.003,.005,.012)
  cab('Steering wheel, paddles and column selector',[-.297,1.19,.573])
  const ring=(z,y,d=0)=>[-.396-.27*y+d,.894+y,.391+z]
  rod(panel,[-.727,.728,.391],ring(0,0),.044)
  bead(seal,seq(50,t=>ring(.168*Math.cos(Math.PI*2*t),.168*Math.sin(Math.PI*2*t))),.02)
  for(const s of [-1,1]){
    box(black,...ring(.113*s,.017),.048,.071,.091,.018)
    box(silver,...ring(.112*s,.028,.029),.015,.025,.08,.007)
    box(panel,...ring(.105*s,.062,-.053),.021,.116,.035,.007)
    for(let i=0;i<3;i++)box(black,...ring(.112*s-.023+.023*i,.029,.037),.003,.012,.013)
  }
  rod(silver,ring(0,-.166),ring(0,0),.021)
  rod(panel,ring(0,0,-.043),ring(0,0,.039),.082,32)
  bead(silver,seq(32,t=>ring(.063*Math.cos(2*Math.PI*t),.063*Math.sin(2*Math.PI*t),.042+.017*Math.sin(2*Math.PI*t))),.002)
  for(let i=0;i<4;i++)box(silver,...ring((i-1.5)*.013,0,.043),.004,.005,.009)
  rod(black,ring(0,0,-.116),ring(-.15,-.029,-.115),.016)
  rod(panel,ring(-.144,-.028,-.115),ring(-.189,-.038,-.111),.029,18)
  rod(silver,ring(-.181,-.036,-.111),ring(-.187,-.037,-.111),.029,18)
  cab('Center console and cupholders',[.085,.621,.018])
  box(panel,-.14,.463,0,.758,.24,.25,.035)
  box(black,-.265,.576,0,.481,.019,.201,.009)
  for(const x of [-.293,-.161]){
    rod(silver,[x,.585,-.035],[x,.59,-.035],.054,22)
    rod(seal,[x,.589,-.035],[x,.592,-.035],.049,22)
  }
  box(cloth,.082,.613,0,.325,.108,.239,.044)
}
