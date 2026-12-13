/** Keep identifiers separate from each other, the frame and the dimension/legend strips.
 * Conservative Arial bounds include the white halo; displaced labels get a leader.
 * Geometry and exports use the same deterministic placement, without DOM measurements.
 */
export function placeRoofLabels(labels,{minX=45,maxX=695,minY=15,maxY=425}={}){
 const occupied=labels.filter(l=>l.key.startsWith('drain-')).map(l=>({left:l.point.x-12,right:l.point.x+12,top:l.point.y-12,bottom:l.point.y+12})),result=new Map();
 const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 for(const label of labels){
  const width=label.text.length*label.font*.72+8,height=label.font+10;
  const make=(x,y,anchor='start')=>{const left=x-(anchor==='end'?width-4:4);return {...label,x,y,anchor,box:{left,right:left+width,top:y-label.font-4,bottom:y+6}}};
  const {x,y}=label.point,candidates=[];
  for(const dy of [-12,24,-40,50,-68,78]){
   candidates.push(make(x+16,y+dy),make(x-16,y+dy,'end'));
  }
  const fits=l=>l.box.left>=minX&&l.box.right<=maxX&&l.box.top>=minY&&l.box.bottom<=maxY&&!occupied.some(b=>intersects(l.box,b));
  let placed=candidates.find(fits);
  if(!placed){
   const free=[];
   for(let yy=minY+label.font+4;yy<=maxY-6;yy+=height+4)for(let xx=minX+5;xx+width<=maxX-5;xx+=24){const l=make(xx,yy);if(fits(l))free.push(l);}
   free.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));placed=free[0];
  }
  // Ten short labels fit in this bounded frame; fail visibly instead of hiding a label.
  if(!placed)placed=make(minX+5,minY+label.font+4+result.size*28);
  placed.leader=Math.hypot(placed.x-x,placed.y-y)>22;
  occupied.push(placed.box);result.set(label.key,placed);
 }
 return result;
}
