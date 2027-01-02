import {moveIslands,splitPanel} from './fleetFit.js'

// Some imports group full-length sills and window surrounds with a front door.
// Keep the fixed pieces in the shell, preserving the donor's exact closed fit.
// Use index connectivity at seams shared by separate panels (weld=false).
export function fitDoors(id,groups,materials){
  const shell=groups.get('shell')
  for(const side of ['L','R']){
    const front=groups.get('front'+side),rear=groups.get('rear'+side)
    const fix=(k,select,weld=true,from=front)=>{
      if(from&&materials.has(k))moveIslands(from,shell,materials.get(k),select,{weld})
    }
    switch(id){
      case 'gt3rs':
        fix(10,b=>b.max.x>.8)
        // The side graphic spans the door seam onto the rear quarter.
        const edge=(x,y)=>x-Math.min(.616,.45+.36*(y-.26))
        splitPanel(front,shell,materials.get(14),edge)
        splitPanel(front,shell,materials.get(13),(x,y)=>Math.max(.267+.012*x-y,edge(x,y)))
        break
      case 'm2':
        fix(2,b=>b.max.x>1&&b.min.y>.85,false)
        fix(18,b=>b.min.y<.22&&b.max.y<.32,false)
        break
      case 'fk8':
        fix(17,b=>b.max.x>.8&&(b.max.y<.46||b.min.y>1),false)
        fix(17,b=>b.min.y<.29&&b.max.y<.41,false,rear)
        fix(2,b=>b.max.y<.27,true,rear)
        for(const row of [front,rear])fix(19,b=>b.max.y<.24,true,row)
        break
      case 'rs7r':
        for(const row of [front,rear])fix(23,b=>b.max.y<.4&&b.min.y<.245,false,row)
        break
      case 'amggt3':
        // Chassis-mounted side exhaust and its fairing.
        // The front side vent extends forward of the hinge under the fender.
        fix(16,b=>b.max.y<.28||b.min.x<-.6)
        fix(25,b=>b.min.y<.2&&b.max.y<.52,false)
        break
      case 'zr1':
        // The outer quarter pane and the main glass share the same finish.
        moveIslands(groups.get('panefront'+side),groups.get('quarter'+side),materials.get(5),b=>b.min.x>.85)
        // The tapered rocker and intake are joined to the outer skin.
        for(const k of [0,2,9,12])splitPanel(front,shell,materials.get(k),
          (x,y)=>Math.max(.231-y,x-.852,x-.561-.93*(y-.231)))
        break
      case 'captiva':
        // Running board end caps and tread pads, and the fixed aperture liner.
        for(const row of [front,rear])fix(1,b=>b.max.y<.30||b.min.x< -1&&b.max.x>.6,true,row)
        break
    }
  }
}
