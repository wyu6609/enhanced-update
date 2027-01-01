import {camryDrive} from './iceDrive.js'
import {uaAutomatic} from './toyotaAutomatic.js'
import {crvRatio,crvMotorRate} from './hybridFlow.js'
import * as T from 'three'
import {joint,tooling,combustionCore} from './motorCore.js'

// Transverse section in millimetres. +Z runs from the accessory end toward
// the transaxle. Bore, stroke and configuration follow the manufacturers.
// https://hondanews.com/en-US/releases/release-2ecca7d29f72bf212c56033cca000993-2026-honda-cr-v-specifications-features-updated
// https://hondanews.com/en-US/honda-automobiles/releases/honda-two-motor-hybrid-electric-system
// https://pressroom.toyota.com/2024-toyota-camry-style-and-performance-in-americas-best-selling-midsize-sedan/
// https://www.toyota.com/owners/warranty-owners-manuals/vehicle/camry/2024
const {PI,sin,cos}=Math, TAU=2*PI
const iron=0x525b65, steel=0xaeb7bf, silver=0xdadfe3, cast=0x8a959f
const deep=0x12171d, trim=0x262c34, rubber=0x393d44, copper=0xc77d3f
const orange=0xff671b, blue=0x3690ba, red=0xc82b29, brass=0xd8ae63
const sides=[-1,1]

export function powertrain({part,profile,id}) {
  if(id!=='crv' && id!=='camry' && id!=='camry2020')throw Error('Unknown transverse powertrain: '+id)
  const hybrid=id==='crv'
  const origin=hybrid?[-1.553,.462,-.182]:[-1.597,.396,-.163]
  const bore=hybrid?81:94, throwR=hybrid?48.35:41.5, rodLength=hybrid?146:148
  const deck=rodLength+throwR+31
  const firing=hybrid?[1,3,4,2]:[1,2,3,4,5,6]
  const centers=hybrid?[-145.5,-48.5,48.5,145.5]:[-108,0,108]
  const surface=tooling(profile?.tier==='Low')
  const moving=[]
  let gearStart
  function unit(name,offset,housing=false,system='engine'){
    const group=part(name,system,offset)
    if(housing)group.userData.housing=true
    const local=joint(group,...origin)
    local.scale.setScalar(.001)
    return local
  }
  const intake=(name,offset,housing)=>unit(name,offset,housing,'intake')
  const gearset=(name,offset,housing)=>unit(name,offset,housing,'gearbox')
  const electric=(name,offset,housing)=>unit(name,offset,housing,'hybrid')
  const crank=unit(hybrid?'Inline-four forged crankshaft':'V6 split-pin crankshaft',[0,-.18,0])
  const block=unit(hybrid?'Atkinson four-cylinder block':'60-degree V6 cylinder block',[0,-.025,0],true)
  const crankEnd=hybrid?200:166
  const journals=combustionCore({
    surface,unit,intake,moving,block,crank,bore,throwR,rodLength,deck,crankEnd,
    centers,firing,stride:hybrid?97:108,inline:hybrid,atkinson:hybrid,dualInjection:!hybrid
  })
  const manifold=intake(hybrid?'Long-runner intake manifold':'Variable-length ACIS intake manifold',
    [hybrid?-.42:0,.53,-.08],true)
  surface(manifold,({box,disk,tube})=>{
    if(hybrid){
      for(const z of centers){
        tube(trim,29,[[-75,258,z],[-126,260,z],[-180,196,z],[-168,133,z],[-133,119,z]])
        box(iron,-84,258,z,12,68,77)
      }
      disk(deep,-127,118,0,48,384)
    }else{
      for(const {z,number} of journals){
        const sign=number%2?1:-1
        tube(trim,22,[[sign*76,252,z],[sign*44,316,z],[sign*69,363,z],[0,364,z]])
      }
      disk(deep,0,350,0,46,354)
      box(trim,0,389,0,118,17,306)

      for(let j=-4;j<=4;j++)box(iron,0,397,j*30,73,5,13)
    }
  },true)
  // The acoustic cover lifts separately from the intake and coil assemblies.
  // These envelopes follow underhood photographs, not mould drawings.
  const cover=unit(hybrid?'Inline-four acoustic cover':'V6 acoustic cover and emblem',[0,.84,-.11],true)
  // Subdivide the main face so its crown clears the plenum between the banks.
  const size=hybrid?[207,39,434]:[444,56,405]
  const lid=new T.BoxGeometry(...size,24,4,22)
  const position=lid.attributes.position
  const outer=new T.Vector3(),inner=new T.Vector3()
  const limits=new T.Vector3(...size).multiplyScalar(.5).addScalar(-18)
  const min=limits.clone().negate()
  for(let i=0;i<position.count;i++){
    outer.fromBufferAttribute(position,i)
    inner.copy(outer).clamp(min,limits)
    const {x,y,z}=outer.sub(inner).setLength(18).add(inner)
    const t=(2*x/size[0])**2
    position.setXYZ(i,x,y+(hybrid?394-5*t:386-43*t),z*(hybrid?1:1-.096*t))
  }
  lid.computeVertexNormals()
  cover.add(new T.Mesh(lid,new T.MeshStandardMaterial({color:trim,roughness:.63})))
  surface(cover,({disk,tube,box})=>{
    const x=hybrid?-53:-156,z=hybrid?-157:-133,y=hybrid?413:393
    disk(deep,x,y,z,30,12,0)
    disk(iron,x,y+7,z,22,6,0,12)
    box(rubber,x,y+11,z,35,6,9)
    if(hybrid){
      for(const u of [34,43])box(iron,u,414,0,4,4,384)
      // Raised lettering on the inline-four cover, viewed from the bumper.
      for(const word of [[[-52,-10],[-52,10]],[[-38,-10],[-38,10]],[[-52,0],[-38,0]],
        [[-29,-10],[-29,10],[-14,10],[-14,-10],[-29,-10]],
        [[-6,-10],[-6,10],[9,-10],[9,10]],[[18,-10],[18,10],[30,10],[34,5],[34,-5],[30,-10],[18,-10]],
        [[41,-10],[48,10],[55,-10]],[[44,-2],[52,-2]]])
        tube(iron,1.6,word.map(([u,v])=>[v-15,414,u+18]))
    }else{
      for(const s of sides)tube(iron,2.6,[[-157,393,s*17],[-95,407,s*66],[0,414,s*96],[163,392,s*123]])
      for(const [cx,a,b] of [[0,24,38],[10,10,29],[0,23,9]]){
        const points=Array.from({length:17},(_,i)=>[cx+a*cos(i*PI/8)-7,416,b*sin(i*PI/8)])
        tube(deep,2.9,points)
      }
      tube(0xffc321,5,[[-240,275,-41],[-258,320,-42],[-255,336,-29],[-244,320,-21],[-240,276,-20]])
    }
  },true)
  if(hybrid)surface(electric('Shielded high-voltage harness and clips',[.044,.562,-.34]),({tube,box})=>{
    tube(orange,9,[[206,316,406],[173,393,271],[159,401,-196],[117,397,-253],
      [-92,380,-268],[-218,302,-197],[-219,196,-172]])
    for(const z of [-98,114])box(trim,160,402,z,27,23,19)
    box(trim,-219,193,-172,43,33,39)
    tube(deep,14,[[-219,193,-172],[-191,198,-153],[-171,191,-145.5]])
  },true)
  const throttle=intake('Electronic throttle body and butterfly',[-.11,.44,.25])
  surface(throttle,({sleeve,box,disk})=>{
    const x=hybrid?-127:0,y=hybrid?118:352,z=hybrid?218:204
    sleeve(cast,x,y,z,41,34,60)
    disk(brass,x,y,z,33,3,0)
    disk(steel,x,y,z,4,95,'x',10)
    box(trim,x-48,y,z,23,52,57)
    for(const s of sides)sleeve(steel,x,y,z+s*24,45,35,6)
  })
  surface(intake('Duct and panel air cleaner',[-.3,.3,.45],true),({box,tube,disk})=>{
      if(hybrid){
        tube(deep,32,[[-127,118,247],[-127,118,294],[-153,233,297],[-121,366,301],[-48,422,308]])
        for(let i=0;i<6;i++)disk(rubber,-149+i*2,261+i*10,298,35,5,0)
        box(trim,83,422,319,284,103,149)
        box(deep,83,443,319,294,8,159)
        for(let i=-4;i<=4;i++)box(rubber,83+i*29,476,319,13,7,124)
        for(const x of [-29,187])for(const z of [240,398])box(steel,x,449,z,13,24,5)
        return
      }
      const x=0,y=352,z=234
    tube(deep,33,[[x,y,z],[x,y,303],[-109,279,399],[-170,277,482]])
    for(let i=0;i<5;i++)disk(rubber,x,y,z+6*i,36,3)
    box(trim,-203,267,480,140,111,194)
    box(deep,-203,287,480,151,7,205)
    for(let i=-4;i<=4;i++)box(rubber,-203,326,480+i*19,119,8,9)
  },true)
  surface(unit('Coolant outlet and thermostat',[-.34,.07,-.19]),({disk})=>{
    for(const [x,y,z] of (hybrid?[[-82,259,-148],[-90,-5,-122]]:[[-131,252,-113],[-127,-4,-178]])){
      disk(cast,x+16,y,z,21,44,'x')
      disk(silver,x,y,z,23,6,'x')
    }
  })
  for(const s of (hybrid?[1]:sides)){
    const port=hybrid?[408,-152,-7]:s===1?[461,-141,37]:[-254,-148,-102]
    const [x,y,z]=port
    surface(unit((s>0?'Rear':'Front')+' exhaust collector',[s*.46,-.16,-.04]),({disk,tube})=>{
      const k=hybrid?0:1
      for(const f of centers)tube(0x9c7760,18,[
        [s*(78+111*k),264-76*k,f],[s*(149+112*k),242-65*k,f],
        [s*(233+42*k),164-65*k,f*.76],[s>0?341:-253,45,z]])
      tube(iron,30,[[s>0?341:-253,45,z],[x,-52,z],[x,y,z]])
      disk(steel,x,y+6,z,38,13,0)
    })
  }

  // Transaxle. Shaft speeds illustrate power paths at a fixed demonstration
  // ratio. They are not a shift schedule or a vehicle speed simulation.
  if(hybrid){
    const [fx,fy,fz]=[243,-91,342]
    // Derive pitch radii from the existing axle positions. Compact tooth
    // patterns approximate the pitch circles, not the production tooth counts.
    const lockSpan=Math.hypot(118,37),motorSpan=Math.hypot(193-118,67+37)
    const highR=lockSpan/(1+crvRatio.high),lowR=lockSpan/(1+crvRatio.low)
    const tractionR=motorSpan/(1+crvRatio.motor)
    const finalPinion=Math.hypot(fx-118,fy+37)/(1+crvRatio.final)
    const out=joint(gearset('Front differential and output stubs',[.294,-.467,.32]),fx,fy,fz)
    surface(out,({disk,gear,circle})=>{
      disk(iron,0,0,-160,19,620)
      disk(cast,0,0,0,52,86)
      gear(steel,0,finalPinion*crvRatio.final,71,21)
      for(const s of sides){
        circle(silver,0,0,s*40,39,10,10,12,10)
        disk(steel,0,0,-160+s*295,27,30)
      }
    })
    moving.push(({drive})=>{out.rotation.z=drive/crvRatio.motor/crvRatio.final})
    const housing=gearset('Two-motor transaxle case',[.15,.22,.66],true)
    surface(housing,({disk,box,circle,sleeve})=>{
      disk(cast,fx,fy,fz,119,137)
      for(const sign of sides){
        sleeve(steel,fx,fy,fz+sign*71,120,105,9)
        sleeve(iron,fx,fy,fz+sign*75,56,23,16)
        sleeve(steel,fx,fy,fz+sign*81,38,22,11)
        for(let i=0;i<12;i++){
          const a=i*TAU/12
          disk(iron,fx+112*cos(a),fy+112*sin(a),fz+sign*79,6,10,'z',6)
        }
      }
      circle(steel,fx,fy,fz,119,8,6,119,24)
      circle(steel,fx,fy,fz+71,81,51,7,7,12)
      sleeve(cast,0,0,383,95,69,6)
      sleeve(steel,0,0,384,49,22,11)
      circle(silver,0,0,388,83,8,8,11,12)
      disk(iron,fx,fy,fz-134,32,204)
      disk(steel,0,0,crankEnd+27,149,24)
      disk(cast,0,0,295,122,124)
      disk(iron,0,0,368,102,30)
      box(cast,114,-20,fz+15,164,127,136)
      for(let i=-3;i<=3;i++)box(steel,113,-88,fz+15+i*18,187,12,7)
      circle(silver,0,0,crankEnd+43,134,12,12,13,20)
      circle(steel,0,0,295,122,10,8,97,18)
    })
    // Steel separators run with the engine-side drum. The splined friction
    // discs follow their own gear and can coast independently when open.
    const clutch=(drum,z,r)=>{
      const friction=joint(drum,0,0,0),piston=joint(drum,0,0,z-9)
      surface(drum,({sleeve,circle})=>{
        for(let j=0;j<6;j+=2)sleeve(steel,0,0,z+j*5,r,29,4)
        circle(iron,0,0,z+13,r,6,10,36,12)
      })
      surface(friction,({sleeve,circle})=>{
        for(let j=1;j<6;j+=2)sleeve(copper,0,0,z+j*5,r-4,24,4)
        sleeve(iron,0,0,z+12,25,18,38)
        circle(steel,0,0,z+12,26,4,5,35,15)
      })
      surface(piston,({sleeve})=>sleeve(cast,0,0,0,r+3,18,9))
      return (angle,engaged)=>{
        friction.rotation.z=angle-drum.rotation.z
        piston.position.z=z-(engaged?6.5:10)
      }
    }
    const damper=gearset('Drive plate and torsional damper',[-.34,.12,.11])
    surface(damper,({circle,sleeve,disk,tube})=>{
      sleeve(cast,0,0,213,127,30,6)
      sleeve(steel,0,0,226,115,97,19)
      sleeve(iron,0,0,225,96,24,10)
      circle(silver,0,0,237,105,7,7,6,20)
      circle(steel,0,0,232,38,9,9,7,8)
      for(let i=0;i<4;i++){
        const a=i*PI/2
        tube(brass,2.6,Array.from({length:41},(_,j)=>{
          const t=a+(j-20)*.023,r=71+8*cos(j*PI/2)
          return [r*cos(t),r*sin(t),234+7*sin(j*PI/2)]
        }))
        disk(steel,84*cos(a+.74),84*sin(a+.74),233,9,13, 'z',8)
      }
    })
    const input=gearset('Engine input shaft and generator coupling',[-.22,-.13,.2])
    const lockHigh=gearset('High-speed lock-up clutch pack',[-.29,.11,.33])
    const lockLow=gearset('Low-speed lock-up clutch pack',[-.157,-.195,.524])
    const highPack=clutch(lockHigh,273,51)
    const lowPack=clutch(lockLow,332,47)
    surface(input,({disk})=>{
      disk(steel,0,0,319,17,212)
      disk(iron,0,0,382,30,18)
    })
    // Both reduction gears freewheel on the input with the clutches open.
    // Low and highway lock-up are mutually exclusive.
    const high=gearset('High lock-up driven gear',[-.09,-.324,-.04])
    const low=gearset('Low lock-up driven gear',[-.086,-.326,.256])
    const plate=joint(high,0,0,303)
    surface(high,({gear})=>gear(steel,253,highR,48))
    surface(low,({gear})=>gear(brass,314,lowR,22))
    surface(plate,({sleeve,circle})=>{
      sleeve(brass,0,0,0,57,23,6)
      circle(steel,0,0,0,55,11,7,6,12)
    })
    const middle=joint(gearset('Parallel reduction shaft',[.097,-.081,.429]),118,-37)
    surface(middle,({gear,disk})=>{
      gear(brass,253,lockSpan-highR,34)
      gear(steel,314,lockSpan-lowR,31)
      gear(steel,342,finalPinion,16)
      gear(steel,380,motorSpan-tractionR,58)
      disk(cast,0,0,331,16,158)
    })
    moving.push(({theta,drive,phase})=>{
      damper.rotation.z=input.rotation.z=lockHigh.rotation.z=lockLow.rotation.z=theta
      middle.rotation.z=-drive/crvRatio.motor
      high.rotation.z=phase==='direct'?theta:-middle.rotation.z*crvRatio.high
      low.rotation.z=phase==='low'?theta:-middle.rotation.z*crvRatio.low
      highPack(high.rotation.z,phase==='direct')
      lowPack(low.rotation.z,phase==='low')
      plate.position.z=phase==='direct'?305:309
    })
    for(const traction of [false,true]){
      const name=traction?'Traction motor':'Generator'
      const x=traction?193:0,y=traction?67:0,r=traction?99:86
      const place=(suffix,offset,cover=false)=>joint(electric(name+' '+suffix,offset,cover),x,y,490)
      const shell=place('cooling jacket',[traction?.32:-.31,.1,.67],true)
      surface(shell,({disk,circle})=>{
        disk(cast,0,0,0,r,185)
        disk(steel,0,0,98,r+4,13)
        disk(iron,0,0,106,34,14)
        circle(silver,0,0,110,r-7,9,9,11,12)
        circle(steel,0,0,0,r,6,6,161,24)
      })
      const stator=place('stator and copper windings',[traction?.23:-.2,.17,.46])
      surface(stator,({sleeve,circle})=>{
        sleeve(iron,0,0,0,r-6,r-15,118)
        circle(copper,0,0,0,r-21,17,11,143,26)
        for(const s of sides)circle(0xf29347,0,0,s*72,r-20,16,15,11,26)
      })
      const resolver=place('resolver and shaft bearing',[traction?.29:-.29,-.05,.58])
      surface(resolver,({sleeve,circle,box})=>{
        sleeve(steel,0,0,82,46,35,16)
        sleeve(iron,0,0,82,24,16,16)
        circle(brass,0,0,82,29,9,6,12,15)
        sleeve(copper,0,0,92,53,25,4)
        circle(steel,0,0,95,43,9,10,4,12)
        box(trim,0,56,88,31,21,14)
      })
      const rotor=place('rotor',[traction?.1:-.12,-.14,.29])
      surface(rotor,({disk,circle,gear})=>{
        disk(steel,0,0,-25,15,202)
        disk(cast,0,0,0,r-32,124)
        for(const s of sides){
          circle(s<0?blue:red,0,0,0,r-34,6,22,119,6,s*PI/12)
          circle(iron,0,0,s*63,r-46,13,22,5,12)
        }
        if(traction)gear(steel,-110,tractionR,26)
      })
      moving.push(({theta,drive})=>{rotor.rotation.z=traction?drive:theta})
    }
    surface(electric('Power control unit and cooling fins',[0,.56,.24],true),({box,disk})=>{
      box(cast,123,268,446,350,101,231)
      box(iron,123,319,446,357,7,237)
      box(steel,123,326,446,358,10,239)
      for(let i=-7;i<=7;i++)box(cast,123+i*21,335,446,8,8,216)
      for(const s of sides)for(const t of sides)disk(silver,123+s*168,336,446+t*108,6,9,0,6)
      box(trim,295,248,488,27,54,92)
      box(orange,314,248,488,19,41,72)
    })
    surface(electric('Inverter bridge and three-phase leads',[.13,.34,.15]),({box,tube,disk})=>{
      box(0x216459,123,263,446,315,9,193)
      for(const x of [0,193]){
        for(let i=-1;i<=1;i++){
          const z=482+i*26
          box(trim,x+40,284,z,60,31,21)
          box(copper,x,294,z,38,8,13)
          tube(orange,8,[[x,291,z],[x-14,202,z],[x,180,z],[x,x?149:78,z]])
          disk(silver,x,302,z,5,8,0,6)
        }
        for(let j=0;j<3;j++)disk(iron,x+j*34,286,385,14,36,0)
      }
    })
  }else{
    gearStart=moving.length
    uaAutomatic({surface,make:(system,name,offset,housing)=>unit(name,offset,housing,system),
      moving,crankEnd,output:[225,-61,323],camry:true,low:profile?.tier==='Low'})
  }
  function move(seconds,spread=0,phase='powered',combustion,operation){
    const running=combustion??(!hybrid || (phase!=='ev' && phase!=='regen' && phase!=='brakes'))
    const theta=running||(!hybrid&&operation?.overrun)?seconds*TAU:0
    const drive=hybrid?seconds*TAU*crvMotorRate(phase):camryDrive(seconds,operation?.key)??seconds*TAU*.54*.46
    const state={theta,drive,spread,running,phase,operation}
    const held=!hybrid&&operation?.key==='idle'?{...state,theta:0,crank:theta}:null
    for(let i=0;i<moving.length;i++)moving[i](held&&i>=gearStart?held:state)
  }
  move(0)
  return move
}
