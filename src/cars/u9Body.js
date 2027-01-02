import {Euler,Vector3} from 'three'
import {builder,material,spline,mix,seq,curve} from './bodyKit.js'

// 2024 U9, 4966 x 2029 x 1311 mm and 2900 mm wheelbase.
// https://www.yangwangauto.com/car-u9-detail?forcePlat=h5
// The same sections carry the clamshells, door cuts and wraparound glass.
const front=-2.22,rear=2.21,cowl=-.99,jamb=.78,deck=1.53
const sides=[1,-1]
const side=s=>s>0?'Driver':'Passenger'
const half=spline([[front,.886],[-1.66,.983],[-1.43,.995],[-.75,.93],[.2,.909],[.88,.98],[1.47,1.0145],[1.93,.992],[rear,.901]])
const shoulder=spline([[front,.59],[-1.88,.763],[-1.45,.848],[cowl,.822],[-.62,.81],[.24,.867],[1.16,.983],[1.61,.99],[rear,.914]])
const roof=spline([[cowl,shoulder(cowl)],[-.42,1.126],[.07,1.245],[.4,1.256],[.66,1.236],[1.12,1.108],[deck,shoulder(deck)]])
const canopy=spline([[cowl,half(cowl)-.051],[-.5,.738],[.04,.619],[.5,.596],[.92,.532],[deck,.45]])
const low=.151
const flank=(s,x,y,d=0)=>{
  const t=(y-low)/(shoulder(x)-low)
  const waist=curve(-1.12,-.69,x)*curve(1.07,.57,x)
  const inset=waist*(.118*Math.sin(t*Math.PI)**2+.026*(1-t))
  const roll=.051*curve(.854,1,t)
  return [x,y,s*(half(x)-inset-roll+d)]
}
const top=(x,v)=>[x,roof(x)+(.055-.033*curve(-.32,cowl,x))*(1-v*v),v*canopy(x)]
const sideGlass=(s,x,t)=>flank(s,x,shoulder(x)).map((c,i)=>mix(c,top(x,s)[i],t))
const nameplate=0xe9bd63

export function u9Body({part,profile}){
  const {begin,skin,panel,rod,bead,box,finish}=builder(part)
  const paint=material('Super orange pearl',0xff660b,.38,.221)
  paint.userData.bodyPaint=true
  const black=material('Obsidian gloss',0x101317,.32,.17)
  const dark=material('Air channel',0x070a0e,.13,.52)
  const carbon=material('Carbon composite',0x21252a,.48,.34)
  const red=material('Ruby light guide',0xf41324,.18,.16,0x97020c)
  const white=material('LED matrix',0xe5f6ff,.24,.16,0x87b6ee)
  const steel=material('Mirror',0x95b3bf,.73,.12)
  const gold=material('Gold emblem',nameplate,.67,.21)
  const glass=material('Solar glass',0x192737,.22,.1,0,.58)
  const leather=material('Charcoal leather',0x272833,.04,.64)
  const suede=material('Tangerine bolster',0xb9440f,.06,.58)
  const arcSamples=profile?.low?18:30
  for(const s of sides){
    const label=side(s)
    for(const a of sides){
      const ahead=a<0, axle=a*1.45,r=.395
      begin(label+(ahead?' front fender':' rear quarter'),[a*.42,.28,s*.94])
      const arch=seq(arcSamples,t=>[axle-r*Math.cos(Math.PI*t),.364+r*Math.sin(Math.PI*t)])
      const cut=[[axle-r,low],...arch,[axle+r,low]]
      const left=seq(13,t=>[mix(ahead?front:jamb,axle-r,t),low])
      const right=seq(13,t=>[mix(axle+r,ahead?cowl:rear,t),low])
      const edge=[...left.slice(0,-1),...cut,...right.slice(1)]
      skin(paint,edge.map(([x,h])=>seq(16,t=>flank(s,x,mix(h,shoulder(x),t)))))
      skin(dark,[0,-.33].map(d=>cut.map(([x,y])=>flank(s,x,y,d))))
      bead(paint,cut.map(([x,y])=>flank(s,x,y,-.004)),.004)
      for(const run of [left,right])skin(carbon,[low,.104].map(y=>run.map(([x])=>flank(s,x,y))))
    }

    begin(label+' front door',[0,.38,s*1.41])
    const inner=(x,t,d=0)=>flank(s,x,mix(.218,shoulder(x),t),d)
    const cloth=seq(32,u=>seq(16,t=>inner(mix(cowl,jamb,u),t)))
    skin(paint,cloth)
    // A shallow return leaves the concave outer door clear of its liner.
    const liner=cloth.map(row=>row.map(([x,y])=>[x,y,.754*s]))
    skin(leather,liner)
    for(const i of [0,32]){
      skin(black,[cloth[i],liner[i]])
      bead(black,cloth[i],.004)
    }
    for(const i of [0,16])skin(black,[cloth.map(r=>r[i]),liner.map(r=>r[i])])
    bead(carbon,seq(25,t=>inner(mix(cowl,jamb,t),.81-.04*Math.sin(t*Math.PI),.002)),.004)
    bead(black,seq(8,t=>inner(.464+.156*t,.898,.004)),.012)
    // Side intake sweeps down from the rear shoulder to the sill.
    const duct=(u,t,d)=>inner(mix(.613-.396*(1-t),jamb,u),.02+.748*t,d)
    skin(dark,seq(12,t=>seq(12,u=>duct(u,t,.005))))
    skin(carbon,seq(12,t=>[[0,.006],[.09,.046],[.15,.052],[.24,.011]].map(([u,d])=>duct(u,t,d))))
    bead(suede,[[-.79,.56,s*.75],[-.13,.52,s*.73],[.276,.59,s*.74]],.027)
    box(black,-.153,.52,s*.715,.459,.081,.073,.03)
    begin(label+' front door glass',[0,.86,s*1.41])
    const window=seq(33,u=>seq(6,t=>sideGlass(s,mix(cowl,jamb,u),t)))
    skin(glass,window)
    for(const i of [0,6])bead(black,window.map(row=>row[i]),.012)
    bead(black,window.at(-1),.022)
    begin(label+' front door mirror',[-.37,.55,s*1.67])
    rod(black,inner(-.72,.93),[-.628,.905,s*1.027],.018)
    box(black,-.63,.935,s*1.058,.151,.09,.202,.042)
    box(paint,-.643,.959,s*1.058,.141,.052,.197,.023)
    box(steel,-.554,.929,s*1.058,.007,.062,.155,.003)

    begin(label+' carbon side blade',[.04,-.23,s*1.12])
    skin(carbon,seq(28,u=>{
      const x=mix(-1.055,1.055,u)
      const rise=.31*curve(.647,1.055,x)
      return [[.234,-.102],[.228+rise,-.016],[.182+rise,.012],[.113,.004],[.113,-.19],[.234,-.19]].map(([y,d])=>flank(s,x,y,d))
    }))
    begin(label+' flying buttress',[.51,.69,s*.75])
    skin(black,seq(19,t=>seq(11,u=>sideGlass(s,mix(jamb,deck,t),u))))
    skin(paint,seq(22,t=>{
      const x=mix(jamb,deck,t)
      return [1,.98,.89,.81].map(h=>sideGlass(s,x,h).map((c,i)=>c+(i===1?.006:0)))
    }))
    bead(black,seq(19,t=>sideGlass(s,mix(jamb,deck,t),.025)),.012)
  }

  begin('Windshield and pillars',[-.49,1.053,0])
  const pane=(mat,a,b)=>skin(mat,seq(22,t=>seq(32,u=>top(mix(a,b,t),2*u-1))))
  pane(glass,cowl,-.112)
  for(const s of sides)bead(black,seq(26,t=>top(mix(cowl,-.112,t),s)),.024)
  for(const x of [cowl,-.112])bead(black,seq(32,t=>top(x,2*t-1)),.012)
  begin('Carbon roof',[0,1.36,0])
  pane(black,-.112,.742)
  for(const s of sides)bead(black,seq(16,t=>top(mix(-.112,jamb,t),s)),.023)
  begin('Rear glass and deck louvres',[.53,.98,0])
  pane(glass,.742,deck)
  for(let i=0;i<7;i++){
    const x=.89+i*.09
    skin(carbon,[.001,.037,.047].map(d=>seq(20,u=>{
      const [p,y,z]=top(x+d,2*u-1)
      return [p,y+d*.62,z]
    })))
  }

  for(const a of sides){
    const ahead=a<0, end=ahead?front:rear, join=ahead?cowl:deck
    const apex=ahead?-2.536:2.43
    const face=(v,y,d=0)=>[mix(apex-a*.036,end,Math.abs(v)**3.2)+a*d,y,v*flank(1,end,y)[2]]
    const lip=v=>face(v,shoulder(end))
    const lid=(t,v,d=0)=>{
      const x=mix(end,join,t),f=Math.abs(v)
      const [,by,bz]=top(join,v)
      const width=half(x)-.051
      const z=mix(width*v,bz,curve(.65,1,t))
      const y=shoulder(x)+(by-shoulder(join))*t
        -(ahead?.153:.039)*(1-f**3)*Math.sin(t*Math.PI)
      return [x+(lip(v)[0]-end)*(1-t)**2,y+d,z]
    }
    begin(ahead?'Front clamshell':'Rear clamshell',[a*.42,1.066,0])
    skin(paint,seq(34,t=>seq(46,u=>lid(t,u*2-1))))
    for(const s of sides){
      const rim=seq(34,t=>lid(t,s))
      skin(paint,[rim,seq(34,t=>{
        const x=mix(end,join,t)
        return flank(s,x,shoulder(x))
      })])
      if(ahead){
        bead(carbon,seq(28,t=>lid(t,s*(.56+.27*t),.004)),.003)
        skin(dark,seq(16,u=>seq(9,v=>lid(.45+.285*u,s*(.199+.226*v+.116*u),.005))))
        for(let j=0;j<4;j++){
          const u=.155+.2*j
          bead(carbon,seq(10,v=>lid(.45+.285*u,s*(.199+.226*v+.116*u),.012)),.008)
        }
      }
    }
    if(ahead)box(gold,...lid(.127,0,.006),.065,.012,.046,.005)
    begin(ahead?'Front splitter and air channels':'Rear bumper and diffuser',[a*1.24,-.13,0])
    const wrap=(mat,y0,y1,d0,d1,w=1)=>skin(mat,seq(7,t=>seq(56,u=>face(w*(2*u-1),mix(y0,y1,t),mix(d0,d1,t)))))
    wrap(paint,low,shoulder(end),0,0)
    wrap(carbon,.101,.161,.023,.011)
    wrap(black,.103,.119,.036,.036)
    if(ahead){
      const intake=(t,v,d)=>face(v*(.85-.416*t),mix(.134,.359,t),d)
      skin(dark,seq(12,t=>seq(38,v=>intake(t,v*2-1,.005))))
      for(const s of sides){
        bead(carbon,seq(18,t=>intake(t,s,.02)),.021)
        begin(side(s)+' pixel headlight',[-.91,.39,s*.71])
        // Hook-shaped light guides flow around the nose and along the wing.
        const point=(t,y,d)=>face(s*t,y,d)
        const guide=t=>[.223+.658*t,.425+.129*t]
        const hook=t=>[.881-.186*t-.213*t*t,.554-.302*Math.sin(t*Math.PI/2)]
        for(const form of [guide,hook]){
          const strip=seq(28,t=>{
            const [v,y]=form(t)
            const dy=form===guide?.028:.032
            return [point(v,y-dy,.006),point(v,y+dy,.006)]
          })
          skin(black,strip)
          bead(white,seq(31,t=>point(...form(t),.018)),.009)
          for(let k=1;k<23;k++){
            const [v,y]=form(k/23)
            rod(steel,point(v,y-.024,.012),point(v,y-.012,.012),.005)
          }
        }
        skin(black,seq(16,u=>[.808,.939].map(v=>lid(.431*u,s*mix(v,.944,u),.005))))
        bead(white,seq(16,u=>lid(.41*u,s*(.888+.061*u),.012)),.009)
      }
      begin('Front registration plate',[-1.31,-.11,0])
      box(black,-2.512,.248,0,.027,.124,.37,.01)
    }else{
      wrap(dark,.144,.43,.008,.008,.938)
      begin('Full-width rear lamp',[1.04,.47,0])
      wrap(black,.578,.832,.009,.009,.957)
      wrap(red,.753,.782,.019,.019,.928)
      for(const s of sides){
        for(let j=0;j<20;j++){
          const v=s*(.367+.028*j)
          rod(red,face(v,.703+.0016*j,.016),face(v+s*.015,.75,.016),.005)
        }
      }
      begin('Rear diffuser vanes and registration plate',[1.23,-.23,0])
      for(const s of sides){
        for(let j=0;j<3;j++){
          const z=s*(.149+.217*j)
          panel(carbon,[[1.92,.113],[2.378,.105],[2.414,.317],[2.36,.32],[2.12,.18]],
            (x,y,d)=>[x-.24*Math.abs(z)**3,y,z+d],.018)
        }
      }
      box(black,2.411,.55,0,.025,.154,.43,.012)
      box(gold,2.408,.693,0,.012,.044,.041,.004)
    }
  }
  begin('Carbon rear wing and swan-neck pylons',[.75,1.213,0])
  for(const s of sides){
    panel(carbon,[[1.821,.923],[1.98,.92],[2.187,1.143],[2.106,1.144]],(x,y,d)=>[x,y,s*(.412+d)],.034)
    panel(black,[[1.989,1.095],[2.301,1.123],[2.306,1.267],[2.08,1.226]],(x,y,d)=>[x,y,s*(.943+d)],.013)
  }
  skin(carbon,seq(36,t=>{
    const v=2*t-1
    return [[-.13,.002],[-.092,.02],[.065,.034],[.137,.051],[.127,.029],[-.074,-.009],[-.13,.002]]
      .map(([dx,dy])=>[2.136+dx+.049*v*v,1.12+dy+.035*v*v,v*.947])
  }))

  const cab=(name,offset)=>begin(name,offset,'cab')
  cab('Cabin floor and bulkhead',[.01,-.49,0])
  box(dark,.007,.265,0,1.927,.036,1.591,.016)
  box(leather,.732,.603,0,.108,.672,1.508,.035)
  box(leather,-.884,.479,0,.109,.448,1.544,.034)
  for(const s of sides){
    cab(side(s)+' carbon bucket seat',[.157,.5,s*.54])
    const z=s*.399
    box(leather,.152,.356,z,.579,.158,.474,.071)
    box(suede,.11,.422,z,.458,.049,.315,.022)
    for(const q of sides){
      box(suede,.098,.443,z+q*.215,.456,.094,.093,.042)
      rod(carbon,[.376,.418,z+.177*q],[.531,1.019,z+.143*q],.055)
    }
    for(const [mat,d,width] of [[leather,0,.523],[suede,-.017,.318]]){
      skin(mat,[[.402,.34,.93],[.543,.374,1],[.759,.418,1],[.891,.459,1.08],[.969,.486,.613],[1.107,.506,.485],[1.137,.537,.42]].map(([y,x,w])=>
        [[-.5,-.074],[-.384,-.046],[0,-.038],[.384,-.046],[.5,-.074],[.457,.044],[0,.085],[-.457,.044],[-.5,-.074]]
          .map(([v,dx])=>[x+dx+d,y,z+v*width*w])))
    }
    box(leather,.521,1.057,z,.103,.192,.209,.043)
  }
  cab('Cockpit dashboard and displays',[-.41,.502,0])
  box(leather,-.73,.623,0,.402,.306,1.529,.088)
  box(black,-.538,.676,0,.041,.114,1.426,.019)
  box(suede,-.513,.611,0,.036,.037,1.432,.015)
  const screen=material('Display',0x091323,.2,.17,0x051323)
  for(const s of sides){
    box(black,-.587,.776,s*.4,.082,.154,.339,.026)
    box(screen,-.541,.776,s*.4,.013,.12,.298,.006)
    for(let j=0;j<13;j++)box(j>10?red:white,-.531,.806,.4*s+.098-.016*j,.007,.004+.001*j,.009)
    for(let j=0;j<4;j++)box(steel,-.511,.699-.014*j,s*.616,.019,.004,.142)
  }
  box(black,-.465,.653,0,.151,.337,.228,.034)
  box(screen,-.385,.653,0,.012,.298,.203,.006)
  for(let i=0;i<4;i++)for(let j=-1;j<2;j++)box([steel,suede,carbon,white][i],-.377,.737-.049*i,.055*j,.006,.032,.033,.003)
  cab('Center console',[0,.366,0])
  box(carbon,.004,.397,0,1.04,.272,.238,.047)
  box(leather,.193,.533,0,.512,.047,.214,.021)
  for(let i=0;i<6;i++)box(i===1?red:steel,-.322+.042*i,.538,0,.026,.022,.069,.009)
  cab('Steering wheel and controls',[-.2,.628,.495])
  const rim=(v,y,d=0)=>[-.337-.27*y+d,.716+y,.399+v]
  rod(black,[-.642,.64,.399],rim(0,0),.048)
  bead(leather,seq(48,t=>rim(.169*Math.cos(t*2*Math.PI),Math.max(-.126,.156*Math.sin(t*2*Math.PI)))),.019,10)
  for(const s of sides){
    rod(carbon,rim(0,0),rim(.152*s,.005),.029)
    rod(carbon,rim(0,0),rim(.059*s,-.116),.014)
    box(suede,...rim(.11*s,.004,.017),.029,.051,.064,.012)
  }
  box(leather,...rim(0,0),.082,.115,.152,.031)
  box(gold,...rim(0,0,.042),.007,.031,.024,.003)
  finish()
}

// Both skins, mirrors and frameless glass share the physical forward hinge.
// Restore the rest pose on every seek, including seeks into exploded mode.
export function u9Panels(parts){
  const imported=parts.some(p=>p.name==='Hood')
  const doors=parts.filter(p=>/^(Driver|Passenger) (front door|mirror)/.test(p.name))
    .map(p=>{
      const s=p.name.startsWith('Driver')?1:-1
      return {node:p.group,s,axis:new Vector3(.13*s,-.32*s,.94).normalize()}
    })
  const pivot=new Vector3(),rotation=new Euler(0,0,0,'ZYX')
  const pose=t=>{
    for(const {node,s,axis} of doors){
      // The full-depth U9 skin wraps behind the fender. Let the linkage
      // swing it out of its jamb before the main lifting arc takes over.
      if(imported){
        pivot.set(-.95,.62,s*.873-.003)
        node.quaternion.setFromAxisAngle(axis,1.2*t*(.5+.5*t))
      }else{
        pivot.set(cowl,.692,s*.88)
        node.quaternion.setFromEuler(rotation.set(s*.28*t,-s*.61*t,1.057*t))
      }
      node.position.copy(pivot).applyQuaternion(node.quaternion).negate().add(pivot)
      if(imported)node.position.z+=s*.244*(1-(1-t)**3)
      node.updateMatrix()
      node.userData.poseSupports?.(node.matrix)
    }
  }
  const amount=t=>curve(.42,2.35,t)-curve(5.34,7.59,t)
  const shells=parts.filter(p=>/^(Hood|Front clamshell|Rear clamshell|Carbon rear wing)/.test(p.name))
  const lid=shells.find(p=>p.name==='Rear clamshell')?.group
  function set(values){
    pose(values?.front??0)
    for(const {name,group} of shells){
      const ahead=name==='Front clamshell'||name==='Hood'
      // The wing rises with the luggage lid, hinged directly behind the roof.
      const x=ahead?front:deck
      if(imported)pivot.set(ahead?-2.35:.765,ahead ? .574 : 1.215,0)
      else pivot.set(x,shoulder(x),0)
      group.rotation.z=ahead?(values?.hood??0)*1.04:(values?.hatch??0)*.96
      group.position.copy(pivot).applyQuaternion(group.quaternion).negate().add(pivot)
      group.updateMatrix()
    }
    lid?.userData.poseSupports?.(lid.matrix)
  }
  return {keys:['front','hood','hatch'],restore:()=>set(),set,
    timeline:t=>({front:amount(t)}),apply:t=>pose(amount(t)),framing:t=>1-.29*amount(t)}
}
