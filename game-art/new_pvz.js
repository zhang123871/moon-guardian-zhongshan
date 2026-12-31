/* ================= 游戏 F：月光花园保卫战（植物大战僵尸类塔防 · 全新美术版） ================= */
var GAME_ART={__GAME_ART__};
var GA_IMG={};
(function(){ for(var k in GAME_ART){ var im=new Image(); im.src=GAME_ART[k]; GA_IMG[k]=im; } })();
function gaImg(k){ return GA_IMG[k]&&GA_IMG[k].complete&&GA_IMG[k].naturalWidth?GA_IMG[k]:null; }

var PVZ_PLANTS=[
  {k:'sun',n:'向日葵',ic:'🌻',art:'p_sun',cost:50,cd:6,hp:130,desc:'产出阳光',lv:1},
  {k:'pea',n:'月光射手',ic:'🌙',art:'p_pea',cost:100,cd:5,hp:160,dmg:28,rate:1.3,desc:'发射星光弹',lv:1},
  {k:'nut',n:'坚果护盾',ic:'🌰',art:'p_nut',cost:50,cd:14,hp:750,desc:'挡住僵尸',lv:1},
  {k:'ice',n:'寒冰射手',ic:'❄️',art:'p_ice',cost:175,cd:8,hp:160,dmg:22,rate:1.7,slow:true,desc:'冰冻减速',lv:2},
  {k:'twin',n:'双发射手',ic:'⭐',art:'p_twin',cost:200,cd:9,hp:160,dmg:22,rate:1.5,twin:true,desc:'一次两发',lv:3},
  {k:'cherry',n:'樱桃炸弹',ic:'🍒',art:'p_cherry',cost:150,cd:18,hp:999,fuse:0.9,desc:'炸一片僵尸',lv:4}
];
var PVZ_ZOM=[
  {k:'normal',hp:110,sp:13,dmg:18,art:'z_normal',nm:'普通僵尸'},
  {k:'cone',hp:280,sp:12,dmg:20,art:'z_cone',nm:'路障僵尸'},
  {k:'runner',hp:140,sp:26,dmg:20,art:'z_runner',nm:'快跑僵尸'},
  {k:'boss',hp:900,sp:9,dmg:34,art:'z_boss',nm:'巨无霸僵尸'}
];
function arGameF(G,stage){
  var W=900,H=500, X0=210, CW=68, Y0=125, CH=68, ROWS=5, COLS=9;
  var cvs=document.createElement('canvas');
  cvs.className='ar-cv pvz-cv'; cvs.width=W; cvs.height=H;
  cvs.style.cssText='width:min(96vw,900px);max-height:62vh;object-fit:contain';
  stage.appendChild(cvs);
  var ctx=cvs.getContext('2d');
  var bar=document.createElement('div'); bar.className='pvz-bar';
  stage.appendChild(bar);
  var tip=document.createElement('div'); tip.className='ar-tip';
  tip.innerHTML='☀️ 点天上掉落的阳光收集（不点也会自动收）→ 选上方植物卡 → 点草坪格子种下<br>🌻 产阳光 · 🌙 打僵尸 · 🌰 挡路 · 每行还有一辆🚜小推车兜底！守住花园通关，下一关僵尸更多更强！';
  stage.appendChild(tip);

  var sun=150, hearts=3, plants=[{k:'sun',c:0,r:2,hp:130,t:0,cd:0,seed:1},{k:'pea',c:1,r:2,hp:160,t:0,cd:0,seed:2}],
    zoms=[], bullets=[], suns=[], parts=[], mowers=[], cd={}, sel='pea', hover=null;
  var wave=0, totalWaves=Math.min(6,1+G.level), spawned=0, waveQueue=[], waveTimer=2.2, banner='', bannerT=0, allClear=false;
  var shakeT=0, shakeAmp=0;
  var last=performance.now(), acc=0;
  for(var mr=0;mr<ROWS;mr++) mowers.push({r:mr,x:X0-40,on:false,used:false});
  function unlocked(p){ return G.level>=p.lv; }
  function buildWave(w){
    var q=[], n=2+G.level+w*2;
    for(var i=0;i<n;i++){
      var r=Math.random(), kind='normal';
      if(G.level>=2 && r<0.22) kind='cone';
      if(G.level>=3 && r>=0.22 && r<0.38) kind='runner';
      if(G.level>=4 && i===n-1 && (w===totalWaves-1||Math.random()<0.25)) kind='boss';
      q.push({kind:kind,t:i*(1.8-Math.min(0.7,G.level*0.07))});
    }
    return q;
  }
  waveQueue=buildWave(0);
  function pos(e){
    var r=cvs.getBoundingClientRect();
    return {x:(e.clientX-r.left)*(W/r.width), y:(e.clientY-r.top)*(H/r.height)};
  }
  function addSun(x,y,auto){ suns.push({x:x,y:y,targetY:95+Math.random()*300,life:auto?0:9,t:0,auto:!!auto,v:1.1}); }
  function cellAt(x,y){
    var c=Math.floor((x-X0)/CW), r=Math.floor((y-Y0)/CH);
    if(c<0||c>=COLS||r<0||r>=ROWS) return null;
    return {c:c,r:r};
  }
  function plantAt(c,r){ for(var i=0;i<plants.length;i++) if(plants[i].c===c&&plants[i].r===r) return plants[i]; return null; }
  function puff(x,y,col,n,ring){
    n=n||10;
    for(var k=0;k<n;k++) parts.push({x:x,y:y,vx:(Math.random()-.5)*(ring?9:6),vy:(Math.random()-.5)*(ring?9:6)-2,t:0,c:col});
    if(ring) parts.push({x:x,y:y,t:0,c:'#FFD76E',ring:ring});
  }
  function shake(a,t){ shakeAmp=Math.max(shakeAmp,a); shakeT=Math.max(shakeT,t); }
  function tryPlant(c,r){
    var p=PVZ_PLANTS.filter(function(x){return x.k===sel;})[0];
    if(!p||!unlocked(p)){ return; }
    if((cd[sel]||0)>0){ arBeep(220,100,'square'); return; }
    if(sun<p.cost){ toast('☀️ 阳光不够，等一会儿再种吧！'); arBeep(240,120,'square'); return; }
    if(plantAt(c,r)) return;
    sun-=p.cost; cd[sel]=p.cd;
    plants.push({k:p.k,c:c,r:r,hp:p.hp,maxhp:p.hp,t:0,cd:0,bloom:0,seed:Math.random()*6.28,shootT:0});
    puff(X0+c*CW+CW/2,Y0+r*CH+CH*0.75,'#9FE6A0',8);
    arBeep(680,70,'sine');
    if(p.k==='cherry'){ plants[plants.length-1].fuse=p.fuse; }
  }
  cvs.addEventListener('pointerdown',function(e){
    if(G.over||G.paused) return;
    var pt=pos(e);
    /* 先收阳光 */
    for(var i=suns.length-1;i>=0;i--){
      var s=suns[i];
      if(Math.abs(pt.x-s.x)<30&&Math.abs(pt.y-s.y)<30){ sun+=25; suns.splice(i,1); puff(s.x,s.y,'#FFD447',8); arBeep(980,70); return; }
    }
    var cl=cellAt(pt.x,pt.y);
    if(cl) tryPlant(cl.c,cl.r);
  });
  cvs.addEventListener('pointermove',function(e){
    if(G.over||G.paused) return;
    var pt=pos(e);
    hover=cellAt(pt.x,pt.y);
  });
  function renderBar(){
    var h='<span class="pvz-sun">☀️ <b>'+sun+'</b></span><span class="pvz-hp">'+ '❤️'.repeat(Math.max(0,hearts)) +'</span>'
      +'<span class="pvz-wave">🚩 第 '+G.level+' 关 · 第 '+Math.min(wave+1,totalWaves)+'/'+totalWaves+' 波</span>';
    for(var i=0;i<PVZ_PLANTS.length;i++){
      var p=PVZ_PLANTS[i], ok=unlocked(p), c=cd[p.k]||0;
      h+='<button class="pvz-card'+(sel===p.k?' on':'')+(ok?'':' lock')+(c>0?' cd':'')+'" data-p="'+p.k+'"'+(ok?'':' disabled')+'>'
        +'<span class="pvz-ic"><img src="'+GAME_ART[p.art]+'" alt="'+p.n+'"></span><span class="pvz-nm">'+p.n+'</span><span class="pvz-cost">☀'+p.cost+'</span>'
        +(c>0?'<span class="pvz-cd">'+Math.ceil(c)+'s</span>':'')
        +(ok?'':'<span class="pvz-lock">Lv.'+p.lv+'</span>')
        +'</button>';
    }
    bar.innerHTML=h;
    var bs=bar.querySelectorAll('.pvz-card');
    for(var j=0;j<bs.length;j++)(function(b){ b.addEventListener('click',function(){ sel=b.getAttribute('data-p'); arBeep(560,50); renderBar(); }); })(bs[j]);
  }
  function drawSprite(k,x,y,sc,rot,filter){
    var im=gaImg(k); if(!im) return;
    ctx.save(); ctx.translate(x,y);
    if(rot) ctx.rotate(rot);
    if(filter) ctx.filter=filter;
    if(sc) ctx.scale(sc,sc);
    ctx.drawImage(im,-im.width/2,-im.height*0.82);
    ctx.restore();
  }
  function drawPlant(p,px,py,t){
    var sway=Math.sin(t*2.2+p.seed)*0.055, bob=Math.sin(t*3+p.seed)*1.6;
    var def=PVZ_PLANTS.filter(function(x){return x.k===p.k;})[0];
    if(p.k==='cherry'&&p.fuse<0.45){
      var pu=1+Math.sin(t*26)*0.09;
      drawSprite('p_cherry',px,py+bob,pu,0,'saturate(1.6) brightness(1.15)');
      return;
    }
    if(p.k==='sun'&&(p.cd||0)>7.2){
      var gl=ctx.createRadialGradient(px,py-18,4,px,py-18,34);
      gl.addColorStop(0,'rgba(255,220,90,.5)'); gl.addColorStop(1,'rgba(255,220,90,0)');
      ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(px,py-18,34,0,6.28); ctx.fill();
    }
    var rec=p.shootT>0?-3:0;
    drawSprite(def.art,px+rec,py+bob,1,sway);
    if(p.k==='nut'&&p.hp<p.maxhp*0.55){
      ctx.save(); ctx.translate(px,py+bob); ctx.rotate(sway);
      ctx.strokeStyle='rgba(80,45,20,.85)'; ctx.lineWidth=2.4; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(-8,-26); ctx.lineTo(-3,-16); ctx.lineTo(-10,-6); ctx.stroke();
      if(p.hp<p.maxhp*0.3){ ctx.beginPath(); ctx.moveTo(7,-20); ctx.lineTo(2,-9); ctx.lineTo(9,2); ctx.moveTo(-4,6); ctx.lineTo(2,16); ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawZom(z,t){
    var x=z.x, y=Y0+z.r*CH+CH/2+10, big=z.k==='boss';
    var lean=Math.sin(t*(z.k==='runner'?8:3.4)+z.seed)*0.07;
    var bob=Math.sin(t*(z.k==='runner'?10:6)+z.seed)*2.2;
    var flt='';
    if(z.hurt>0) flt='brightness(2.1) ';
    if(z.slow>0) flt+='saturate(.45) hue-rotate(160deg) ';
    drawSprite(z.k==='boss'?'z_boss':PVZ_ZOM.filter(function(q){return q.k===z.k;})[0].art, x, y+bob, big?1.18:1, lean, flt||null);
    if(z.slow>0){
      ctx.fillStyle='rgba(150,225,255,.32)';
      ctx.beginPath(); ctx.arc(x,y-30,big?44:26,0,6.28); ctx.fill();
    }
    if(z.hp<z.maxhp){
      var bw=big?52:34;
      ctx.fillStyle='rgba(0,0,0,.45)'; ctx.fillRect(x-bw/2,y-(big?86:64),bw,5);
      ctx.fillStyle='#FF6B8A'; ctx.fillRect(x-bw/2+1,y-(big?85:63),(bw-2)*Math.max(0,z.hp/z.maxhp),3);
    }
  }
  function draw(t){
    ctx.save();
    if(shakeT>0){ ctx.translate((Math.random()-.5)*shakeAmp,(Math.random()-.5)*shakeAmp); }
    /* 背景 */
    var bgim=gaImg('pvzBg');
    if(bgim) ctx.drawImage(bgim,0,0,W,H);
    else{ ctx.fillStyle='#2A4D3E'; ctx.fillRect(0,0,W,H); }
    /* 草坪网格线（贴合画中草地） */
    ctx.strokeStyle='rgba(255,255,255,.14)'; ctx.lineWidth=1;
    for(var r=0;r<=ROWS;r++){ ctx.beginPath(); ctx.moveTo(X0,Y0+r*CH); ctx.lineTo(X0+COLS*CW,Y0+r*CH); ctx.stroke(); }
    for(var c=0;c<=COLS;c++){ ctx.beginPath(); ctx.moveTo(X0+c*CW,Y0); ctx.lineTo(X0+c*CW,Y0+ROWS*CH); ctx.stroke(); }
    /* 悬停格高亮 */
    if(hover&&sel&&unlocked(PVZ_PLANTS.filter(function(x){return x.k===sel;})[0]||{})&&!plantAt(hover.c,hover.r)){
      ctx.fillStyle='rgba(255,255,255,.16)';
      ctx.fillRect(X0+hover.c*CW+2,Y0+hover.r*CH+2,CW-4,CH-4);
    }
    /* 小推车 */
    for(var mi=0;mi<mowers.length;mi++){
      var mw=mowers[mi];
      if(mw.used&&!mw.on) continue;
      var mx=mw.x, my=Y0+mw.r*CH+CH/2+8;
      ctx.save(); ctx.translate(mx,my);
      ctx.fillStyle='#E85D5D'; ctx.fillRect(-14,-10,24,14);
      ctx.fillStyle='#C74545'; ctx.fillRect(-14,-14,10,6);
      ctx.fillStyle='#444'; ctx.beginPath(); ctx.arc(-8,6,5,0,6.28); ctx.arc(6,6,5,0,6.28); ctx.fill();
      ctx.fillStyle='#999'; ctx.beginPath(); ctx.arc(-8,6,2,0,6.28); ctx.arc(6,6,2,0,6.28); ctx.fill();
      if(mw.on){ ctx.fillStyle='rgba(255,220,90,.5)'; ctx.beginPath(); ctx.arc(-18,0,10,0,6.28); ctx.fill(); }
      ctx.restore();
    }
    /* 植物 */
    for(var i=0;i<plants.length;i++){
      var p=plants[i];
      drawPlant(p,X0+p.c*CW+CW/2,Y0+p.r*CH+CH*0.68,t);
    }
    /* 子弹（拖尾+光球） */
    for(var b=0;b<bullets.length;b++){
      var bu=bullets[b];
      for(var tl=0;tl<bu.trail.length;tl++){
        ctx.globalAlpha=(tl+1)/bu.trail.length*0.4;
        ctx.fillStyle=bu.ice?'#9CE8FF':'#FFD76E';
        ctx.beginPath(); ctx.arc(bu.trail[tl].x,bu.trail[tl].y,6*(tl+1)/bu.trail.length,0,6.28); ctx.fill();
      }
      ctx.globalAlpha=1;
      var gg=ctx.createRadialGradient(bu.x,bu.y,1,bu.x,bu.y,10);
      gg.addColorStop(0,'#FFFFFF'); gg.addColorStop(0.5,bu.ice?'#9CE8FF':'#FFD76E'); gg.addColorStop(1,'rgba(255,215,110,0)');
      ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(bu.x,bu.y,10,0,6.28); ctx.fill();
    }
    /* 僵尸 */
    for(var z=0;z<zoms.length;z++) drawZom(zoms[z],t);
    /* 粒子 */
    for(var q=0;q<parts.length;q++){
      var pt=parts[q];
      if(pt.ring){ ctx.globalAlpha=1-pt.t; ctx.strokeStyle=pt.c; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(pt.x,pt.y,pt.ring*pt.t+8,0,6.28); ctx.stroke(); }
      else{ ctx.globalAlpha=1-pt.t; ctx.fillStyle=pt.c; ctx.beginPath(); ctx.arc(pt.x,pt.y,4,0,6.28); ctx.fill(); }
    }
    ctx.globalAlpha=1;
    /* 阳光（光芒旋转） */
    for(var s=0;s<suns.length;s++){
      var su=suns[s], pu=1+Math.sin(t*4+s.x)*0.08;
      ctx.save(); ctx.translate(su.x,su.y); ctx.rotate(t*1.2);
      for(var rr=0;rr<8;rr++){
        ctx.rotate(6.28/8);
        ctx.fillStyle='rgba(255,205,60,.75)';
        ctx.beginPath(); ctx.moveTo(16,0); ctx.lineTo(27,4); ctx.lineTo(16,8); ctx.fill();
      }
      ctx.restore();
      var sg=ctx.createRadialGradient(su.x,su.y,2,su.x,su.y,20*pu);
      sg.addColorStop(0,'#FFFBE0'); sg.addColorStop(0.6,'#FFD447'); sg.addColorStop(1,'rgba(255,180,40,0)');
      ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(su.x,su.y,20*pu,0,6.28); ctx.fill();
      ctx.fillStyle='#FFF8C8'; ctx.beginPath(); ctx.arc(su.x,su.y,9,0,6.28); ctx.fill();
    }
    ctx.restore();
    /* 波次横幅（弹入动画） */
    if(bannerT>0){
      var prog=(2.2-bannerT)/0.35, sc2=prog>=1?1:0.6+0.4*Math.min(1,prog);
      ctx.save(); ctx.globalAlpha=Math.min(1,bannerT*2.5);
      ctx.translate(W/2,H/2-20); ctx.scale(sc2,sc2);
      ctx.fillStyle='rgba(20,10,40,.78)';
      ctx.beginPath(); ctx.roundRect?ctx.roundRect(-W*0.36,-36,W*0.72,72,18):ctx.rect(-W*0.36,-36,W*0.72,72); ctx.fill();
      ctx.strokeStyle='#FFD76E'; ctx.lineWidth=2.5; ctx.stroke();
      ctx.fillStyle='#FFD76E'; ctx.font='900 28px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(banner,0,0);
      ctx.restore();
    }
  }
  function step(now){
    if(G.over) return;
    var dt=Math.min(0.06,(now-last)/1000); last=now;
    if(!G.paused){
      var p=(G.dur-G.left)/G.dur;
      for(var k in cd) if(cd[k]>0) cd[k]=Math.max(0,cd[k]-dt);
      if(shakeT>0){ shakeT-=dt; if(shakeT<=0) shakeAmp=0; }
      /* 天降阳光 */
      acc+=dt;
      if(acc>(6.5-p*1.6)*G.slow){ acc=0; addSun(X0+40+Math.random()*(COLS*CW-80),-20,false); }
      for(var si=suns.length-1;si>=0;si--){
        var su=suns[si];
        if(su.y<su.targetY) su.y+=su.v*60*dt;
        su.life+=dt;
        if(su.life>8.5){ sun+=25; suns.splice(si,1); }
      }
      /* 植物行为 */
      for(var i=0;i<plants.length;i++){
        var pl=plants[i]; pl.t+=dt;
        if(pl.shootT>0) pl.shootT-=dt;
        if(pl.k==='sun'){ pl.cd+=dt; if(pl.cd>=9.5){ pl.cd=0; addSun(X0+pl.c*CW+CW/2,Y0+pl.r*CH+CH/2,true); } }
        if(pl.k==='cherry'&&pl.fuse>0){
          pl.fuse-=dt;
          if(pl.fuse<=0){
            var cx=X0+pl.c*CW+CW/2, cy=Y0+pl.r*CH+CH/2;
            for(var zi=zoms.length-1;zi>=0;zi--){
              var zz=zoms[zi];
              if(Math.abs(zz.x-cx)<CW*1.6&&Math.abs(zz.r-pl.r)<=1){ zz.hp-=600; puff(zz.x,Y0+zz.r*CH+CH/2,'#FF9A5A',12); }
            }
            puff(cx,cy,'#FFD76E',22,120); shake(9,0.4);
            arBeep(160,300,'square');
            plants.splice(i,1); i--; continue;
          }
        }
        if(pl.k==='pea'||pl.k==='ice'||pl.k==='twin'){
          pl.cd+=dt;
          var hasZ=false;
          for(var zz2=0;zz2<zoms.length;zz2++) if(zoms[zz2].r===pl.r&&zoms[zz2].x>X0+pl.c*CW+CW/2) { hasZ=true; break; }
          var def=PVZ_PLANTS.filter(function(x){return x.k===pl.k;})[0];
          if(hasZ&&pl.cd>=def.rate){
            pl.cd=0; pl.shootT=0.14;
            var bx=X0+pl.c*CW+CW*0.72, by=Y0+pl.r*CH+CH*0.42;
            bullets.push({x:bx,y:by,r:pl.r,dmg:def.dmg,ice:!!def.slow,v:340*G.slow,trail:[]});
            if(def.twin) bullets.push({x:bx-12,y:by+7,r:pl.r,dmg:def.dmg,ice:!!def.slow,v:340*G.slow,trail:[]});
            arBeep(pl.k==='ice'?1040:820,45,'sine');
          }
        }
      }
      /* 子弹移动与命中 */
      for(var b=bullets.length-1;b>=0;b--){
        var bu=bullets[b];
        bu.trail.push({x:bu.x,y:bu.y}); if(bu.trail.length>6) bu.trail.shift();
        bu.x+=bu.v*dt;
        var hit=-1;
        for(var z3=0;z3<zoms.length;z3++){
          var zt=zoms[z3];
          if(zt.r===bu.r&&Math.abs(zt.x-bu.x)<22){ hit=z3; break; }
        }
        if(hit>=0){
          var zh=zoms[hit]; zh.hp-=bu.dmg; zh.hurt=0.18;
          if(bu.ice) zh.slow=3.5;
          puff(bu.x,bu.y,bu.ice?'#9CE8FF':'#FFD76E',6);
          bullets.splice(b,1);
          if(zh.hp<=0){
            puff(zh.x,Y0+zh.r*CH+CH/2,'#9BD78A',zh.k==='boss'?22:12,zh.k==='boss'?90:0);
            if(zh.k==='boss') shake(7,0.35);
            arAddScore(G,zh.k==='boss'?80:(zh.k==='cone'?25:15)); zoms.splice(hit,1);
          }
          else arBeep(480,40,'triangle');
        }else if(bu.x>W+20) bullets.splice(b,1);
      }
      /* 波次生成 */
      if(waveQueue.length){
        waveTimer-=dt;
        while(waveQueue.length&&waveQueue[0].t<=0){
          var q=waveQueue.shift();
          var zd=PVZ_ZOM.filter(function(x){return x.k===q.kind;})[0];
          var hpScale=1+(G.level-1)*0.14;
          var spScale=1+(G.level-1)*0.05;
          zoms.push({k:zd.k,r:Math.floor(Math.random()*ROWS),x:W+30,hp:zd.hp*hpScale,maxhp:zd.hp*hpScale,
            sp:zd.sp*spScale,dmg:zd.dmg,slow:0,hurt:0,seed:Math.random()*6.28});
          spawned++;
        }
        for(var q2=0;q2<waveQueue.length;q2++) waveQueue[q2].t-=dt;
      }else if(zoms.length===0){
        if(wave+1<totalWaves){
          wave++;
          waveQueue=buildWave(wave);
          banner=wave===totalWaves-1?'🧟 一大波僵尸正在接近！':'🧟 第 '+(wave+1)+' 波僵尸来袭！'; bannerT=2.2;
          arBeep(300,260,'sawtooth');
          arComboTxt('🚩 第 '+(wave+1)+' 波开始！');
        }else if(!allClear){
          allClear=true;
          var lv=G.level, bonus=50+lv*15;
          arAddScore(G,bonus); praise();
          arSetLevel(G,lv+1);
          var unlockMsg='';
          var nextPlant=PVZ_PLANTS.filter(function(x){return x.lv===lv+1;})[0];
          if(nextPlant) unlockMsg='新植物解锁：'+nextPlant.ic+' '+nextPlant.n+'！';
          setTimeout(function(){
            arLevelUp(G,lv,bonus,function(){
              wave=0; totalWaves=Math.min(6,1+G.level); waveQueue=buildWave(0);
              spawned=0; allClear=false; waveTimer=2.2;
              banner=G.level===2&&unlockMsg?unlockMsg:'🚩 第 '+G.level+' 关开始！'; bannerT=2.2;
              plants=[{k:'sun',c:0,r:2,hp:130,maxhp:130,t:0,cd:0,seed:1},{k:'pea',c:1,r:2,hp:160,maxhp:160,t:0,cd:0,seed:2}];
              bullets=[]; zoms=[]; suns=[]; parts=[]; sun=Math.max(150,sun); hearts=3;
              mowers=[]; for(var mm=0;mm<ROWS;mm++) mowers.push({r:mm,x:X0-40,on:false,used:false});
              renderBar();
            });
            if(unlockMsg) toast('🎉 '+unlockMsg);
          },400);
        }
      }
      /* 僵尸移动与啃咬 + 小推车 */
      for(var zi2=zoms.length-1;zi2>=0;zi2--){
        var z4=zoms[zi2];
        if(z4.slow>0) z4.slow-=dt;
        if(z4.hurt>0) z4.hurt-=dt;
        var blocker=null;
        for(var pi=0;pi<plants.length;pi++){
          var pp=plants[pi];
          if(pp.r===z4.r&&Math.abs((X0+pp.c*CW+CW/2)-z4.x)<28&&z4.x>X0+pp.c*CW){ blocker=pp; break; }
        }
        if(blocker){
          blocker.hp-=z4.dmg*dt*(z4.slow>0?0.5:1);
          if(Math.random()<dt*6) puff(z4.x-16,Y0+z4.r*CH+CH/2,'#B9D6A0',3);
          if(blocker.hp<=0){ puff(X0+blocker.c*CW+CW/2,Y0+blocker.r*CH+CH/2,'#9FE6A0',10); plants.splice(plants.indexOf(blocker),1); arBeep(200,140,'square'); }
        }else{
          z4.x-=z4.sp*dt*(z4.slow>0?0.45:1);
        }
        if(z4.x<X0-6){
          var mw2=mowers.filter(function(m){return m.r===z4.r&&!m.used;})[0];
          if(mw2){ mw2.on=true; z4.x+=60; }
        }
        if(z4.x<X0-26){
          zoms.splice(zi2,1); hearts--;
          arBeep(160,260,'square'); cheer();
          if(hearts<=0){ arSettle(G,false,'僵尸进屋啦'); return; }
          toast('🧟 有僵尸溜进来了！还剩 '+hearts+' 颗心');
          renderBar();
        }
      }
      /* 小推车冲刺 */
      for(var mv=0;mv<mowers.length;mv++){
        var m3=mowers[mv];
        if(!m3.on) continue;
        m3.x+=420*dt;
        for(var zi3=zoms.length-1;zi3>=0;zi3--){
          var z5=zoms[zi3];
          if(z5.r===m3.r&&Math.abs(z5.x-m3.x)<30){
            puff(z5.x,Y0+z5.r*CH+CH/2,'#9BD78A',10);
            arAddScore(G,z5.k==='boss'?80:(z5.k==='cone'?25:15));
            zoms.splice(zi3,1); arBeep(720,60,'square');
          }
        }
        if(m3.x>W+50){ m3.on=false; m3.used=true; }
      }
      /* 粒子 */
      for(var q3=parts.length-1;q3>=0;q3--){
        var p2=parts[q3];
        if(p2.ring) p2.t+=0.045;
        else{ p2.x+=p2.vx; p2.y+=p2.vy; p2.vy+=0.14; p2.t+=0.04; }
        if(p2.t>=1) parts.splice(q3,1);
      }
      if(bannerT>0) bannerT-=dt;
    }
    draw(now/1000);
    renderBar();
    G.raf=requestAnimationFrame(step);
  }
  banner='🚩 第 1 关开始！'; bannerT=2.2;
  renderBar();
  G.raf=requestAnimationFrame(step);
}
