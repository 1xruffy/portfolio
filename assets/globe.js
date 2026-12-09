function setupGlobe(canvas){
  const ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const themes=[
    {name:'Nebula',colors:['#ff3eae','#e83aff','#9d4cff','#6c59ff','#43a7ff','#42e5d6','#38e38c','#ffd447','#ff973d','#f34672']},
    {name:'Aurora',colors:['#5ef2d0','#31ddb5','#73f58a','#c5f563','#38c8e8','#5f9eff','#91a3ff','#e1f58a','#55e8ce','#80ffd5']},
    {name:'Solar',colors:['#ff5a47','#ff7a36','#ffbd38','#ffe36a','#ff8d58','#ee4d62','#ffad69','#f36b91','#ffd151','#ff7047']},
    {name:'Arctic',colors:['#e8fbff','#a9eaff','#65caff','#4c9aff','#8c8aff','#80f0ef','#bed7ff','#55d9ff','#a8f4ff','#a3b6ff']}
  ];
  let themeIndex=0,palette=themes[themeIndex].colors;
  const rand=(()=>{let seed=192837;return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};})();
  const count=920,nodes=[],edges=[],stars=[];
  const points=new Float32Array(count*3);
  const nodeGroups=Array.from({length:palette.length*2},()=>[]);
  const glowGroups=Array.from({length:palette.length},()=>[]);
  const golden=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<count;i++){
    const y=1-(i/(count-1))*2,ring=Math.sqrt(1-y*y),theta=golden*i;
    let x=Math.cos(theta)*ring+(rand()-.5)*.09,ny=y+(rand()-.5)*.09,z=Math.sin(theta)*ring+(rand()-.5)*.09;
    const length=Math.hypot(x,ny,z);x/=length;ny/=length;z/=length;
    const colorIndex=Math.floor(rand()*palette.length);
    nodes.push({
      x,y:ny,z,
      colorIndex,
      size:rand()<.11?2.4+rand()*1.6:.85+rand()*1.3
    });
  }
  for(let i=0;i<count;i++){
    const nearest=[];
    for(let j=0;j<count;j++){
      if(i===j)continue;
      const a=nodes[i],b=nodes[j],d=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
      if(nearest.length===6&&d>=nearest[nearest.length-1][0])continue;
      let k=nearest.length;
      while(k>0&&nearest[k-1][0]>d)k--;
      nearest.splice(k,0,[d,j]);
      if(nearest.length>6)nearest.pop();
    }
    for(let k=0;k<6;k++){
      const j=nearest[k][1];
      if(i<j)edges.push([i,j]);
    }
  }
  for(let i=0;i<150;i++){
    const angle=rand()*Math.PI*2,dist=.52+rand()*.38;
    stars.push({x:Math.cos(angle)*dist,y:Math.sin(angle)*dist,size:.45+rand()*.8,colorIndex:Math.floor(rand()*palette.length)});
  }
  let width=0,height=0,radius=0,zoom=1,rotX=-.08,rotY=.15,dragging=false,lastX=0,lastY=0,lastTime=0,lastFrame=0;
  let autoRotate=!reduced,showNetwork=true,showStars=true,selectedIndex=-1,selectionHandler=()=>{},fps=0,fpsFrames=0,fpsTime=0;
  const resize=()=>{
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,4,4096/Math.max(rect.width,rect.height));
    width=rect.width;height=rect.height;radius=Math.min(width,height)*.39*zoom;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  };
  const project=(node,index)=>{
    const x1=node.x*Math.cos(rotY)+node.z*Math.sin(rotY),z1=node.z*Math.cos(rotY)-node.x*Math.sin(rotY);
    const y1=node.y*Math.cos(rotX)-z1*Math.sin(rotX),z2=node.y*Math.sin(rotX)+z1*Math.cos(rotX);
    const offset=index*3;
    points[offset]=width/2+x1*radius;points[offset+1]=height/2-y1*radius;points[offset+2]=z2;
  };
  function draw(now){
    if(now-lastFrame<1000/60-1){requestAnimationFrame(draw);return;}
    const elapsed=lastFrame?Math.min(now-lastFrame,40):1000/60;
    lastFrame=now;
    if(autoRotate&&!dragging&&!reduced&&lastTime)rotY+=elapsed*.00013;
    lastTime=now;ctx.clearRect(0,0,width,height);
    const cx=width/2,cy=height/2;
    for(const group of nodeGroups)group.length=0;
    for(const group of glowGroups)group.length=0;
    for(let i=0;i<count;i++)project(nodes[i],i);

    ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.clip();
    const core=ctx.createRadialGradient(cx-radius*.18,cy-radius*.22,0,cx,cy,radius);
    core.addColorStop(0,'rgba(151,75,207,.18)');core.addColorStop(.58,'rgba(98,52,157,.08)');core.addColorStop(1,'rgba(35,24,62,0)');
    ctx.fillStyle=core;ctx.fillRect(cx-radius,cy-radius,radius*2,radius*2);ctx.restore();

    if(showStars){
      const starGroups=Array.from({length:palette.length},()=>new Path2D());
      for(const star of stars){
        starGroups[star.colorIndex].moveTo(cx+star.x*radius*1.95+star.size,cy+star.y*radius*1.95);
        starGroups[star.colorIndex].arc(cx+star.x*radius*1.95,cy+star.y*radius*1.95,star.size,0,Math.PI*2);
      }
      ctx.globalAlpha=.55;
      for(let i=0;i<starGroups.length;i++){ctx.fillStyle=palette[i];ctx.fill(starGroups[i]);}
    }

    if(showNetwork){
      const frontLines=new Path2D(),backLines=new Path2D();
      for(const [a,b] of edges){
        const ai=a*3,bi=b*3,path=(points[ai+2]+points[bi+2])>0?frontLines:backLines;
        path.moveTo(points[ai],points[ai+1]);path.lineTo(points[bi],points[bi+1]);
      }
      ctx.lineWidth=.6;ctx.strokeStyle='rgba(203,112,255,.2)';ctx.stroke(frontLines);
      ctx.strokeStyle='rgba(125,97,170,.045)';ctx.stroke(backLines);
    }

    for(let i=0;i<count;i++){
      const node=nodes[i],offset=i*3,front=Math.max(0,points[offset+2]),scale=.55+front*.72;
      nodeGroups[node.colorIndex*2+(points[offset+2]<=0?1:0)].push(i);
      if(node.size>2.1&&front>.2)glowGroups[node.colorIndex].push(i);
    }
    for(let color=0;color<palette.length;color++){
      const glow=glowGroups[color];
      if(glow.length){
        ctx.beginPath();
        for(const i of glow){const node=nodes[i],offset=i*3,scale=.55+Math.max(0,points[offset+2])*.72;
          ctx.moveTo(points[offset]+node.size*scale*3,points[offset+1]);
          ctx.arc(points[offset],points[offset+1],node.size*scale*3,0,Math.PI*2);
        }
        ctx.globalAlpha=.14;ctx.fillStyle=palette[color];ctx.fill();
      }
      for(let side=0;side<2;side++){
        const group=nodeGroups[color*2+side];if(!group.length)continue;
        ctx.beginPath();
        for(const i of group){const node=nodes[i],offset=i*3,scale=.55+Math.max(0,points[offset+2])*.72;
          ctx.moveTo(points[offset]+node.size*scale,points[offset+1]);
          ctx.arc(points[offset],points[offset+1],node.size*scale,0,Math.PI*2);
        }
        ctx.globalAlpha=side?.3:.9;ctx.fillStyle=palette[color];ctx.fill();
      }
    }
    if(selectedIndex>=0){
      const offset=selectedIndex*3,node=nodes[selectedIndex],pulse=1+Math.sin(now*.004)*.16;
      ctx.globalAlpha=.9;ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(points[offset],points[offset+1],node.size*1.8+5*pulse,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.35;ctx.strokeStyle=palette[node.colorIndex];ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(points[offset],points[offset+1],node.size*1.8+9*pulse,0,Math.PI*2);ctx.stroke();
    }
    ctx.globalAlpha=1;
    fpsFrames++;
    if(!fpsTime)fpsTime=now;
    if(now-fpsTime>=1000){fps=Math.round(fpsFrames*1000/(now-fpsTime));fpsFrames=0;fpsTime=now;}
    requestAnimationFrame(draw);
  }
  resize();new ResizeObserver(resize).observe(canvas);
  let pointerStart=null;
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    dragging=true;pointerStart={x:e.clientX,y:e.clientY};lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!dragging)return;
    rotY+=(e.clientX-lastX)/radius;rotX=Math.max(-1.35,Math.min(1.35,rotX+(e.clientY-lastY)/radius));
    lastX=e.clientX;lastY=e.clientY;
  });
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom=Math.max(.65,Math.min(1.25,zoom*Math.exp(-e.deltaY*.001)));resize();
  },{passive:false});
  const stop=e=>{
    dragging=false;
    if(pointerStart&&e&&Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)<5){
      const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
      let closest=-1,closestDistance=18;
      for(let i=0;i<count;i++){
        const offset=i*3;if(points[offset+2]<-.15)continue;
        const distance=Math.hypot(points[offset]-x,points[offset+1]-y);
        if(distance<closestDistance){closest=i;closestDistance=distance;}
      }
      selectedIndex=closest;
      if(closest<0)selectionHandler(null);
      else{
        const offset=closest*3,x3=(points[offset]-width/2)/radius,y3=(height/2-points[offset+1])/radius;
        selectionHandler({id:closest+1,lat:Math.asin(Math.max(-1,Math.min(1,y3)))*180/Math.PI,lon:Math.atan2(x3,points[offset+2])*180/Math.PI,color:palette[nodes[closest].colorIndex]});
      }
    }
    pointerStart=null;
  };
  canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',()=>{dragging=false;pointerStart=null;});
  canvas.addEventListener('keydown',e=>{
    const key=e.key.toLowerCase(),step=.08;
    if(key==='arrowleft'){rotY-=step;e.preventDefault();}
    else if(key==='arrowright'){rotY+=step;e.preventDefault();}
    else if(key==='arrowup'){rotX=Math.max(-1.35,rotX-step);e.preventDefault();}
    else if(key==='arrowdown'){rotX=Math.min(1.35,rotX+step);e.preventDefault();}
    else if(key==='+'||key==='='){zoomBy(.1);e.preventDefault();}
    else if(key==='-'){zoomBy(-.1);e.preventDefault();}
    else if(key===' '){toggleRotation();e.preventDefault();}
    else if(key==='r'){reset();e.preventDefault();}
    else if(key==='t'){cycleTheme();e.preventDefault();}
    else if(key==='n'){toggleNetwork();e.preventDefault();}
    else if(key==='s'){toggleStars();e.preventDefault();}
  });
  requestAnimationFrame(draw);
  function zoomBy(amount){zoom=Math.max(.65,Math.min(1.25,zoom+amount));resize();return zoom;}
  function setZoom(value){zoom=Math.max(.65,Math.min(1.25,Number(value)));resize();return zoom;}
  function toggleRotation(){autoRotate=!autoRotate;return autoRotate;}
  function reset(){rotX=-.08;rotY=.15;selectedIndex=-1;selectionHandler(null);setZoom(1);}
  function cycleTheme(){themeIndex=(themeIndex+1)%themes.length;palette=themes[themeIndex].colors;return themes[themeIndex].name;}
  function toggleNetwork(){showNetwork=!showNetwork;return showNetwork;}
  function toggleStars(){showStars=!showStars;return showStars;}
  return{
    zoomBy,setZoom,toggleRotation,reset,cycleTheme,toggleNetwork,toggleStars,
    setSelectionHandler:handler=>{selectionHandler=handler;},
    getStats:()=>({fps,nodes:count,links:edges.length,theme:themes[themeIndex].name,zoom:Math.round(zoom*100),autoRotate,showNetwork,showStars,reduced})
  };
}

function setupGlobeStats(globe){
  const info=document.querySelector('#nodeInfo');
  if(!info)return;
  globe.setSelectionHandler(node=>{
    if(!node){info.hidden=true;return;}
    info.hidden=false;
    document.querySelector('#nodeTitle').textContent=`Signal node ${String(node.id).padStart(3,'0')}`;
    document.querySelector('#nodeCoordinates').textContent=`${node.lat.toFixed(1)}° · ${node.lon.toFixed(1)}°`;
    document.querySelector('#nodeColor').style.background=node.color;
  });
  const stats=()=>{
    const s=globe.getStats();
    document.querySelector('#fpsValue').textContent=s.fps||'--';
    document.querySelector('#nodeCount').textContent=s.nodes.toLocaleString();
    document.querySelector('#linkCount').textContent=s.links.toLocaleString();
    document.querySelector('#globeState').textContent=`${s.theme} · links ${s.showNetwork?'on':'off'} · stars ${s.showStars?'on':'off'}`;
    document.querySelector('#qualityValue').textContent=s.reduced?'Reduced motion':'High resolution';
  };
  stats();setInterval(stats,500);
}

function setupPortfolioPreview(canvas){
  const card=document.querySelector('#portfolioPreview');
  if(!card)return;
  const config=window.CONFIG||{},discord=window.DISCORD||{};
  const profile=config.profile||{},userId=discord.userId||'1551365220549525524';
  document.querySelector('#previewName').textContent=profile.name||'Ervsk';
  document.querySelector('#previewTagline').textContent=profile.tagline||'Developer & Reverse Engineer';
  document.querySelector('#previewUser').textContent='@'+(discord.username||'ervsk');
  card.href='index.html';
  const avatar=card.querySelector('img');
  const defaultAvatar=Number((BigInt(userId)>>22n)%6n);
  avatar.src=`https://cdn.discordapp.com/embed/avatars/${defaultAvatar}.png`;
  avatar.alt=`${profile.name||'Ervsk'} Discord profile picture`;

  const position=e=>{
    const gap=14,rect=card.getBoundingClientRect();
    const left=Math.max(12,Math.min(innerWidth-rect.width-12,e.clientX-rect.width/2));
    const top=e.clientY>rect.height+gap+12?e.clientY-rect.height-gap:e.clientY+gap;
    card.style.left=left+'px';card.style.top=Math.min(top,innerHeight-rect.height-12)+'px';
  };
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||e.buttons)return;
    position(e);card.classList.add('visible');
  });
  canvas.addEventListener('pointerleave',e=>{
    if(e.relatedTarget!==card&&!card.contains(e.relatedTarget))card.classList.remove('visible');
  });
  card.addEventListener('pointerleave',()=>card.classList.remove('visible'));
  canvas.addEventListener('pointerdown',()=>card.classList.remove('visible'));

  if(discord.lanyardApi&&userId){
    fetch(`${discord.lanyardApi}/${userId}`).then(r=>r.ok?r.json():null).then(data=>{
      const user=data?.data?.discord_user;
      if(!user?.avatar)return;
      avatar.src=`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith('a_')?'gif':'png'}?size=128`;
    }).catch(()=>{});
  }
}
