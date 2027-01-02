// Original vehicle ratings. The Liberty Walk shell changes exterior width,
// wheel offset and stance. Do not present these as measured modified-car data.
export const gtrSpecs = {
  r34: {
    name:'Nissan Skyline GT-R V-spec',market:'Japan · V-spec',body:'coupe',seats:4,drive:'AWD',fuel:'gas',
    engine:'2.6 L twin-turbo I6',engineCode:'RB26DETT',powerKW:206,torqueNm:392,
    transmission:'manual',speeds:6,transmissionCode:'Getrag',awdSystem:'ATTESA E-TS Pro',
    length:4600,width:1785,height:1360,wheelbaseMm:2665,frontTrack:1480,rearTrack:1490,
    frontTire:'245/40R18',rearTire:'245/40R18',cc:2568,bore:86,stroke:73.7,
    frontSuspension:'Multi-link',rearSuspension:'Multi-link',frontBrakes:'Brembo · 324 mm',rearBrakes:'Brembo · 300 mm',pistons:'4 / 2',
    ratios:['3.827','2.360','1.685','1.312','1.000','0.793'],
    sources:[
      'https://toyota.jp/ucar/catalog/brand-NISSAN/car-SKYLINE/199901/1501419/',
      'https://uk.nissannews.com/en-GB/releases/nissan-skyline-gt-r-technical-specifications?lang=en-GB',
      'https://www.nengun.com/oem/nissan/skyline-gt-r-bnr34/skyline-gt-r-midnight-purple-ii-january-1999-brochure',
    ],
  },
  r35: {
    name:'Nissan GT-R Premium',market:'U.S. Premium · factory specifications',body:'coupe',seats:4,drive:'AWD',fuel:'gas',
    engine:'3.8 L twin-turbo V6',engineCode:'VR38DETT',hp:565,torque:467,
    transmission:'dct',speeds:6,transmissionCode:'GR6',awdSystem:'ATTESA E-TS',rearTransaxle:true,
    length:4710,width:1895,height:1370,wheelbaseMm:2780,frontTrack:1590,rearTrack:1600,
    frontTire:'255/40R20',rearTire:'285/35R20',cc:3799,bore:95.5,stroke:88.4,
    frontSuspension:'Double wishbone',rearSuspension:'Multi-link',frontBrakes:'Brembo · 390 mm',rearBrakes:'Brembo · 380 mm',pistons:'6 / 4',
    ratios:['4.056','2.301','1.595','1.248','1.001','0.796'],
    sources:[
      'https://usa.nissannews.com/en-US/releases/us-2017-nissan-gt-r-press-kit',
      'https://www.nissanusa.com/content/dam/Nissan/us/manuals-and-guides/gtr/2017/2017-Nissan-GTR-owner-manual.pdf#page=361',
      'https://libertywalk.co.jp/bodykit/lb-works-nissan-gt-r-r35-type-2-2/',
    ],
  },
}
