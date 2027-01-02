import assert from 'node:assert/strict'

// Whole-car X-ray keeps the cabin and running gear faint enough to see the
// powertrain, including through the motor and transmission cases.
export function assertPowertrainXray(car,id){
  let cabin=0,mechanism=0
  for(const {name,system,group,meshes} of car.assemblies){
    let opacity=null
    if(system==='body')opacity=.074
    else if(system==='cab')opacity=.041
    else if(group.userData.housing)opacity=.028
    else if(['wheels','frame','suspension','brakes','cooling'].includes(system))opacity=.041
    for(const {mesh,base} of meshes){
      if(!mesh.visible||mesh.name.endsWith(' charge')||mesh.name==='Energy pulse')continue
      const mat=mesh.material
      if(opacity!==null){
        assert.ok(group.visible&&mat.transparent&&!mat.depthWrite&&Math.abs(mat.opacity-opacity)<1e-12,id+' '+name)
        if(system==='cab')cabin++
      }else if(['gearbox','hybrid','drive','battery','cables'].includes(system)||
          (system==='engine'&&!/manifold|alternator|timing chains/i.test(name))){
        assert.ok(group.visible&&mat===base,id+' '+name)
        if(!mat.transparent&&mat.opacity===1)mechanism++
      }
    }
  }
  assert.ok(cabin>0&&mechanism>0,id+' needs a translucent cabin and solid powertrain')
}
