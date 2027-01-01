// Breakable timber and stucco buildings with open stairwells.
const Districts=(()=>{
 const ids=new Set([0,2,3,6,7,11,13,15,20,21]),buildings=[],spots=[],clusters=[],chunks=new Set(),broken=new Set();
 const small=[];
 const selected=i=>ids.has(i);
 function build(){
  for(let i=frontierStart;i<POI.length;i++)ids.add(i);
  const T=THREE,box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10),gem=new T.OctahedronGeometry(.5);
  const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.82});
  // A single solid triangular prism keeps the gable free of overlapping courses.
  const gable=new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([
   -.5,-.5,.5, .5,-.5,.5, 0,.5,.5, -.5,-.5,-.5, .5,-.5,-.5, 0,.5,-.5
  ],3));
  gable.setIndex([0,1,2, 4,3,5, 3,4,1,3,1,0, 3,0,2,3,2,5, 1,4,5,1,5,2]);
  const gableFlat=gable.toNonIndexed();gableFlat.computeVertexNormals();
  const wedge=gable.clone();wedge.attributes.position.setX(2,.5);wedge.attributes.position.setX(5,.5);
  const wedgeFlat=wedge.toNonIndexed();wedgeFlat.computeVertexNormals();
  const palettes=[
   [0xffcc77,0x872f26,0x12648a,0xffedc6],
   [0x57d3c2,0x10416a,0xd83d36,0xffefc4],
   [0xff9476,0x683058,0x393377,0xffedb7],
   [0xc4a3ed,0x533072,0x293b71,0xffdfa1]
  ];
  const tmp=new T.Object3D();
  for(const id of [...ids,...small]){
   if(typeof Crossroads!=="undefined"&&typeof id==="number"&&Crossroads.replaces(id-frontierStart))continue;
   const compact=typeof id==='object';
   const poi=compact?id:POI[id],batch=new Map(),root=new T.Group(),cluster={root,x:poi.x,z:poi.z,models:[]};sc.add(root);clusters.push(cluster);
   function chunk(bounds,hp=85,floor=null){
    const [a,b,c,d,lo,hi]=bounds, ch={parts:[],floor,cols:[]};
    const col=[a,b,c,d,new T.Object3D(),hp,hp,lo,hi,'wood'];col.chunk=ch;ch.cols.push(col);BOX.push(col);chunks.add(ch);
    if(floor)PLAT.push(floor);return ch
   }
   // Extra collision shapes share the owning part's health, destruction and restoration.
   function attach(ch,x,y,z,w,h,d){
    const hp=ch.cols[0][6],q=[x-w/2,x+w/2,z-d/2,z+d/2,null,hp,hp,y-h/2,y+h/2,'wood'];
    q.chunk=ch;ch.cols.push(q);BOX.push(q);return q
   }
   function put(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,ch=null){
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    if(!batch.has(geo))batch.set(geo,[]);
    batch.get(geo).push({matrix:tmp.matrix.clone(),color:new T.Color(color),ch})
   }
   const b=(color,x,y,z,w,h,d,ch=null,rx=0,ry=0,rz=0)=>put(box,color,x,y,z,w,h,d,rx,ry,rz,ch);
   function wallbox(color,x,y,z,w,h,d,ch){b(color,x,y,z,w,h,d,ch)}
   function house(x,z,w,d,levels,style){
    if(!compact&&(style===1||style===3)&&levels<4)levels++;
    const hall=!compact&&style!==2&&levels>1;
    const y=Math.max(H(x,z),H(x-w/2,z-d/2),H(x+w/2,z+d/2))+.15;
    const [stucco,trim,roof,cream]=compact?[0xffe0ac,0x744637,id.color,0xffefba]:palettes[style],wood=0x855334,dark=0x513725,glass=0x497d9b,stone=0x88817a;
    const accent=[0xe33c34,0x078698,0xce2463,0x1d6197][style];
    const W=w/2,D=d/2,F=5.15,stairX=x+W-1.6;
    const aisle=x-.085*w,edge=stairX-1.3,voidL=aisle-3.85,voidR=aisle+3.85;
    const model={x,z,y,w,d,levels,style,stairX,root,hall,stucco,cream,roof,trim};buildings.push(model);cluster.models.push(model);
    const bottom=Math.min(H(x-W,z-D),H(x+W,z+D),y)-2;
    BOX.push([x-W-.07,x+W+.07,z-D-.07,z+D+.07,null,0,0,bottom,y-.32,'stone']);
    // The foundation ends below the floor slab to prevent coplanar faces.
    b(stone,x,(y-.32+bottom)/2,z,w+.14,y-.32-bottom,d+.14);
    // Floor tiles share edges and have a single visible top surface.
    for(let n=0;n<=levels;n++){
     const fy=y+n*F;
     function slab(a,e,c,g){
      if(e-a<.01||g-c<.01)return;
      const fl=[a,e,c,g,fy],ch=chunk([a,e,c,g,fy-.28,fy],70,fl);
      put(n===levels?box:TownKit.walls[3],n===levels?roof:wood,(a+e)/2,fy-.14,(c+g)/2,e-a,.28,g-c,0,0,0,ch);
      return ch
     }
     if(n===0||n===levels)slab(x-W,x+W,z-D,z+D);
     else{
      if(hall&&n===1){
       // The upper gallery surrounds two actual openings with a central footbridge.
       const back=z-2.46,front=z+2.46;
       const a=slab(x-W,edge,z-D,back),b1=slab(x-W,edge,front,z+D);
       const l=slab(x-W,voidL,back,front),r=slab(voidR,edge,back,front);
       const link=slab(aisle-1.13,aisle+1.13,back,front);
       function rail(ch,u,v,width,alongZ){
        const hw=alongZ?.11:width,hd=alongZ?width:.11;
        attach(ch,u,fy+.49,v,hw,.98,hd);
        b(trim,u,fy+.93,v,hw,.13,hd,ch);
        b(cream,u,fy+.99,v,hw+.027,.045,hd+.027,ch);
        for(let j=0;j<=4;j++){
         const shift=(j/4-.5)*(width-.12);
         b(trim,u+(alongZ?0:shift),fy+.45,v+(alongZ?shift:0),.083,.91,.083,ch)
        }
       }
       for(const sign of [-1,1]){
        rail(link,aisle+sign*1.09,z,4.92,true);
        rail(sign<0?l:r,aisle+sign*3.9,z,4.92,true);
        rail(a,aisle+sign*2.49,back-.05,2.73,false);
        rail(b1,aisle+sign*2.49,front+.05,2.73,false);
        b(cream,aisle+sign*1.12,fy-.17,z,.12,.30,4.92,link);
        put(gem,0xffd782,aisle+sign*.86,fy-.55,z,.39,.55,.39,0,0,0,link)
       }
      }else slab(x-W,edge,z-D,z+D);
      slab(stairX-1.3,x+W,z-D,z-D+1.55);
      slab(stairX-1.3,x+W,z+D-1.55,z+D)
     }
     b(trim,x,fy-.18,z+D+.06,w+.24,.22,.18);
     b(trim,x,fy-.18,z-D-.06,w+.24,.22,.18);
     for(const side of [-1,1])b(trim,x+side*(W+.06),fy-.18,z,.18,.22,d)
    }
    for(let n=0;n<levels;n++){
     const fy=y+n*F;
     function facade(axis,side,count,span){
      for(let j=0;j<count;j++){
       const along=-span/2+(j+.5)*span/count,sz=span/count;
       // Open corner galleries give the ground floor a walk-through porch.
       const gallerySide=style===2?1:-1;
       const gallery=(n===0&&(style===0||style===2||style===3))||(n>0&&style===2);
       if(gallery&&((n===0&&axis===0&&side===1&&j===(gallerySide===1?count-1:0))||(axis===1&&side===gallerySide&&j===count-1))){
        if(axis===0){
         const px=x+gallerySide*(W-.24),pz=z+D-.24,ch=chunk([px-.23,px+.23,pz-.23,pz+.23,fy,fy+F-.28],65);
         b(trim,px,fy+(F-.28)/2,pz,.46,F-.28,.46,ch);
         b(cream,px,fy+.23,pz,.62,.46,.62,ch);
         b(cream,px,fy+F-.55,pz,.60,.28,.60,ch);
        }
        continue
       }
       if(n>0&&style===2&&axis===0&&side===1&&j===count-1){
        const px=x+W-.24,pz=z+D-.24,ch=chunk([px-.23,px+.23,pz-.23,pz+.23,fy,fy+F-.28],65);
        b(trim,px,fy+(F-.28)/2,pz,.46,F-.28,.46,ch);
        b(cream,px,fy+.23,pz,.62,.46,.62,ch)
       }
       const door=axis===0&&side===1&&j===Math.floor(count/2);
       const inset=axis===0&&side===1&&n>0&&((style%2===1&&j===0)||(style===2&&j===count-1))?2.15:0;
       if(inset){
        const rx=style===2?x+W-sz:x-W+sz,rz=z+D-inset/2-.15;
        const ret=chunk([rx-.15,rx+.15,rz-inset/2,rz+inset/2,fy,fy+F-.28],70);
        b(stucco,rx,fy+(F-.28)/2,rz,.30,F-.28,inset,ret);
        b(trim,rx,fy+F-.45,rz,.36,.16,inset,ret);
       }
       const xx=axis===0?x+along:x+side*(W-.15);
       const zz=axis===0?z+side*(D-.15)-inset:z+along;
       const storefront=style%2===1&&n===0&&axis===0&&side===1;
       const width=door?(storefront?2.15:1.85):Math.min(storefront?3.65:2.85,sz-.85);
       const low=door?0:storefront?.40:1.02,high=door?3.55:storefront?4.12:3.72;
       // One collision chunk includes the wall, frame and its decorative pieces.
       const bw=axis===0?sz:.30,bd=axis===0?.30:sz;
       const ch={parts:[],cols:[],floor:null};chunks.add(ch);
       function collider(u,v,ww,hh,dd){
        const cx=axis===0?xx+u:xx,cz=axis===0?zz:zz+u;
        const hx=(axis===0?ww:dd)/2,hz=(axis===0?dd:ww)/2;
        const col=[cx-hx,cx+hx,cz-hz,cz+hz,new T.Object3D(),48,48,fy+v-hh/2,fy+v+hh/2,'wood'];
        col.chunk=ch;ch.cols.push(col);BOX.push(col)
       }
       function panel(col,u,v,dep,ww,hh,dd){
        put(col===stucco?TownKit.walls[style]:box,col,axis===0?xx+u:xx+side*dep,fy+v,axis===0?zz+side*dep:zz+u,
         axis===0?ww:dd,hh,axis===0?dd:ww,0,0,0,ch)
       }
       if(low){panel(stucco,0,low/2,0,sz,low,.30);collider(0,low/2,sz,low,.30)}
       // Stop below the next slab's top surface.
       panel(stucco,0,(high+F-.28)/2,0,sz,F-.28-high,.30);collider(0,(high+F-.28)/2,sz,F-.28-high,.30);
       const pier=(sz-width)/2;
       for(const s of [-1,1]){panel(stucco,s*(width+pier)/2,(low+high)/2,0,pier,high-low,.30);collider(s*(width+pier)/2,(low+high)/2,pier,high-low,.30)}
       for(const s of [-1,1])panel(cream,s*(width/2+.07),(low+high)/2,.19,.14,high-low+.15,.16);
       panel(cream,0,high+.055,.2,width+.29,.15,.22);
       if(!door){
        TownKit.windowAt(put,xx,fy+(low+high)/2,zz,width,high-low,axis,ch);
        panel(cream,0,low-.05,.21,width+.3,.16,.52);

        if((j+n+style)%2===0)for(const s of [-1,1])panel(trim,s*(width/2+.29),(low+high)/2,.228,.28,high-low,.116);
        if(axis===0&&side===1&&j===0){
         // Projecting bay with a sill, cap and inset glazing.
         panel(trim,0,low-.13,.44,width+.42,.20,.86);

         for(const sign of [-1,1])panel(cream,sign*width*.43,(low+high)/2,.76,.11,high-low,.15);
         panel(cream,0,high+.13,.45,width+.48,.19,.94);
        }else if((j+n+style)%3===0){
         panel(trim,0,high+.18,.39,width+.36,.15,.72)
        }
        if(axis===0&&side===1&&style%2===0&&(j+style)%2===1){
         for(const sign of [-1,1]){
          panel(trim,sign*(width/2+.34),(low+high)/2,.24,.38,high-low,.13);
          for(let k=1;k<5;k++)panel(cream,sign*(width/2+.34),low+k*(high-low)/5,.32,.27,.035,.055)
         }
        }
       }
       // Cornices and flower boxes belong to the breakable wall, not the glass.
       if(!door&&n>0&&axis===0&&!inset){
        const depth=j===0&&side===1?.95:.44;
        panel(trim,0,.72,depth,width*.91,.39,.45);
        panel(cream,0,.88,depth,width*.96,.09,.52);
        for(let pot=-1;pot<=1;pot++){
         const tx=xx+pot*width*.28,tz=zz+side*(depth+.045);
         put(gem,pot?0x238453:0x54b838,tx,fy+1.04,tz,.91,.63,.69,0,.12,.2*pot,ch);
         put(gem,pot===0?0xffb116:0xff3d76,tx+.1,fy+1.31,tz+.08*side,.32,.32,.34,0,.1,.58,ch)
        }
       }
       if(door&&!n)for(const s of [-1,1]){
        panel(dark,s*(width*.5+.38),2.64,.27,.35,.77,.32);
        panel(0xffb51c,s*(width*.5+.38),2.64,.47,.24,.49,.21)
       }
       // Raised battens make the plaster and timber façades readable at a distance.
       panel(trim,0,F-.23,.18,sz,.13,.13);
       if(style%2===0&&!door)panel(trim,0,.18,.23,sz-.08,.18,.12)
      }
     }
     facade(0,1,3,w);facade(0,-1,3,w);facade(1,1,3,d-.6);facade(1,-1,3,d-.6);
     if(n<levels-1){
      const start=z+D-1.55,end=z-D+1.55,steps=20,run=(start-end)/steps;
      for(let j=0;j<steps;j++){
       const sy=fy+(j+1)*F/steps,sz=start-(j+.5)*run;
       b(wood,stairX,sy-F/40,sz,2.4,F/20,run);
       const step=[stairX-1.2,stairX+1.2,sz-run/2,sz+run/2];
       PLAT.push([...step,sy]);BOX.push(Object.assign([...step,null,0,0,sy-F/steps,sy,'wood'],{stair:true}))
      }
      for(let j=0;j<=5;j++){
       const t=j/5;put(cyl,dark,stairX-1.16,fy+F*t+.49,start+(end-start)*t,.075,.98,.075)
      }
     }
     if(n>0&&style===2){
      const rx=x+W-.12,front=z+D-.12,extent=w/3;
      b(trim,rx,fy+.96,front-(d-.6)/3/2,.12,.12,(d-.6)/3);
      b(trim,x+W-extent/2,fy+.96,front,extent,.12,.12);
      for(let k=0;k<=6;k++){
       b(trim,rx,fy+.48,front-(d-.6)/3*k/6,.075,.96,.075);
       b(trim,x+W-extent*k/6,fy+.48,front,.075,.96,.075)
      }
     }
     if(n>0){
      const bz=z+D+1.12,bw=w*(style%2?.78:.53),bx=x+(style===2?W*.22:style===1?-W*.12:0);
      const fl=[bx-bw/2,bx+bw/2,bz-1.1,bz+1.1,fy];
      const ch=chunk([fl[0],fl[1],fl[2],fl[3],fy-.24,fy],60,fl);
      b(wood,bx,fy-.12,bz,bw,.24,2.2,ch);
      attach(ch,bx,fy+.51,bz+1.03,bw,1.02,.12);
      b(trim,bx,fy+.96,bz+1.03,bw,.12,.12,ch);
      for(let j=0;j<=Math.ceil(bw/.7);j++){
       const xx=bx-bw/2+bw*j/Math.ceil(bw/.7);b(trim,xx,fy+.48,bz+1.03,.075,.96,.075,ch)
      }
     }
     // Loot positions leave the entry and stair lanes clear.
     const lootOffsets=compact?[[.02,-.28],[-.29,.25]]:hall&&n<=1?[[-.22,.32],[.03,-.31],[-.22,-.32]]:[[-.29,.23],[.03,-.28],[-.28,-.23]];
     for(const [u,v] of lootOffsets){
      const spot=[x+w*u,z+d*v,fy];spots.push(spot);STRUCTURE_CHEST_SPOTS.push(spot)
     }
     if(!hall||n!==1){
     const table=chunk([x-W+.14,x-W+1.46,z-.78,z+.78,fy,fy+.89],32);
     b(wood,x-W+.8,fy+.4,z,1.25,.8,1.5,table);
     b(cream,x-W+.8,fy+.83,z,1.32,.12,1.56,table);
     }
     // A double-height foyer or a separate reading room off the upper landing.
     if(hall&&n===0){
      for(const sign of [-1,1]){
       const u=aisle+sign*3.86;
       for(const v of [z-2.46,z+2.46]){
        const post=chunk([u-.19,u+.19,v-.19,v+.19,fy,fy+F-.28],54);
        b(trim,u,fy+2.42,v,.38,4.84,.38,post);
        b(cream,u,fy+.23,v,.52,.46,.52,post);b(cream,u,fy+4.57,v,.56,.52,.56,post)
       }
      }
      b(cream,aisle,fy+.029,z,4.15,.028,4.7);
      b(trim,aisle,fy+.046,z,3.87,.02,4.44);
      b(roof,aisle,fy+.063,z,3.65,.02,4.22);
      for(const a of [-1,1]){
       b(cream,aisle,fy+.082,z+1.68*a,3.31,.012,.08);
       b(cream,aisle+1.54*a,fy+.081,z,.08,.012,3.31)
      }
      b(cream,aisle,fy+.085,z,1.37,.02,1.37,null,0,.785);
      b(accent,aisle,fy+.101,z,.96,.017,.96,null,0,.785);
      put(cyl,dark,aisle,fy+F*1.59,z,.063,F*.76,.063);
      put(cyl,trim,aisle,fy+F*1.21,z,2.6,.17,2.6);
      for(let i=0;i<6;i++){
       const a=i*1.0472;
       put(gem,0xffc75a,aisle+Math.sin(a)*1.07,fy+F*1.21-.35,z+Math.cos(a)*1.07,.36,.75,.36)
      }
     }else if(n>1||!hall){
      const u=x-w*.13;
      for(const sign of [-1,1]){
       const v=z+sign*(D+1.55)/2,span=D-1.55;
       const ch=chunk([u-.11,u+.11,v-span/2,v+span/2,fy,fy+F-.28],48);
       put(TownKit.walls[(style+1)%4],cream,u,fy+2.435,v,.22,4.87,span,0,0,0,ch);
       b(trim,u,fy+.19,v,.27,.38,span,ch);
       b(trim,u,fy+2.44,z+sign*1.55,.31,4.87,.16,ch)
      }
      const header=chunk([u-.13,u+.13,z-1.5,z+1.5,fy+3.48,fy+4.87],32);
      b(trim,u,fy+4.175,z,.26,1.39,3,header);b(cream,u,fy+3.55,z,.32,.14,3,header)
     }
     if(!hall||n>=2){
     b(style%2?0x487586:0x9d5146,x-w*.12,fy+.045,z,3.05,.04,2.62);
     b(trim,x-w*.12,fy+.082,z,2.74,.025,2.31);
     const seat=chunk([x-w*.31-.52,x-w*.31+.52,z-d*.06-.9,z-d*.06+.9,fy,fy+.81],30);
     b(style%2?0x55848c:0xa96745,x-w*.31,fy+.40,z-d*.06,1.03,.75,1.8,seat);
     b(cream,x-w*.31-.38,fy+.75,z-d*.06,.20,.53,1.8,seat);
     put(cyl,dark,x,fy+F-.32,z,.09,.6,.09);
     put(gem,0xffc770,x,fy+F-.65,z,.43,.5,.43)
     }
    }
    // Two steep, individually breakable roof slopes and a raised ridge.
    const top=y+levels*F,rise=2.9,run=W+.55,angle=Math.atan2(rise,run),len=Math.hypot(run,rise);
    if(style===0){
    for(const side of [-1,1]){
     const xx=x+side*run/2,yy=top+rise/2;
     const ch=chunk([xx-run/2,xx+run/2,z-D-.5,z+D+.5,top-.1,top+rise],60);
     ch.cols[0].surface=u=>top+.13+rise*Math.max(0,1-Math.abs(u-x)/run);
     b(roof,xx,yy,z,len,.24,d+1.1,ch,0,0,-side*angle);
     for(let j=0;j<Math.ceil((d+1)/.76);j++){
      const zz=z-D-.4+j*.76;
      b(trim,xx,yy+.19,zz,len,.075,.06,ch,0,0,-side*angle)
     }
     b(cream,x+side*run,top-.04,z,.18,.25,d+1.18,ch);
     // Dormers sit above the sloped roof, with framed windows and a small cap.
     for(const zz of [z-D*.49,z+D*.43]){
      const dx=x+side*run*.62,dy=top+rise*.39;
      attach(ch,dx,dy+.61,zz,1.35,1.5,1.55);
      b(stucco,dx,dy+.57,zz,1.35,1.32,1.55,ch);
      b(glass,dx+side*.69,dy+.65,zz,.08,.88,1.09,ch);
      b(cream,dx+side*.75,dy+.65,zz,.10,.94,.075,ch);
      b(roof,dx,dy+1.28,zz,1.68,.18,1.92,ch);
     }
     if(side===1){
      attach(ch,x+run*.23,top+rise+.38,z-D*.64,.77,1.55,.86);
      b(stone,x+run*.23,top+rise+ .38,z-D*.64,.74,1.36,.83,ch);
      b(cream,x+run*.23,top+rise+1.08,z-D*.64,.92,.18,1.01,ch)
     }
    }
    b(trim,x,top+rise+.05,z,.27,.23,d+1.15);
    for(const end of [-1,1]){
     const ez=z+end*(D-.13),ch=chunk([x-W,x+W,ez-.13,ez+.13,top,top+rise],55);
     ch.cols[0].surface=u=>top+.12+rise*Math.max(0,1-Math.abs(u-x)/run);
     put(gableFlat,stucco,x,top+rise/2,ez,w,rise,.26,0,0,0,ch);
     b(trim,x,top+.06,z+end*(D+.06),w,.18,.20,ch);
     for(const side of [-1,1])
      b(cream,x+side*W/2,top+rise/2,z+end*(D+.08),len,.18,.18,ch,0,0,-side*angle);
     b(trim,x,top+rise*.4,z+end*(D+.08),.19,rise*.8,.18,ch)
    }
    }else if(style===2){
     // A single sloping roof covers the open corner terrace.
     const span=w+1.1,tilt=Math.atan2(rise,span),length=Math.hypot(span,rise);
     const ch=chunk([x-W-.55,x+W+.55,z-D-.55,z+D+.55,top-.15,top+rise+.2],60);
     ch.cols[0].surface=u=>top+.13+rise*Math.min(1,Math.max(0,(u-x)/span+.5));
     b(roof,x,top+rise/2,z,length,.24,d+1.1,ch,0,0,tilt);
     for(let k=0;k<Math.ceil((d+1)/.85);k++)
      b(trim,x,top+rise/2+.19,z-D-.4+k*.85,length,.075,.065,ch,0,0,tilt);
     for(const end of [-1,1]){
      put(wedgeFlat,stucco,x,top+rise/2,z+end*(D-.13),w,rise,.26,0,0,0,ch);
      b(cream,x,top+rise/2,z+end*(D+.08),length,.18,.18,ch,0,0,tilt)
     }
     b(stucco,x+W-.13,top+rise/2,z,.26,rise,d-.52,ch);
     b(cream,x+W+.45,top+rise,z,.18,.22,d+1.12,ch);
    }else{
     // Flat roof terraces, shaded seating and stepped parapets on the modern houses.
     const roofCh=chunk([x-W,x-W+.34,z-D,z+D,top,top+.845],80);
     attach(roofCh,x+W-.17,top+.42,z,.34,.84,d);
     for(const side of [-1,1]){
      attach(roofCh,x,top+.42,z+side*(D-.17),w-.68,.84,.34);
      b(stucco,x+side*(W-.17),top+.38,z,.34,.76,d,roofCh);
      b(cream,x+side*(W-.17),top+.78,z,.46,.13,d+.10,roofCh);
      b(stucco,x,top+.38,z+side*(D-.17),w-.68,.76,.34,roofCh);
      b(cream,x,top+.78,z+side*(D-.17),w-.82,.13,.46,roofCh);
     }
     const tx=x-W*.38,tz=z-D*.34;
     for(const sx of [-1,1])for(const sz of [-1,1])attach(roofCh,tx+sx*1.7,top+1.35,tz+sz*1.45,.16,2.7,.16);
     attach(roofCh,tx,top+2.74,tz,4,.16,3.4);
     attach(roofCh,x+W*.32,top+.38,z,2.6,.76,2.1);
     for(const sx of [-1,1])for(const sz of [-1,1])
      b(trim,tx+sx*1.7,top+1.35,tz+sz*1.45,.16,2.7,.16,roofCh);
     for(let k=0;k<9;k++)b(wood,tx-1.9+k*.475,top+2.74,tz,.20,.16,3.4,roofCh);
     b(trim,x+W*.32,top+.32,z,2.6,.64,2.1,roofCh);
     b(glass,x+W*.32,top+.70,z,2.3,.14,1.8,roofCh);
    }
    const porchZ=z+D+1.4;
    b(wood,x,y-.1,porchZ,w*.65,.22,2.8);
    PLAT.push([x-w*.325,x+w*.325,porchZ-1.4,porchZ+1.4,y+.01]);
    for(const side of [-1,1]){
     const px=x+side*w*.29,pz=porchZ+1.12,pillar=chunk([px-.15,px+.15,pz-.15,pz+.15,y,y+3.8],42);
     b(trim,px,y+1.9,pz,.23,3.8,.23,pillar);
     b(cream,px,y+.24,pz,.42,.48,.42,pillar);
     b(cream,px,y+3.47,pz,.46,.27,.46,pillar);
     b(trim,px-side*.41,y+3.19,pz,.15,1.12,.19,pillar,0,0,side*.785);
     b(trim,px,y+3.08,pz-.36,.15,1.04,.17,pillar,-.79)
    }
    BOX.push([x-w*.35,x+w*.35,porchZ-1.52,porchZ+1.52,null,0,0,y+3.68,y+3.97,'wood']);
    if(style%2===0){
     b(roof,x,y+3.85,porchZ,w*.70,.22,3.05,null,.08);
     b(trim,x,y+3.7,porchZ+1.46,w*.72,.2,.17);
     for(const side of [-1,1]){
      const px=x+side*w*.38,pz=porchZ;
      BOX.push([px-.51,px+.51,pz-.51,pz+.51,null,0,0,y,y+1.26,'stone']);
      b(trim,px,y+.20,pz,1.02,.40,1.02);
      put(gem,0x369c64,px,y+.83,pz,.94,1.12,.94);
      put(gem,0x69bd72,px+.25,y+.96,pz-.1,.52,.73,.52)
     }
    }else{
     b(roof,x,y+3.86,porchZ,w*.71,.26,3.18);
     b(cream,x,y+3.70,porchZ+1.5,w*.73,.19,.20);
     for(let k=0;k<9;k++)b(wood,x-w*.32+k*w*.08,y+3.65,porchZ,.12,.12,2.78);
     // Vertical sun screens break up the side elevations.
     const sx=x-W-.23,sz=z-D*.35;
     b(trim,sx,y+2.22,sz,.16,4.2,3.35);
     for(let k=0;k<7;k++)b(cream,sx-.13,y+2.22,sz-1.44+k*.48,.20,4.0,.11)
    }
    // Scalloped valance, with a flush pattern on the porch roof.
    const pitch=style%2?0:.08,bays=13,step=w*.699/bays;
    for(let i=0;i<bays;i++){
     const px=x+(i-6)*step,c=i%2?cream:accent;
     b(c,px,y+4.016,porchZ,step-.012,.047,3.09,null,pitch);
     b(c,px,y+3.69-pitch*1.6,porchZ+1.644,step-.011,.51,.105);
     b(c,px,y+3.404-pitch*1.6,porchZ+1.644,step*.78,.085,.101);
    }
    // Broad entrance steps meet the terrain and remain walkable.
    for(let k=0;k<5;k++){
     const ez=porchZ+1.4+(k+.5)*.48,sy=y-(k+1)*.23,base=H(x,ez)-.12;
     if(sy<=base+.05)break;
     b(stone,x,(sy+base)/2,ez,w*.36,sy-base,.48);
     const step=[x-w*.18,x+w*.18,ez-.24,ez+.24];
     PLAT.push([...step,sy]);BOX.push(Object.assign([...step,null,0,0,base,sy,'stone'],{stair:true}))
    }
   }
   if(compact)house(id.x,id.z,10.6,9.8,id.levels,0);
   else if(id===53||id===56||id===58||id===59){
    for(let j=0;j<4;j++)house(poi.x+(j%2?14:-14),poi.z+(j<2?-13:13),19,17,3+(j+id)%4,(j+id)%4)
   }else if(id>=frontierStart){
    for(let j=0;j<4;j++)house(poi.x+(j%2?12:-12),poi.z+(j<2?-12:12),15+(id+j)%3,13+(id+2*j)%5,2+((id+j)%5===0?1:0),(id+j)%4);
   }else for(let j=0;j<2;j++)house(poi.x+(j?11:-11),poi.z+(j?-3:2),15+(id+j)%3,13+(id+2*j)%6,2+((id*3+j*2)%4===0?1:0),(id+j)%4);
   for(const [geo,list] of batch){
    const mesh=new T.InstancedMesh(geo,TownKit.material(geo,material),list.length);
    list.forEach(({matrix,color,ch},i)=>{
     mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);
     if(ch)ch.parts.push([mesh,i])
    });
    mesh.castShadow=mesh.receiveShadow=geo!==TownKit.panes;mesh.stableFacade=true;InstanceBounds.register(mesh);root.add(mesh)
   }
  }
 }
 function shatter(col){
  if(!col?.pane||!col[5])return;
  const ch=col.chunk;col[5]=0;broken.add(ch);
  for(const part of ch.parts){
   const [mesh,i]=part;part[2]=new THREE.Matrix4();mesh.getMatrixAt(i,part[2]);
   mesh.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true
  }
  FrontierWorld.detachPane(col);PaneFX.hit(ch)
 }
 function damage(b,d,p,hv){
  if(b.pane){shatter(b);return}
  if(b[5]<=0)return;
  if(hv)addMat(b[9]||'wood',Math.max(2,Math.round(d*.22)));
  const hp=Math.max(0,b[5]-d);for(const col of b.chunk.cols)col[5]=hp;
  if(!hp){
   const zero=new THREE.Matrix4().makeScale(0,0,0);
   shatter(b.chunk.window);broken.add(b.chunk);
   for(const part of b.chunk.parts){const [mesh,i]=part;part[2]=new THREE.Matrix4();mesh.getMatrixAt(i,part[2]);mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true}
   if(b.chunk.floor){
    const tile=b.chunk.floor,k=PLAT.indexOf(tile);if(k>=0)removeFloor(k);
    if(typeof chests!=='undefined')for(const chest of chests){
     const v=chest.g.position;
     if(v.x<tile[0]||v.x>tile[1]||v.z<tile[2]||v.z>tile[3]||Math.abs(v.y-tile[4])>.45)continue;
     const ground=Hs(v.x,v.z,tile[4]);
     if(ground<tile[4]-.01){v.y=ground+Math.max(0,v.y-tile[4]);chest.g.updateMatrix();chest.g.updateMatrixWorld(true)}
    }
   }
   if(!b.carImpact)WorldAudio.play('wall_break',p,.8);burst(p.x,p.y,p.z,0xb68754,24)
  }else burst(p.x,p.y,p.z,0xc69c62,5)
 }
 function reset(){
  PaneFX.reset();for(const q of clusters)q.hold=0;
  for(const ch of chunks)for(const col of ch.cols)col[5]=col[6];
  for(const ch of broken){
   for(const [mesh,i,matrix] of ch.parts){mesh.setMatrixAt(i,matrix);mesh.instanceMatrix.needsUpdate=true}
   for(const col of ch.cols)BOX.push(col);
   if(ch.floor)PLAT.push(ch.floor)
  }
  if(broken.size)FrontierWorld.invalidate();broken.clear()
 }
 function tick(camera){
  const proxyRange=window.gameQuality?.()==="high"?3500:DrawRanges.buildings;
  const base=window.gameQuality?.()==='high'?195:56+51*DrawRanges.distance;
  const near=base*(1+.32*Math.max(0,Math.min(1,(55-camera.fov)/16))),now=performance.now();
  for(const q of clusters){
   let d=Infinity;
   for(const h of q.models){
    const dx=Math.max(0,Math.abs(camera.position.x-h.x)-h.w/2),dz=Math.max(0,Math.abs(camera.position.z-h.z)-h.d/2);
    d=Math.min(d,dx*dx+dz*dz)
   }
   if(typeof pl!=='undefined'&&pl.visible)d=Math.min(d,(pl.position.x-q.x)**2+(pl.position.z-q.z)**2);
   const close=d<(q.close?51:42)**2;
   if(q.close!==close){q.close=close;for(const m of q.root.children)m.frustumCulled=!close}
   // Promote immediately, demote only after leaving the outer band.
   // Brief camera recoil and ADS changes cannot swap both meshes every frame.
   if(d<near*near)q.hold=now+710;
   const full=d<(near+(q.root.visible?18:0))**2||q.root.visible&&now<q.hold;
   const proxy=!full&&d<(proxyRange+(q.lod?.visible?22:0))**2;
   // Build a distant representation only when it is actually needed.
   if(proxy&&!q.lod){
    // One batch for a block. Roof pitch, storeys and facade colours match the close mesh.
    const parts=[],o=new THREE.Object3D();
    for(const h of q.models){
     const {x,z,y,w,d,stucco,trim,roof,cream,levels,style}=h,H=5.15*levels,top=y+H;
     const box=(u,v,r,a,b,c,color,tilt=0)=>parts.push([x+u,v,z+r,a,b,c,color,tilt]);
     box(0,y+H/2,0,w,H,d,stucco);
     box(0,y-1.28,0,w+.16,2.64,d+.16,0x827973);
     if(style===0||style===2){
      const span=(w+1.1)/(style===0?2:1),len=Math.hypot(span,2.9),a=Math.atan2(2.9,span);
      if(style===0){
       for(const side of [-1,1])box(side*span/2,top+1.45,0,len,.32,d+1.1,roof,-side*a);
       box(0,top+2.94,0,.36,.31,d+1.19,trim);
       box(span*.23,top+3.1,-d*.32,.83,1.6,.92,trim)
      }else box(0,top+1.45,0,len,.34,d+1.1,roof,a);
      for(let i=0;i<7;i++){
       const ww=w*(1-i/7);
       box(style===0?0:(w-ww)/2,top+.207+i*.414,0,ww,.414,d-.045,stucco)
      }
     }else{
      box(0,top+.33,0,w+.48,.7,d+.48,cream);
      box(0,top+.755,0,w-.46,.11,d-.46,roof);
      box(-w*.23,top+1.3,-d*.22,w*.33,1.2,d*.32,trim)
     }
     box(0,top,0,w+.61,.36,d+.61,trim);
     box(0,y+3.82,d/2+1.43,w*.7,.36,3.14,roof);
     box(0,y+3.56,d/2+2.92,w*.71,.2,.14,cream);
     for(const side of [-1,1]){
      for(const edge of [-1,1])box(side*w/2,y+H/2,edge*d/2,.39,H,.39,cream);
      for(let j=0;j<levels;j++){
       const v=y+5.15*j;
       for(const k of [-1,0,1]){
        const door=j===0&&k===0;
        box(k*w*.314,v+(door?1.7:2.54),side*(d/2+.09),door?2.68:w*.152,door?3.4:2.18,.25,door?0x403046:0x346082);
        if(k)box(side*(w/2+.09),v+2.54,k*d*.268,.25,2.18,d*.224,0x386a89)
       }
       box(0,v+(j?1.38:3.6),side*(d/2+.61),w*.32,.27,1.45,j?cream:roof);
       if(j)box(0,v+1.98,side*(d/2+1.21),w*.32,.84,.17,trim)
      }
     }
    }
    const m=new THREE.InstancedMesh(boxProxy,matProxy,parts.length),c=new THREE.Color();
    parts.forEach(([x,y,z,w,h,d,color,rz],i)=>{
     o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=rz;o.updateMatrix();
     m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setHex(color))
    });
    m.stableFacade=true;InstanceBounds.register(m);sc.add(m);q.lod=m
   }
   q.root.visible=full;if(q.lod)q.lod.visible=proxy;
   for(const m of [q.root,q.lod]){if(!m)continue;if(m.visible){if(!m.parent)sc.add(m)}else if(m.parent)sc.remove(m)}
  }
 }
 const boxProxy=new THREE.BoxGeometry(),matProxy=new THREE.MeshLambertMaterial({color:0xffffff,depthWrite:true,side:THREE.DoubleSide});
 // Camera collision includes the floors, so the view stays in the current room.
 let arm=Infinity;
 function cameraAvoid(camera,target,dt=1/60){
  if(typeof pl!=='undefined'&&!pl.visible&&!(typeof Battle!=='undefined'&&Battle.watching))return;
  const dir=camera.position.clone().sub(target),len=dir.length();
  if(len<.01||len>35){arm=Infinity;return}
  dir.multiplyScalar(1/len);
  let stop=len,last;
  const steps=Math.ceil(len/4);
  for(let i=0;i<=steps;i++){
   const dist=i*len/steps,cell=FrontierWorld.boxNear(target.x+dir.x*dist,target.z+dir.z*dist);
   if(cell===last)continue;last=cell;
   for(const q of cell){
    if(q.inactive||(q.chunk&&q[5]<=0))continue;
    const hit=GameSpace.box(target,dir,q,stop);
    if(hit<stop)stop=hit
   }
  }
  const limit=stop<len?Math.max(.04,stop-.26):len;
  arm=arm>limit?limit:arm+(limit-arm)*(1-Math.exp(-dt*13));
  if(arm<len-.001)camera.position.copy(target).addScaledVector(dir,arm)
 }
 return {selected,reserve:(x,z,levels,color)=>small.push({x,z,levels,color}),build,tick,cameraAvoid,damage,shatter,reset,buildings,spots,register:ch=>chunks.add(ch)}
})();
