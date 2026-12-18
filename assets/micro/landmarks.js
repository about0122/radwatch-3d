// RADWATCH. Shared display layer for the WebGL and SVG maps. Never intercept input.
(() => {
  'use strict';
  const app = window.Radwatch, canvas = document.getElementById('miniatures');
  const ctx = canvas?.getContext('2d');
  if (!app || !ctx) return;
  // Source rectangles in original atlas coordinates. The WebP files are scaled at build time.
  const sheets = [
    ['wushantou',432,{wushantou:[0,0,432,288]}],
    ['taipei', 1024, {taipei:[231,6,792,1536]}],
    ['island', 1448, {
      tower:[44,21,340,379], train:[381,103,717,316], plant:[727,94,1070,303], harbor:[1091,72,1422,329],
      airport:[8,427,359,637], plane:[394,457,716,635], firs:[741,386,1068,669], temple:[1102,388,1432,676],
      lake:[24,776,352,1025], tree:[365,769,710,1026], ship:[732,772,1077,1003], reactor:[1091,792,1442,1012]
    }],
    ['towns', 1254, {
      queen:[16,22,289,312], science:[316,89,627,283], bridge:[630,80,939,288], ruins:[941,76,1253,280],
      opera:[2,378,313,594], buddha:[315,322,622,624], mountain:[624,366,940,598], fort:[941,325,1253,617],
      skyscraper:[30,626,276,936], lighthouse:[321,633,618,940], turtle:[621,718,941,859], gorge:[942,633,1253,942],
      rice:[1,986,313,1228], hearts:[315,1019,627,1211], kinmen:[634,955,936,1234], matsu:[940,969,1253,1229]
    }]
  ];
  const images=new Map(), originals=new Map();
  const sites=JSON.parse(document.getElementById('landmark-config').textContent);
  // Wushantou Reservoir (23°12′20.5″N 120°23′24.88″E), not the visitor entrance.
  const [lakeX,,lakeZ]=app.projectGeo(120.3902444,23.205694);
  const lakeLabel=document.getElementById('lakeLabel');
  const reservoir={kind:'wushantou',x:lakeX,z:lakeZ};
  let lakeBox=null;
  for(const w of app.cfg.waypoints){
    if(['plant','reactor'].includes(w.landmark))sites.push({kind:w.landmark,x:w.position[0],z:w.position[2]});
  }
  // Decorative items only. Keep the list of monitoring stations unchanged.
  const add=(kind,coords)=>coords.forEach(([x,z])=>sites.push({kind,x,z}));
  add('wind',[[1.2,-13],[-2.1,-2.2],[-3.2,1.1]]);
  add('tree',[[1,-10],[-.6,-9],[-1.2,-7.8],[1.3,-7],[2.4,-5.5],[-1.8,-3.4],[2.2,1.2],[1.2,2.1],[-1.1,8]]);
  add('ship',[[9.85,-19.38],[-8.9,12.72]]);
  // Longest side in CSS pixels at desktop station zoom, in placement priority.
  const sizes={
    taipei:184,tower:147,train:184,plant:82,reactor:98,skyscraper:138,harbor:86,
    airport:100,temple:82,wind:105,lighthouse:90,fort:89,opera:92,buddha:88,
    lake:101,mountain:117,gorge:103,kinmen:91,matsu:84,hearts:82,science:88,
    rice:96,ruins:88,bridge:93,turtle:80,ship:66,queen:53,tree:50
  };
  const order=Object.keys(sizes);
  sites.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind));
  const animated=new Set(['train','airport','wind','ship','lighthouse']);
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const tau=2*Math.PI;
  let previousKey='',generation=0;
  function register(kind,model){
    if(!originals.has(kind))originals.set(kind,[]);
    originals.get(kind).push(model);
    if(images.has(kind))model.visible=false;
  }
  function activate(kind,tex){
    images.set(kind,tex);
    for(const original of originals.get(kind)||[])original.visible=false;
    for(const el of document.querySelectorAll('#fallback [data-model="'+kind+'"]'))el.style.display='none';
    generation++;
  }
  // Only replace existing models once their artwork is available.
  function tapReservoir(e){
    if(!lakeBox)return false;
    const r=canvas.getBoundingClientRect();
    const x=e.clientX-r.left,y=e.clientY-r.top,b=lakeBox;
    const inLabel=b.label&&x>=b.label.x&&x<=b.label.x+b.label.w&&y>=b.label.y&&y<=b.label.y+b.label.h;
    if(!inLabel&&Math.hypot((x-b.x)/b.w-.5,(y-b.y)/b.h-.5)>.50)return false;
    return app.selectNearestStation(lakeX,lakeZ);
  }
  app.art={register,paint,tapReservoir};
  activate('wind',{ratio:.66});
  const base=new URL('.',document.currentScript.src);
  for(const [file,width,entries] of sheets){
    const img=new Image();
    img.decoding='async';
    img.onload=()=>{
      const k=img.naturalWidth/width;
      for(const [kind,[x,y,right,bottom]] of Object.entries(entries)){
        activate(kind,{img,sx:x*k,sy:y*k,sw:(right-x)*k,sh:(bottom-y)*k,ratio:(right-x)/(bottom-y)});
      }
    };
    img.src=new URL(file+'.webp',base).href;
  }
  function sprite(kind,x,y,w,h){
    const a=images.get(kind);
    ctx.drawImage(a.img,a.sx,a.sy,a.sw,a.sh,x,y,w,h);
  }
  function shade(x,y,w,h){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(32,48,32,.32)');g.addColorStop(1,'rgba(32,48,32,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function line(x,y,x2,y2,color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function windmill(w,h,t){
    const x=w*.5,y=h*.34;
    shade(w*.62,h*.95,w*.38,h*.055);
    const pole=ctx.createLinearGradient(x-h*.038,0,x+h*.038,0);
    pole.addColorStop(0,'#b4b7ac');pole.addColorStop(.36,'#fffdf0');pole.addColorStop(1,'#878f91');
    ctx.fillStyle=pole;ctx.beginPath();ctx.moveTo(x-h*.018,y);ctx.lineTo(x-h*.04,h*.95);
    ctx.lineTo(x+h*.04,h*.95);ctx.lineTo(x+h*.018,y);ctx.fill();
    ctx.save();ctx.translate(x,y);ctx.scale(.94,1);ctx.rotate(t*1.45+.32);
    ctx.strokeStyle='#77736380';ctx.lineWidth=h*.005;
    for(let i=0;i<3;i++){
      ctx.rotate(tau/3);ctx.fillStyle=i===2?'#eee8d9':'#fffdf4';
      ctx.beginPath();ctx.moveTo(-h*.01,0);ctx.lineTo(-h*.022,-h*.09);
      ctx.lineTo(h*.005,-h*.33);ctx.lineTo(h*.019,-h*.085);ctx.lineTo(h*.008,0);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.restore();ctx.fillStyle=pole;ctx.beginPath();ctx.arc(x,y,h*.045,0,tau);ctx.fill();
  }
  function railway(w,h,t){
    sprite('firs',w*.29,0,w*.51,w*.43);
    sprite('firs',w*.1,h*.18,w*.42,w*.35);
    const rail=x=>h*.965-x*.421;
    for(let x=.04*w;x<.98*w;x+=.046*w){
      line(x-.03*w,rail(x)-.028*w,x+.029*w,rail(x)+.027*w,'#8a6140',w*.015);
    }
    for(const v of [-.018,.018]){
      line(w*.02,rail(.02*w)+w*v,w*.975,rail(.975*w)+w*v,'#574d42',w*.014);
      line(w*.02,rail(.02*w)+w*v-w*.005,w*.975,rail(.975*w)+w*v-w*.005,'#cec6ae',w*.005);
    }
    const x=(.087+.067*Math.cos(t*.67))*w,tw=w*.83,th=tw/images.get('train').ratio;
    sprite('train',x,rail(x+.116*tw)-.952*th,tw,th);
  }
  function airfield(w,h,t){
    sprite('airport',0,h-w/images.get('airport').ratio,w,w/images.get('airport').ratio);
    const phase=app.reduced ? .38 : (t/11)%1;
    const dx=w*(.04+.42*phase),lift=h*.43*Math.pow(Math.max(0,(phase-.42)/.58),2);
    ctx.globalAlpha*=Math.min(1,phase*12,(1-phase)*10);
    shade(dx+w*.26,h*.85,w*.25,h*.065);
    const pw=w*.53,ph=pw/images.get('plane').ratio;
    ctx.save();ctx.translate(dx,h*.885-lift);
    ctx.rotate(-.18*clamp((phase-.35)*4,0,1));sprite('plane',0,-ph,pw,ph);ctx.restore();
  }
  function draw({kind,x,y,w,h},t){
    ctx.save();ctx.translate(x,y);
    if(kind==='wind')windmill(w,h,t);
    else if(kind==='train')railway(w,h,t);
    else if(kind==='airport')airfield(w,h,t);
    else{
      if(kind==='ship'){
        ctx.translate(w*.16*Math.cos(t*.35),h*.035*Math.sin(t*1.6));
        for(let i=0;i<2;i++)line(w*.45,h*(.93+i*.045),w*1.16,h*(.65+i*.09),'#a4dcd877',w*.016);
      }
      if(kind==='lighthouse'&&!app.reduced){
        const x=w*.37,y=h*.21,range=Math.sin(t*.96)*w*.85;
        const beam=ctx.createLinearGradient(x,y,x+range,y+h*.01);
        beam.addColorStop(0,'#fff3adab');beam.addColorStop(1,'#fff3ad00');
        ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+range,y-h*.12);
        ctx.lineTo(x+range,y+h*.12);ctx.closePath();ctx.fill();
      }
      shade(w*.58,h*.938,w*.58,Math.min(w*.19,h*.17));
      sprite(kind,0,0,w,h);
    }
    ctx.restore();
  }
  // Only move the illustration to clear the pin, name, card, or a larger feature.
  function fit(site,p,width,height,blocked){
    const k=site.kind,a=images.get(k);
    if(!a || !p || p.scale<=0 || !Number.isFinite(p.scale))return;
    if(p.x<0 || p.x>width || p.y<0 || p.y>height)return;
    const factor=clamp(Math.pow(p.scale/75,.89),.1,1.37);
    const size=Math.min(sizes[k]*factor,height*.257,width*(width<500 ? .296 : .33))*(k==='taipei' ? .68 : 1);
    if(size<9 || (p.scale<17 && ['tree','ship','wind','queen'].includes(k)))return;
    const tall=['tower','taipei','skyscraper'].includes(k);
    const main=tall||['plant','train','reactor'].includes(k);
    const ratio=k==='train'?1.33:k==='airport'?1.24:a.ratio;
    for(const shrink of main ? [1,.86,.69] : [1,.78]){
      const w=size*shrink*Math.min(1,ratio),h=size*shrink/Math.max(1,ratio);
      const ox=p.x-w*.5,oy=p.y-h*(tall ? .765 : k==='wind' ? .82 : .56);
      const maxX=Math.max(4,width-w-4),maxY=Math.max(4,height-h-4);
      let best,score=Infinity;
      const test=(left,top)=>{
        const x=clamp(left,4,maxX),y=clamp(top,4,maxY);
        const cost=Math.hypot(x-ox,(y-oy)*(tall ? 1.28 : 1));
        if(cost>=score)return;
        if(blocked.some(b=>x<b.right&&x+w>b.left&&y<b.bottom&&y+h>b.top))return;
        score=cost;best={x,y,w,h,kind:k};
      };
      test(ox,oy);
      if(score>0)for(const b of blocked){
        if(b.left>ox+2*w+22||b.right<ox-w-22||b.top>oy+2*h+22||b.bottom<oy-h-22)continue;
        test(b.right,oy);test(b.left-w,oy);test(ox,b.bottom);test(ox,b.top-h);
        // A phone often has a narrow corner between the name and the card.
        if(main){
          test(b.right,blocked[0].top-h);
          test(blocked[0].left-w,b.bottom);
          if(blocked[4])test(b.right,blocked[4].bottom);
        }
      }
      if(best && score<=Math.max(size*(main ? (shrink>.7 ? .77 : .94) : .55),main?23:6))return best;
    }
  }
  // The art's centre always projects to the reservoir. Shrink it, or move only its caption.
  function fitLake(p,W,H,blocked){
    if(!images.has(reservoir.kind)||!p||p.scale<5||p.x<=0||p.y<=0||p.x>=W||p.y>=H)return null;
    const free=({x,y,w,h})=>x>=3&&x+w<=W-3&&y>=3&&y+h<=H-3&&
      !blocked.some(b=>x<b.right&&x+w>b.left&&y<b.bottom&&y+h>b.top);
    const mobile=matchMedia('(max-width:759px)').matches;
    const wLabel=mobile?98:112,hLabel=mobile?37:41;
    const active=app.cfg.waypoints[app.state.index]?.stationKey==='核安會全國監測網|新營';
    const size=Math.min(224,W*.36,172*Math.pow(p.scale/75,.85));
    // Zoomed-out islands use the same fixed centre without covering the south with text.
    const compact=size<66&&!active;
    for(let w=compact?size*.74:size;w>=(active?32:compact?12:52);w*=.91){
      const h=w*2/3,box={kind:reservoir.kind,x:p.x-w/2,y:p.y-h/2,w,h};
      if(!free(box))continue;
      if(compact)return box;
      const left=clamp(p.x-wLabel/2,4,W-wLabel-4);
      const xs=[left,clamp(blocked[0].left-wLabel-2,4,W-wLabel-4),clamp(box.x,4,W-wLabel-4)];
      const positions=[];
      for(const y of [box.y+h+3,box.y-hLabel-3]){
        for(const x of xs)if(Math.abs(x+wLabel/2-p.x)<wLabel*.65)positions.push([x,y]);
      }
      for(const x of [box.x-wLabel-5,box.x+w+5])positions.push([x,p.y-hLabel/2]);
      for(const [x,y] of positions){
        const label={x,y,w:wLabel,h:hLabel};
        if(free(label))return {...box,label};
      }
    }
    return null;
  }
  // Only repaint changed frames. Respect reduced motion and pause when off screen.
  function paint(r,card,project){
    const W=r.width,H=r.height;
    if(!W || !H || r.bottom<0 || r.top>window.innerHeight)return;
    const dpr=Math.min(window.devicePixelRatio||1,2),pin=app.pinBox;
    const cardX=card.left-r.left,cardY=card.top-r.top;
    const blocked=[
      {left:cardX-6,top:cardY-7,right:cardX+card.width+6,bottom:cardY+card.height+7},
      {left:W-137,top:0,right:W,bottom:57},{left:W-146,top:H-59,right:W,bottom:H}
    ];
    if(pin)blocked.push({left:pin.x-20,top:pin.y-47,right:pin.x+20,bottom:pin.y+10},
      {left:pin.left-5,top:pin.top-5,right:pin.left+pin.w+5,bottom:pin.top+pin.h+5});
    const boxes=[];
    let moving=false;
    lakeBox=fitLake(project(reservoir.x,reservoir.z),W,H,blocked);
    if(lakeBox){
      boxes.push(lakeBox);
      for(const {x,y,w,h} of [lakeBox,lakeBox.label].filter(Boolean))blocked.push({left:x-4,top:y-4,right:x+w+4,bottom:y+h+4});
    }
    if(lakeBox?.label){
      const {x,y}=lakeBox.label;
      const transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
      if(lakeLabel.style.transform!==transform)lakeLabel.style.transform=transform;
    }
    const hideCaption=!lakeBox?.label;
    if(lakeLabel.hidden!==hideCaption)lakeLabel.hidden=hideCaption;
    for(const site of sites){
      const box=fit(site,project(site.x,site.z),W,H,blocked);
      if(!box)continue;
      if(animated.has(site.kind))moving=true;
      boxes.push(box);
      const {x,y,w,h}=box,margin=Math.min(4,w*.065);
      blocked.push({left:x-margin,top:y-margin,right:x+w+margin,bottom:y+h+margin});
    }
    const tick=moving&&!app.reduced ? Math.floor(performance.now()*.03) : 0;
    const key=[W,H,dpr,generation,tick,...boxes.map(b=>b.kind+':'+[b.x,b.y,b.w].map(v=>Math.round(v*4)).join(','))].join('|');
    if(previousKey===key)return;
    previousKey=key;
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
      canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingQuality='high';
    }
    ctx.clearRect(0,0,W,H);
    for(const b of boxes)draw(b,tick/30);
  }
})();
