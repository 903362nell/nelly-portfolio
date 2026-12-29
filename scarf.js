/* Localized animation of the original photo. Only the free scarf is warped.
   A standard 2D canvas works without WebGL, including mobile Safari. */
(() => {
  const stage=document.querySelector('.avatar-stage'), img=stage?.querySelector('img');
  const desktop=document.querySelector('#desktop');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!img||!desktop||motion.matches)return;
  const canvas=document.createElement('canvas');
  canvas.className='avatar-motion';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  if(!ctx)return;
  let frame=0,last=0,ready=false,inView=true,source,output,points=[],W,H;
  const smooth=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)};
  function render(now){
    const t=now/1000;
    const s1=Math.sin(t*1.65),c1=Math.cos(t*1.65);
    const s2=Math.sin(t*2.35),c2=Math.cos(t*2.35);
    const from=source.data,to=output.data;
    for(let i=0;i<points.length;i+=7){
      const offset=points[i],x=points[i+1],y=points[i+2];
      const wave=s1*points[i+3]+c1*points[i+4]+s2*points[i+5]+c2*points[i+6];
      const sy=Math.max(0,Math.min(H-1.001,y+wave));
      const y0=Math.floor(sy),mix=sy-y0,base=(y0*W+x)*4,next=base+W*4;
      to[offset]=from[base]+(from[next]-from[base])*mix;
      to[offset+1]=from[base+1]+(from[next+1]-from[base+1])*mix;
      to[offset+2]=from[base+2]+(from[next+2]-from[base+2])*mix;
    }
    ctx.putImageData(output,0,0,0,Math.floor(H*.28),Math.ceil(W*.46),Math.ceil(H*.53));
  }
  function draw(now){
    frame=0;
    if(!ready||desktop.hidden||document.hidden||!inView||motion.matches)return;
    if(now-last>37){render(now);last=now;}
    frame=requestAnimationFrame(draw);
  }
  function update(){
    const active=ready&&!desktop.hidden&&!document.hidden&&inView&&!motion.matches;
    stage.classList.toggle('scarf-active',active);
    if(active&&!frame){render(performance.now());frame=requestAnimationFrame(draw);}
    if(!active&&frame){cancelAnimationFrame(frame);frame=0;}
  }
  function init(){
    if(!img.naturalWidth||ready)return;
    H=canvas.height=Math.min(700,img.naturalHeight);
    W=canvas.width=Math.round(H*img.naturalWidth/img.naturalHeight);
    ctx.drawImage(img,0,0,W,H);
    try{source=ctx.getImageData(0,0,W,H);output=ctx.getImageData(0,0,W,H);}catch{return;}
    const list=[];
    for(let y=Math.floor(H*.28);y<Math.ceil(H*.81);y++){
      const v=y/H,anchor=.43-.60*(v-.34);
      const vertical=smooth(.28,.36,v)*(1-smooth(.70,.80,v));
      for(let x=0;x<Math.ceil(W*.46);x++){
        const u=x/W,weight=(1-smooth(anchor-.13,anchor,u))*vertical;
        if(weight<.003)continue;
        const a=u*12+v*9.5,b=-u*17+v*20;
        const amplitude=H*.038*weight;
        list.push((y*W+x)*4,x,y,amplitude*Math.cos(a),amplitude*Math.sin(a),amplitude*.38*Math.cos(b),amplitude*.38*Math.sin(b));
      }
    }
    points=new Float32Array(list);
    stage.append(canvas);ready=true;update();
  }
  new MutationObserver(update).observe(desktop,{attributes:true,attributeFilter:['hidden']});
  if('IntersectionObserver' in window)new IntersectionObserver(e=>{inView=e[0].isIntersecting;update();}).observe(stage);
  document.addEventListener('visibilitychange',update);
  if(motion.addEventListener)motion.addEventListener('change',update);
  if(img.complete)init();else img.addEventListener('load',init,{once:true});
})();
