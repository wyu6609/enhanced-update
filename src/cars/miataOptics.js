import {BufferAttribute,BufferGeometry,Mesh} from 'three'
import {material} from './bodyKit.js'

// Cross-section offsets follow the swept rear lens, in metres. The smoked
// recess stays dark when the red light guide is switched on.
export function rearOptics(group,side){
  const layers=[
    [material('Optic surround',0x201920,.29,.25),[[.064,-.006],[.064,.002],[.059,.005],[.043,.005],[.043,0],[0,0]]],
    [material('Ruby LED ring',0xd40819,.24,.14,0x390103),[[.058,.005],[.056,.009],[.052,.011],[.048,.009],[.046,.005]]],
    [material('Faceted reflector',0x5c4146,.73,.17),[[.040,.005],[.038,.009],[.036,.008],[.032,.004],[.021,.002],[.014,.003]]],
    [material('Garnet bulb',0xe31725,.32,.105,0x470001),[[.022,.003],[.02,.009],[.015,.014],[.008,.016],[0,.017]]],
    [material('Clear optic',0xe3eef8,.16,.055,0,.095),[[.061,.005],[.055,.012],[.03,.019],[0,.022]]],
  ]
  // Slim upper light pipe follows the return around the quarter panel.
  const blade=new BufferGeometry(),points=[],indices=[]
  const stations=[[.488,1.844,.753],[.52,1.823,.76],[.55,1.8,.762],
    [.58,1.779,.762],[.61,1.747,.757],[.637,1.708,.748],[.659,1.674,.739]]
  for(const [z,x,y] of stations){
    const k=points.length/3
    points.push(x,y,side*z,x+.004,y-.011,side*z)
    if(k)indices.push(k-2,k-1,k,k,k-1,k+1)
  }
  blade.setAttribute('position',new BufferAttribute(new Float32Array(points),3))
  blade.setIndex(indices)
  blade.computeVertexNormals()
  group.add(new Mesh(blade,layers[1][0]))
  for(const [finish,profile] of layers){
    const points=[],indices=[],n=40
    for(const [radius,depth] of profile){
      for(let i=0;i<n;i++){
        const angle=i*2*Math.PI/n,u=radius*Math.cos(angle),v=radius*Math.sin(angle)
        const x=1.863-.265*u-2.13*u*u-.116*v-1.84*v*v
        const k=points.length/3,next=k+(i===n-1?1-n:1)
        points.push(x+depth,.721+v,side*(.432+u))
        if(k>=n)indices.push(k-n,next-n,k,k,next-n,next)
      }
    }
    const geo=new BufferGeometry()
    geo.setAttribute('position',new BufferAttribute(new Float32Array(points),3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    group.add(new Mesh(geo,finish))
  }
}
