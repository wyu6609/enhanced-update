import {Vector3} from 'three'

// The cylinder starts at the fixed socket. Only the visible shaft length
// changes. Both meshes use +Y as their axis, the shaft is one unit long.
const up=new Vector3(0,1,0)
export function panelStay(barrel,shaft,base,tip,tubeLength){
  const anchor=new Vector3(...tip),dir=new Vector3()
  barrel.position.fromArray(base)
  return matrix=>{
    dir.copy(anchor).applyMatrix4(matrix).sub(barrel.position)
    shaft.scale.y=dir.length()-tubeLength
    dir.normalize()
    barrel.quaternion.setFromUnitVectors(up,dir)
    shaft.quaternion.copy(barrel.quaternion)
    shaft.position.copy(barrel.position).addScaledVector(dir,tubeLength)
    barrel.updateMatrix()
    shaft.updateMatrix()
  }
}
