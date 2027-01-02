import * as T from 'three'
import {mechanicalViewer} from './mechanicalViewer.js'
import {performanceMotor} from './performanceMotor.js'
import {performanceChassis} from './performanceChassis.js'
import {prepareShell} from './packedShell.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function loadGtr(studio,id,config,cabin,loadBody){
  return mechanicalViewer(studio,{id,loadBody,
    motor:args=>performanceMotor({...args,id,config}),
    chassis:args=>performanceChassis({...args,id,config}),
    cabin:args=>cabin({...args,id,config}),
    chapters:['all','engine','boost','air','gearbox','drive','suspension','brakes','exhaust']})
}
const labels={
  nose:['Front bumper and grille',[-1.73,.23,0]],rear:['Rear bumper',[1.71,.24,0]],
  hood:['Hood',[-.89,1.02,0]],lid:['Trunk lid',[1.23,.98,0]],
  cowl:['Windshield wipers',[-.72,.85,0]],screen:['Windshield',[-.53,1.45,0]],
  wing:['Rear wing',[1.51,1.68,0]],backlight:['Rear glass',[.69,1.44,0]],
  roof:['Roof and quarter panels',[0,1.94,0]]
}
for(const s of [1,-1]){
  const side=s>0?'L':'R',name=s>0?'Left ':'Right '
  for(const [k,n,x,y,z] of [
    ['door','front door',-.2,.17,1.67],['pane','front door glass',-.27,1.05,1.8],
    ['head','headlight',-1.41,.55,1.06],['tail','rear lamp',1.49,.67,1.15],
    ['quarter','quarter glass',.83,1.36,1.27],['front','front fender',-.81,.16,1.19],
    ['arch','rear overfender',.93,.26,1.19],['sill','side skirt',0,-.34,1.35]
  ])labels[k+side]=[name+n,[x,y,z*s]]
}
function fittings(group,key,id,m){
  const early=id==='r34'
  function box(size,xyz,mat,r=.008){
    const mesh=new T.Mesh(r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size),m[mat])
    mesh.position.set(...xyz)
    mesh.name=group.name
    group.add(mesh)
    return mesh
  }
  if(key==='roof')group.userData.cabinCover='roof'
  if(key==='wing')group.userData.door='hatch'
  if(/^(door|pane)/.test(key)){
    const s=key.endsWith('L')?1:-1
    Object.assign(group.userData,{door:'front',doorSide:s,cabinCover:s>0?'left':'right'})
    if(key.startsWith('door')){
      group.userData.doorHinge=new T.Vector3(early?-.705:-.586,.56,s*(early?.773:.832))
      group.userData.doorAngle=.93
    }else if(!early)group.userData.glassDrop=.012
  }
  if(key==='lid'){
    group.userData.doorHinge=new T.Vector3(early?1.507:1.573,early?.96:.975,0)
    group.userData.doorAngle=Math.PI/3
  }
  if(key==='hood'){
    group.userData.doorHinge=new T.Vector3(early?-.814:-.755,early?.894:.892,0)
    group.userData.doorAngle=early?-.846:-1.02
  }
  if(key==='nose'&&!early){
    for(const [y,h,w,x] of [[.565,.119,.81,-2.204],[.27,.15,.705,-2.155]]){
      box([.016,h,w],[x,y,0],'rubber')
      for(let n=-2;n<=2;n++)box([.01,.004,w],[x-.012,y+n*h/5,0],'grille',0)
    }
  }
}

// Closed inboard arcs block the view through the empty donor wheelhouses.
// Each liner clears its rotating wheel and leaves the axle centre open.
function wheelHouses(part,early,material){
  const axle=early?1.3325:1.39,hub=early?.3266:.355
  for(const sign of [-1,1])for(const side of [-1,1]){
    const name=(sign<0?'Front':'Rear')+(side>0?' left':' right')+' wheelhouse liner'
    const group=part(name,'body',[sign*.47,.32,side*.89])
    const pos=[],idx=[],inner=early?.544:.645,outer=early?.817:.907
    const radius=hub+(early?.031:.022)
    for(let i=0;i<=32;i++){
      const theta=-.26+i*(Math.PI+.52)/32
      for(const [r,z] of [[radius,outer],[radius,inner],[.143,inner]])
        pos.push(sign*axle+Math.cos(theta)*r,hub+Math.sin(theta)*r,z*side)
      if(i)for(let k=i*3-3;k<i*3-1;k++)idx.push(k,k+1,k+3,k+3,k+1,k+4)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const liner=new T.Mesh(geo,material)
    liner.name=name
    group.add(liner)
  }
}

export function prepareGtr(id,options,details){
  return prepareShell(id,options,labels,(part,panels,m)=>{
    wheelHouses(part,id==='r34',m.rubber)
    for(const [key,group] of panels)fittings(group,key,id,m)
    for(const installDetail of details)installDetail(part,panels)
  })
}
