import {BufferGeometry,Float32BufferAttribute,MeshStandardMaterial} from 'three'
import {Casting,X,Y,Z,rot,add} from './castings.js'

// 2017 US GT-R Premium 2+2. Controls follow Nissan's instrument-panel
// overview (quick reference, p. 2) and dark upholstery with contrast piping.
// https://owners.nissanusa.com/content/techpub/ManualsAndGuides/GTR/2017/2017-GTR-quick-reference-guide.pdf
// Static instruments illustrate the layout, not live driving telemetry.
const black=0x101317, shell=0x202328, hide=0x31353b, rubber=0x191b20
const edge=0x555c62, alloy=0x969fa6, silver=0xc2c8ca, white=0xe1e7eb
const leather=0x292d33, insert=0x363940, welt=0xec7135, red=0xc22824
const lcd=0x111e2b, cyan=0x529bc1
const sides=[-1,1], driver=.392
const tau=Math.PI*2

// Superellipse sections give each cushion a tapered front edge, shoulder
// contour and waist. Keep the seam shared around each closed section.
function trim(c,color,sections,n){
  const xyz=[],indices=[]
  const curve=u=>Math.sign(u)*Math.pow(Math.abs(u),.61)
  for(const [x,y,z,depth,width] of sections){
    for(let i=0;i<n;i++){
      const a=tau*i/n
      xyz.push(x+depth*curve(Math.cos(a)),y,z+width*curve(Math.sin(a)))
    }
  }
  const last=(sections.length-1)*n
  for(let j=0;j<last;j+=n)for(let i=0;i<n;i++){
    const a=j+i,b=j+(i+1)%n
    indices.push(a,a+n,b,b,a+n,b+n)
  }
  for(let i=1;i<n-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i)
  const shape=new BufferGeometry()
  shape.setAttribute('position',new Float32BufferAttribute(xyz,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  c.put(shape,color)
}

function sportSeat(c,z,n){
  for(const s of sides){
    const rail=z+s*.172
    c.box(black,[.099,.295,rail],[.497,.028,.041],.005)
    c.box(edge,[.108,.319,rail],[.388,.026,.034],.004)
    for(const x of [-.12,.317])c.disk(alloy,[x,.312,rail],Y,.008,.011,6)
    c.disk(shell,[.308,.416,z+s*.226],Z,.045,.017,16)
    c.disk(edge,[.308,.416,z+s*.235],Z,.024,.009,14)
  }
  trim(c,shell,[[.114,.325,z,.187,.194],[.103,.344,z,.239,.224],[.101,.385,z,.247,.229],[.099,.397,z,.226,.214]],n)
  trim(c,insert,[[.083,.37,z,.215,.153],[.076,.404,z,.222,.165],[.069,.431,z,.22,.158],[.063,.441,z,.198,.144]],n)
  trim(c,shell,[[.296,.38,z,.065,.18],[.312,.451,z,.071,.225],[.345,.697,z,.061,.209],
    [.383,.864,z,.058,.219],[.399,.947,z,.048,.15],[.398,.965,z,.039,.105]],n)
  trim(c,insert,[[.272,.407,z,.041,.14],[.256,.504,z,.045,.16],[.284,.681,z,.045,.153],
    [.32,.819,z,.052,.14],[.344,.876,z,.049,.106]],n)
  for(const s of sides){
    const f=d=>z+s*d
    trim(c,leather,[[.093,.374,f(.179),.212,.046],[.083,.411,f(.18),.234,.059],
      [.09,.464,f(.183),.201,.054],[.134,.504,f(.18),.138,.034],[.15,.512,f(.18),.117,.016]],n)
    trim(c,leather,[[.25,.426,f(.174),.049,.044],[.218,.521,f(.183),.105,.059],
      [.225,.642,f(.18),.103,.056],[.263,.76,f(.173),.084,.059],
      [.308,.853,f(.157),.085,.073],[.357,.922,f(.138),.055,.045],[.372,.945,f(.117),.032,.031]],n)
    c.path(welt,[[.12,.503,f(.185)],[.113,.55,f(.182)],[.131,.66,f(.18)],[.183,.767,f(.17)],[.23,.864,f(.158)],[.328,.933,f(.129)]],.002,16,5)
    c.disk(alloy,[.396,.958,f(.061)],Y,.008,.11,10)
  }
  trim(c,leather,[[.393,.971,z,.041,.095],[.396,.989,z,.068,.115],[.414,1.104,z,.067,.111],[.419,1.129,z,.043,.079]],n)
  for(let k=0;k<5;k++){
    const y=.535+k*.057,x=.212+.009*k+.0017*k*k
    c.path(insert,[[x+.008,y,z-.111],[x,y-.011,z],[x+.008,y,z+.111]],.003,6,5)
  }
  const latch=z-Math.sign(z)*.244
  c.box(rubber,[.222,.433,latch],[.038,.095,.025],.006)
  c.box(red,[.222,.482,latch],[.028,.01,.019],.002)
}

function rearSeat(c,z,n){
  trim(c,shell,[[.775,.373,z,.14,.17],[.781,.435,z,.208,.224],[.794,.487,z,.216,.211],[.815,.506,z,.194,.187]],n)
  trim(c,insert,[[.742,.482,z,.169,.148],[.743,.516,z,.169,.149],[.739,.53,z,.141,.136]],n)
  trim(c,shell,[[.926,.45,z,.076,.226],[.956,.592,z,.089,.243],[1.039,.864,z,.064,.209],[1.063,.908,z,.056,.178]],n)
  trim(c,insert,[[.856,.487,z,.053,.155],[.881,.624,z,.064,.166],[.974,.843,z,.058,.143],[.994,.862,z,.039,.12]],n)
  for(const s of sides)trim(c,leather,[[.77,.496,z+s*.17,.173,.046],[.794,.544,z+s*.172,.146,.043],
    [.862,.587,z+s*.179,.083,.045],[.949,.789,z+s*.169,.064,.04],[.984,.847,z+s*.159,.046,.024]],n)
  trim(c,leather,[[1.036,.853,z,.051,.122],[1.052,.934,z,.078,.132],[1.065,.974,z,.041,.108]],n)
}

// Driver sees the +X face of the panel. Central tach, left speedometer,
// gear window and paired auxiliary dials share the hooded binnacle.
function gauges(c,low){
  const x=-.482
  c.box(black,[x-.053,.743,driver],[.116,.176,.385],.042)
  c.path(shell,[[x-.044,.744,.19],[x-.043,.827,.234],[x-.038,.849,.378],
    [x-.043,.833,.54],[x-.044,.737,.594]],.019,24,9)
  for(const [z,y,r,angle] of [[driver,.757,.066,-2.14],[driver+.112,.747,.048,-2.36],
    [driver-.108,.76,.026,.63],[driver-.091,.711,.023,-.51],[driver-.149,.721,.021,.16]]){
    c.disk(alloy,[x+.007,y,z],X,r+.004,.015,low?24:40)
    c.disk(black,[x+.016,y,z],X,r,.006,low?24:40)
    const count=r>.04?40:12
    for(let i=0;i<=count;i++){
      const a=-2.34+i*4.68/count
      const p=(d)=>[x+.02,y+Math.cos(a)*r*d,z-Math.sin(a)*r*d]
      c.rod(i>count*.8?red:white,p(i%4?.856:.741),p(.961),i%4?.00055:.001,.00065,5)
    }
    c.rod(red,[x+.022,y,z],[x+.022,y+Math.cos(angle)*r*.817,z-Math.sin(angle)*r*.817],.0019,.00085,6)
    c.disk(alloy,[x+.023,y,z],X,r*.106,.006,12)
  }
  c.box(lcd,[x+.021,.73,driver],[.005,.018,.05],.002)
  for(let i=0;i<7;i++)c.box(white,[x+.024,.73,driver-.018+i*.006],[.001,.008,.003])
}

function dash(c){
  trim(c,shell,[[-.688,.492,0,.109,.648],[-.676,.582,0,.155,.724],[-.676,.749,0,.176,.748],
    [-.668,.803,0,.17,.723],[-.669,.827,0,.152,.664]],24)
  c.box(hide,[-.545,.603,-.388],[.083,.172,.46],.021)
  c.box(black,[-.497,.65,-.363],[.014,.023,.104],.006)
  c.path(alloy,[[-.543,.685,-.696],[-.501,.692,-.549],[-.486,.696,-.306],[-.484,.699,-.13]],.0055,15,7)
  c.path(edge,[[-.596,.81,-.675],[-.541,.816,-.53],[-.517,.814,-.31],[-.506,.81,-.127]],.002,15,5)
  for(const s of sides){
    const z=s*.646, y=.724
    c.disk(alloy,[-.544,y,z],X,.055,.065,26)
    c.disk(black,[-.51,y,z],X,.048,.01,26)
    c.disk(edge,[-.5,y,z],X,.015,.012,12)
    for(let j=0;j<10;j++){
      const a=tau*j/10
      c.rod(edge,[-.5,y,z],[-.505,y+.047*Math.cos(a),z+.047*Math.sin(a)],.002,.002,5)
    }
  }
}

function centreStack(c){
  c.box(hide,[-.465,.646,0],[.155,.379,.292],.028)
  c.box(alloy,[-.398,.744,0],[.034,.162,.277],.014)
  c.box(black,[-.379,.744,0],[.015,.151,.266],.007)
  c.box(lcd,[-.37,.745,0],[.007,.103,.178],.003)
  // Three meter traces, small status strip and colour bars on the 8-inch MFD.
  c.box(edge,[-.365,.785,0],[.002,.003,.169])
  for(const z of [-.055,0,.055]){
    c.disk(edge,[-.365,.746,z],X,.024,.003,22)
    c.disk(black,[-.363,.746,z],X,.021,.003,22)
    for(let i=0;i<13;i++){
      const a=i*.36-2.18
      c.disk(i>10?red:cyan,[-.36,.746+.019*Math.cos(a),z-.019*Math.sin(a)],X,.0016,.002,5)
    }
    c.rod(white,[-.359,.746,z],[-.359,.757,z+.01],.001,.00065,5)
    c.box(cyan,[-.364,.711,z],[.003,.003,.039])
  }
  c.box(black,[-.375,.611,0],[.034,.083,.245],.012)
  for(const s of sides){
    for(let j=0;j<3;j++)c.box(hide,[-.367,.745+j*.018,s*.112],[.012,.015,.033],.002)
    for(const [x,y,z,r] of [[-.363,.706,.112,.015],[-.349,.539,.078,.021]]){
      c.disk(alloy,[x,y,z*s],X,r,.024,16)
      c.disk(rubber,[x+.013,y,z*s],X,r*.82,.007,16)
      c.disk(white,[x+.017,y+r*.63,z*s],X,.0016,.002,6)
    }
    for(let i=0;i<5;i++)c.box(edge,[-.357,.585+.013*i,s*.06],[.009,.004,.107])
    for(let i=0;i<3;i++)c.box(hide,[-.356,.611,s*(.031+i*.031)],[.011,.056,.003])
    c.box(silver,[-.349,.611,s*.06],[.01,.008,.029],.002)
  }
  c.box(edge,[-.366,.538,0],[.033,.065,.226],.009)
  for(let i=-2;i<=2;i++)c.box(black,[-.346,.535,i*.021],[.015,.023,.019],.003)
  for(const z of [-.062,0,.062]){
    c.box(black,[-.353,.482,z],[.038,.036,.044],.006)
    c.box(alloy,[-.333,.482,z],[.012,.011,.036],.002)
    c.box(red,[-.333,.494,z],[.004,.003,.014])
  }
}

function steering(c,low){
  const p=[-.241,.696,driver],q=rot(Z,.286)
  const at=(x,y,z)=>[p[0]+x*Math.cos(.286)-y*Math.sin(.286),p[1]+x*Math.sin(.286)+y*Math.cos(.286),p[2]+z]
  const axis=[Math.cos(.286),Math.sin(.286),0]
  c.rod(black,[-.525,.616,driver],p,.046,.036,18)
  c.lathe(black,p,axis,Array.from({length:13},(_,i)=>[.168+.016*Math.cos(i*tau/12),.019*Math.sin(i*tau/12)]),low?36:60)
  c.disk(hide,p,axis,.068,.062,32)
  c.disk(rubber,at(.032,0,0),axis,.062,.011,32)
  for(const s of sides){
    c.bar(hide,at(0,-.003,s*.04),at(0,.012,s*.161),.032,.039)
    c.rod(alloy,at(.014,-.026,s*.045),at(.014,-.015,s*.157),.005,.004,9)
    c.box(black,at(.017,0,s*.105),[.021,.04,.083],.008,q)
    for(let j=-1;j<=1;j++)c.box(edge,at(.03,.002,s*(.106+.022*j)),[.007,.017,.017],.003,q)
    c.box(alloy,at(-.055,.014,s*.115),[.013,.119,.026],.005,q)
    c.rod(edge,at(-.055,.004,s*.115),at(-.06,0,0),.008,.009,10)
    c.rod(rubber,at(-.117,0,0),at(-.117,.039,s*.178),.009,.013,12)
    c.rod(alloy,at(.004,-.047,s*.037),at(0,-.161,s*.012),.016,.01,12)
  }
  c.disk(edge,at(.04,0,0),axis,.031,.007,24)
  c.box(silver,at(.045,.008,0),[.004,.009,.039],.001,q)
  c.box(red,at(.045,-.009,0),[.004,.012,.027],.001,q)
}

function consoleTrim(c){
  trim(c,black,[[.133,.253,0,.592,.175],[.126,.399,0,.568,.167],[.129,.46,0,.548,.143],[.143,.483,0,.522,.124]],18)
  c.box(edge,[-.124,.485,0],[.443,.022,.236],.009)
  c.box(rubber,[-.124,.498,0],[.429,.011,.21],.005)
  c.disk(alloy,[-.284,.509,.074],Y,.023,.012,20)
  c.disk(red,[-.284,.517,.074],Y,.018,.008,20)
  c.box(black,[-.189,.507,.024],[.165,.012,.091],.005)
  c.rod(alloy,[-.201,.5,.026],[-.184,.59,.026],.023,.013,16)
  c.box(rubber,[-.182,.608,.026],[.065,.076,.046],.018,rot(Z,-.22))
  c.box(alloy,[-.18,.643,.026],[.05,.009,.028],.003,rot(Z,-.22))
  for(let i=0;i<4;i++)c.box(i===0?red:white,[-.237+i*.024,.51,-.048],[.009,.002,.006])
  c.disk(alloy,[-.042,.514,0],Y,.036,.025,22)
  c.disk(black,[-.042,.53,0],Y,.029,.011,22)
  for(const s of sides)c.box(edge,[-.042,.51,s*.065],[.069,.012,.027],.005)
  c.box(shell,[.238,.506,0],[.298,.07,.23],.027)
  for(const s of sides)c.box(edge,[.236,.541,s*.081],[.246,.003,.002])
  c.rod(black,[.117,.413,.127],[-.116,.528,.12],.019,.016,16)
  c.disk(silver,[-.116,.528,.12],X,.011,.012)
}

function footwell(c){
  c.box(black,[-.728,.377,driver],[.074,.252,.45],.016,rot(Z,-.137))
  c.rod(edge,[-.912,.461,.399],[-.486,.623,driver],.017,.028)
  for(const [z,w,h] of [[.27,.044,.121],[.414,.094,.069],[.561,.062,.137]]){
    c.rod(edge,[-.664,.541,z],[-.597,.372,z],.012)
    c.box(alloy,[-.58,.364,z],[.021,h,w],.008,rot(Z,.23))
    for(let i=-2;i<=2;i++)c.box(black,[-.568,.368,z+w*i*.173],[.006,h*.83,.004],.001,rot(Z,.23))
  }
}

export function r35Cabin({part,profile}){
  const low=profile?.tier==='Low',n=low?12:20
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.09})
  const panel=new MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.24})
  function build(name,offset,create,finish=material){
    const group=part(name,'cab',offset)
    const c=new Casting()
    create(c)
    c.bake(group,finish).name=name
    return group
  }
  build('Cabin carpet and transmission tunnel',[0,-.282,0],c=>{
    c.box(rubber,[-.116,.261,0],[1.38,.028,1.51],.011)
    c.box(rubber,[-.765,.434,0],[.082,.344,1.437],.025,rot(Z,-.138))
    c.box(black,[.809,.333,0],[.512,.087,1.271],.031)
    c.box(hide,[.831,.494,0],[.569,.256,.231],.036)
    c.box(shell,[1.122,.622,0],[.14,.539,1.174],.038,rot(Z,-.154))
    c.box(hide,[1.346,.851,0],[.407,.037,1.286],.015)
    for(const s of sides){
      c.box(black,[-.348,.281,s*driver],[.446,.009,.425],.004)
      c.disk(black,[1.323,.874,s*.382],Y,.088,.013,24)
      c.disk(edge,[1.323,.881,s*.382],Y,.063,.003,24)
    }
  })
  for(const s of sides){
    const label=s>0?'Left ':'Right '
    build(label+'front sport seat and adjustable head restraint',[.077,.475,s*.374],c=>sportSeat(c,s*driver,n))
    build(label+'rear bucket seat',[.34,.339,s*.363],c=>rearSeat(c,s*.344,n))
    const cover=build(label+'quarter panel and seat belt guide',[.319,.214,s*.561],c=>{
      const z=s*.681
      c.box(hide,[.789,.583,z],[.651,.464,.089],.043)
      c.box(shell,[.792,.815,z],[.59,.061,.117],.029)
      c.box(black,[.592,.741,z-s*.052],[.09,.119,.018],.008)
      c.bar(rubber,[.522,.779,z-s*.062],[.339,.303,z-s*.037],.036,.007)
      c.disk(alloy,[.524,.779,z-s*.067],Z,.021,.012)
    })
    cover.userData.cabinCover=s>0?'left':'right'
  }
  const upper=build('Contoured headliner, sun visors and rear-view mirror',[.143,.683,0],c=>{
    // The donor roof crowns at the centreline and narrows at the screen.
    const xyz=[],triangles=[]
    for(let row=0;row<=8;row++)for(let col=0;col<=12;col++){
      const u=row/8,v=(col-6)/6
      const x=-.186+1.075*u+(.181-.223*u)*v*v
      const y=1.287-.212*(u-.433)**2-.061*v*v
      xyz.push(x,y,.563*v)
      if(row&&col){
        const i=row*13+col
        triangles.push(i-14,i-1,i,i-14,i,i-13)
      }
    }
    const fabric=new BufferGeometry()
    fabric.setAttribute('position',new Float32BufferAttribute(xyz,3))
    fabric.setIndex(triangles)
    fabric.computeVertexNormals()
    c.put(fabric,shell)
    for(const s of sides){
      c.box(hide,[-.004,1.213,s*.336],[.14,.022,.329],.01,rot(Z,.12))
      c.box(edge,[.004,1.201,s*.34],[.084,.009,.175],.004,rot(Z,.12))
      c.path(black,[[0,1.19,s*.552],[.243,1.22,s*.559],[.64,1.21,s*.559],[.856,1.152,s*.562]],.014)
      c.box(white,[-.081,1.219,s*.039],[.052,.011,.045],.004)
    }
    c.box(hide,[-.077,1.243,0],[.142,.04,.165],.015)
    c.rod(black,[-.126,1.239,0],[-.185,1.151,0],.011)
    c.box(black,[-.185,1.14,0],[.035,.065,.22],.015)
    c.box(alloy,[-.165,1.14,0],[.006,.052,.203],.002)
  })
  upper.userData.cabinCover='roof'
  build('Dashboard and outer air vents',[-.201,.373,.065],dash)
  build('Cockpit instruments and central tachometer',[-.143,.499,.235],c=>gauges(c,low),panel)
  build('8-inch display, climate controls and setup switches',[-.175,.462,-.24],centreStack,panel)
  build('Steering wheel, shift paddles and stalks',[-.063,.374,.453],c=>steering(c,low),panel)
  build('Console, selector and display command dial',[.055,.371,-.182],consoleTrim,panel)
  build('Brake and accelerator pedals',[-.149,.16,.257],footwell,panel)
}
