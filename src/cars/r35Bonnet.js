import {fitBay} from './r34Bonnet.js'

// The supplied Liberty Walk vent has a deep return below the radiator cap.
// Reform only that lower duct. The lip, outer skin and wheel arch remain fixed.
function clearRadiator(hood){
  for(const mesh of hood.children){
    if(!mesh.isMesh||!mesh.material.userData.bodyPaint)continue
    const geo=mesh.geometry,pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=Math.abs(pos.getZ(i))
      if(y>=.752||x<=-2.075||x>=-1.735||z>=.476)continue
      const blend=Math.max(0,Math.min(1,(x+2.075)/.05,(-1.735-x)/.076,(.476-z)/.09))
      pos.setY(i,y+blend*blend*(3-2*blend)*(.752-y)*.765)
    }
    pos.needsUpdate=true
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
  }
}

// The central air outlet is recessed. Keep its inlet clear and follow the
// stepped wings of the bonnet instead of projecting a flat cover across it.
const height=[.7,.712,.727,.754,.782,.806,.831,.863,.908,.927]
const profile={
  pivot:[-.755,.892,.644],front:[-2.133,.598],back:[-.71,.826],
  catchX:-2.059,catchY:.684,stayX:-2.082,stayY:.683,
  crown(x,z){
    if(x< -2)return .744
    const u=Math.max(0,Math.min(8.99,10*(x+1.9))),i=Math.floor(u)
    const outer=z>.552&&x> -1.555
    if(outer)return .844+(x+1.55)*.11-(z-.552)*.295
    return height[i]+(height[i+1]-height[i])*(u-i)-.006-z*z*.112
  },
  ribs:[
    [-1.754,0,-1.754,.356,.017,.011],[-1.746,.34,-1.542,.438,.017,.011],
    [-1.539,.438,-1.128,.468,.021],[-1.128,.468,-1.108,0,.021],
    [-1.695,.327,-1.442,0,.018,.011],[-1.442,0,-1.142,.388,.017],
    [-1.448,.595,-1.048,.606,.019,.012],
    [-1.447,.595,-1.447,.435,.012,.01],[-1.138,.6,-1.138,.453,.012,.01],
  ],
  rails:[
    [-2.067,.485,.631,.394,.622],[-1.971,.553,.67,.43,.648],
    [-1.858,.627,.694,.495,.646],[-1.751,.658,.714,.516,.647],
    [-1.623,.705,.737,.523,.661],[-1.504,.743,.752,.583,.69],
    [-1.392,.76,.766,.595,.698],[-1.286,.753,.773,.584,.707],
    [-1.186,.744,.786,.578,.732],[-1.061,.742,.806,.592,.731],
    [-.9,.742,.837,.604,.775],[-.747,.741,.844,.592,.775]
  ],
  header:[[-.52,-1.95,.623],[-.412,-2.048,.65],[-.35,-2.049,.677],
    [.35,-2.049,.677],[.412,-2.048,.65],[.52,-1.95,.623]],
  lip:[[-.697,-.844,.845],[-.571,-.898,.85],[-.392,-.931,.858],
    [0,-.969,.863],[.392,-.931,.858],[.571,-.898,.85],[.697,-.844,.845]]
}

export function r35Bonnet(part,groups){
  const hood=groups.get('hood')
  clearRadiator(hood)
  fitBay(part,hood,profile)
}
