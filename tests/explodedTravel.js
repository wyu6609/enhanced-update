import assert from 'node:assert/strict'

// Parts pack into their clearance positions at 75%, then fan out. Check
// exact endpoints, both stages of the path and repeatability when scrubbing.
export function assertExplodedTravel(car,draw,id){
  const halfway=new Map()
  for(const t of [.5,.75,.875,1,.5,0]){
    draw(t)
    for(const {name,group,spread,bounds} of car.assemblies){
      if(bounds.isEmpty())continue
      const actual=group.position
      const label=id+' '+name+' at '+t
      if(t===.5){
        if(halfway.has(group))assert.ok(halfway.get(group).distanceTo(actual)<1e-5,label)
        else halfway.set(group,actual.clone())
        const length=spread.to.length()
        assert.ok(actual.length()<=length+1e-5&&actual.length()>=length*.85,label)
        assert.ok(actual.clone().cross(spread.to).length()<1e-5&&actual.dot(spread.to)>=0,label)
      }else{
        const expected=t===0?spread.to.clone().setScalar(0):t===1?group.userData.explodeOffset:
          spread.to.clone().addScaledVector(spread.fan,t===.75?0:.5)
        assert.ok(actual.distanceTo(expected)<1e-5,label)
      }
    }
  }
}
