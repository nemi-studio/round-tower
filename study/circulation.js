// Round two: direct flights between existing gallery levels. Y is up.
// Endpoint Y is the walking surface, rather than the old tread-centre datum.
export const radialPoint=(bay,y,r=39.1,x=0)=>{
 const a=bay*Math.PI/9;return[Math.sin(a)*r+Math.cos(a)*x,y,Math.cos(a)*r-Math.sin(a)*x];
};
export const REVISED_FLIGHTS=[
 {id:1,from:radialPoint(14,-27.2,39.1,-3.3),to:radialPoint(6,29.8),width:5.4,steps:150,bays:[14,6],levels:[-1,2],primary:true},
 {id:2,from:radialPoint(10,29.8),to:radialPoint(4,48.8,40.3),width:4.5,steps:84,bays:[10,4],levels:[2,3],primary:false},
 {id:3,from:radialPoint(13,-46.2),to:radialPoint(3,-27.2),width:7.3,steps:96,bays:[13,3],levels:[-2,-1],primary:false},
 {id:4,from:radialPoint(13,10.8),to:radialPoint(9,29.8,39.1,-1),width:4.6,steps:64,bays:[13,9],levels:[1,2],primary:true}
];
export const LANDINGS=REVISED_FLIGHTS.flatMap(f=>['from','to'].map((end,i)=>({
 id:`S${f.id}/${end}`,flight:f.id,end,bay:f.bays[i],level:f.levels[i],y:f[end][1],
 // One bay wide: a permanent concentric gallery extension, bearing on its piers.
 innerRadius:f.id===4?36.6:37.6,outerRadius:47.5,halfAngle:Math.PI/18,
 innerChordWidth:2*(f.id===4?36.6:37.6)*Math.sin(Math.PI/18),outerChordWidth:2*47.5*Math.sin(Math.PI/18),galleryArchWidth:11.9,radialDepth:f.id===4?10.9:9.9,thickness:2.05,flightWidth:f.width,
 position:f[end]
})));

export const GALLERY_DOORS=new Set(['-1/14','2/6','1/13','2/9']);
