(function(){
  const win=document.querySelector('.jp-showcase-window');
  const track=win?.querySelector('.jp-showcase-track');
  if(!track)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=window.matchMedia('(max-width: 800px)');
  let last=0,offset=0,remainder=0;
  function frame(now){
    const dt=last?Math.min((now-last)/1000,.05):0; last=now;
    const first=track.firstElementChild, duplicate=track.children[track.children.length/2];
    const loop=first&&duplicate&&track.children.length%2===0?duplicate.offsetLeft-first.offsetLeft:0;
    if(!reduced.matches&&!document.hidden&&loop>0){
      if(mobile.matches){
        remainder+=22*dt;
        const step=Math.floor(remainder); remainder-=step;
        if(step)win.scrollLeft=(win.scrollLeft+step)%loop;
      }else{
        offset=(offset+22*dt)%loop;
        track.style.transform=`translate3d(${-offset}px,0,0)`;
      }
    }
    requestAnimationFrame(frame);
  }
  mobile.addEventListener('change',()=>{offset=0;remainder=0;win.scrollLeft=0;track.style.transform='';last=0;});
  reduced.addEventListener('change',()=>{if(reduced.matches){track.style.transform='';win.scrollLeft=0;offset=0;}});
  document.addEventListener('visibilitychange',()=>{last=0;});
  requestAnimationFrame(frame);
})();
