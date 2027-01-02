import {BufferGeometry,Float32BufferAttribute} from 'three'
import {Y,Z,circle} from './castings.js'

// GT3 Evo cooling pack, fitted in metres to the lower return of the donor bonnet.
// The carbon outlet stays on the chassis when the bonnet is lifted.
// Reference: https://51gt3.com/en/cardb/details/mercedes-amg-amg-gt3-evo-gt3-2021
const carbon=0x20252b,black=0x101419,alloy=0x88939c
function outlet(duct){
  // Half section from the curved nose to the shallow rear lip.
  const half=[[-1.86,.68,0],[-1.85,.679,.123],[-1.828,.676,.19],
    [-1.79,.671,.231],[-1.737,.663,.251],[-1.679,.655,.25],
    [-1.609,.644,.238],[-1.563,.638,.221],[-1.534,.633,.196],
    [-1.52,.631,.16],[-1.519,.631,0]]
  const rim=half.concat(half.slice(1,-1).reverse().map(([x,y,z])=>[x,y,-z]))
  const rings=[[1.055,-.012],[1.025,0],[.97,0],[.94,-.009],[.89,null],[.95,null]]
  const vertices=[],indices=[],n=rim.length
  rings.forEach(([scale,dy],i)=>{
    rim.forEach(([x,y,z],j)=>{
      vertices.push(-1.69+(x+1.69)*scale,dy===null ? .564 : y+dy,z*scale)
      const a=i*n+j,b=i*n+(j+1)%n,c=(a+n)%(n*rings.length),d=(b+n)%(n*rings.length)
      indices.push(a,b,c,b,d,c)
    })
  })
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  duct.put(geo,carbon)
}

export function cooling({item,motor,low}){
  const core=item('Radiator and pressure cap','cooling',[-.425,.146,0])
  const air=item('Air conditioning condenser','cooling',[-.535,-.086,0])
  const hoses=item('Coolant supply and return hoses','cooling',[-.142,.158,-.307])
  const guard=item('Fan shroud and motor mounts','cooling',[-.19,.232,0])
  const duct=item('Carbon radiator outlet duct','cooling',[-.41,.47,0])
  outlet(duct)
  core.box(0x343b42,[-1.69,.542,0],[.366,.036,.516])
  air.box(0x343b42,[-2.012,.328,0],[.015,.313,1.033])
  const rows=low?24:44
  for(let i=0;i<rows;i++){
    const t=(i+.5)/rows-.5
    core.box(alloy,[-1.69+.366*t,.562,0],[.17/rows,.004,.516])
    air.box(0x515961,[-2.023,.328+.29*t,0],[.006,.005,.98])
  }
  for(const s of [-1,1]){
    core.box(carbon,[-1.69,.542,s*.274],[.368,.048,.035],.006)
    core.box(black,[-1.69+s*.182,.542,0],[.009,.046,.518])
    const start=[-1.57,.54,s*.29],end=motor.coolant[s>0?0:1]
    hoses.path(black,[start,[-1.544,.54,s*.338],[-1.429,end[1],s*.321],end],.015,16,8)
    hoses.disk(alloy,start,Z,.019,.018)
  }
  core.disk(black,[-1.8,.574,.274],Y,.022,.017,16)
  core.disk(alloy,[-1.8,.584,.274],Y,.017,.005,16)
  const pivot=[-1.717,.58,.1]
  const fan=item('Electric cooling fan','cooling',[-.293,-.187,.261],{pivot,dir:Y,speed:9})
  fan.userData.radiatorFan=true
  fan.userData.fanAxis='y'
  const point=(a,r,y)=>[pivot[0]+r*Math.cos(a),y,pivot[2]+r*Math.sin(a)]
  fan.disk(black,pivot,Y,.029,.022,20)
  circle(9,a=>fan.bar(carbon,point(a,.022,.58),point(a+.34,.089,.58),.009,.017))
  guard.lathe(black,pivot,Y,[[.096,-.016],[.102,-.016],[.102,.018],[.096,.018],[.096,-.016]],32)
  guard.disk(black,[-1.717,.599,.1],Y,.031,.012,20)
  for(const r of [.048,.067,.085])guard.lathe(carbon,pivot,Y,[[r,.014],[r+.003,.014],[r+.003,.018],[r,.018],[r,.014]],32)
  circle(low?8:12,a=>guard.rod(black,point(a,.027,.599),point(a,.099,.596),.0025))
  guard.box(black,[-1.601,.569,0],[.01,.009,.406])
  guard.box(black,[-1.609,.569,.1],[.018,.009,.012])
}
