/* —— 游戏 A：月光战机大战（竖版飞机大战 · 全新美术与玩法）—— */
function arGameA(G,stage){
  var W=520,H=680;
  var jet={x:W/2,y:H-110,tx:W/2,ty:H-110,tilt:0};
  var foes=[], bullets=[], ebullets=[], parts=[], drops=[], stars=[], nebulas=[];
  var kills=0, need=8, combo=0, lastHit=0, fireCd=0, spawnCd=1.2, power=1, hearts=3, invT=1.2;
  var boss=null, bossPhase=false, banner='', bannerT=2.2;
  for(var L=0;L<3;L++){
    var n=L===0?26:(L===1?18:10);
    for(var s=0;s<n;s++) stars.push({x:Math.random()*W,y:Math.random()*H,r:L===0?1:(L===1?1.6:2.4),v:L===0?22:(L===1?46:92),tw:Math.random()*6.28});
  }
  for(var nb=0;nb<3;nb++) nebulas.push({x:Math.random()*W,y:Math.random()*H,r:120+Math.random()*160,hue:nb===0?'rgba(120,80,220,':(nb===1?'rgba(220,90,160,':'rgba(80,140,220,'),v:8+Math.random()*6});
  stage.insertAdjacentHTML('beforeend','<canvas class="ar-cv" id="arCv" width="520" height="680" style="width:min(96vw,520px);max-height:62vh;object-fit:contain"></canvas>'
    +'<div class="ar-tip">✈️ <b id="arGoal">击落 0/8</b> 架敌机后 Boss 出场，击败 Boss 通关！<br>按住拖动操控战机，火力全自动 · ⚡升火力 💖回血 💎加分 · 连击翻倍分！撞到敌机/子弹会掉血哦</div>');
  var cv=$('arCv'), ctx=cv.getContext('2d');
  function goalTxt(){ var el=$('arGoal'); if(el) el.textContent='击落 '+kills+'/'+need; }
  function goalBoss(){ var el=$('arGoal'); if(el) el.textContent='⚔️ 击败 Boss！'; }
  function puff(x,y,col,n,ring,spd){
    n=n||12; spd=spd||1;
    for(var k=0;k<n;k++) parts.push({x:x,y:y,vx:(Math.random()-.5)*(ring?10:7)*spd,vy:(Math.random()-.5)*(ring?10:7)*spd,t:0,c:col});
    if(ring) parts.push({x:x,y:y,t:0,c:'#FFE28A',ring:ring});
  }
  function boomFx(x,y,big){
    puff(x,y,'#FFD76E',big?26:14,0,big?1.5:1);
    puff(x,y,'#FF8FB0',big?14:8,0,big?1.3:1);
    puff(x,y,'#FFFFFF',6,0,big?1.4:1);
    parts.push({x:x,y:y,t:0,c:'#FFB25A',ring:big?110:52});
  }
  function floatAt(x,y,txt,col){
    var rc=cv.getBoundingClientRect();
    arFloat(rc.left+(x/W)*rc.width-24,rc.top+(y/H)*rc.height,txt,col);
  }
  /* —— 敌机生成 —— */
  function spawnFoe(){
    var lv=G.level;
    var r=Math.random(), kind=r<0.46?'ufo':(r<0.78?'jelly':'bat');
    var f={kind:kind,x:40+Math.random()*(W-80),y:-50,
      hp:kind==='jelly'?2:1, maxhp:kind==='jelly'?2:1,
      vy:(kind==='ufo'?95:(kind==='bat'?150:70))*(1+lv*0.06)*G.slow,
      vx:0, wob:Math.random()*6.28, hurt:0, fire:1.4+Math.random()*1.6, seed:Math.random()*6.28};
    if(kind==='bat') f.vx=(jet.x>f.x?1:-1)*(60+lv*6)*G.slow;
    foes.push(f);
  }
  function spawnBoss(){
    bossPhase=true; goalBoss();
    banner='👾 Boss 来袭！'; bannerT=1.6;
    arBeep(180,400,'sawtooth'); arComboTxt('⚔️ Boss 出现，小心弹幕！');
    boss={x:W/2,y:-140,ty:130,hp:18+G.level*6,maxhp:18+G.level*6,dir:1,fire:1.6,burst:3.2,hurt:0,enter:true};
  }
  /* —— 操控：拖动即移动 —— */
  function setTarget(e){
    var rc=cv.getBoundingClientRect();
    jet.tx=(e.clientX-rc.left)*(W/rc.width);
    jet.ty=(e.clientY-rc.top)*(H/rc.height)-46;
    jet.ty=Math.max(70,Math.min(H-60,jet.ty));
    jet.tx=Math.max(30,Math.min(W-30,jet.tx));
  }
  cv.addEventListener('pointerdown',function(e){ if(!G.over&&!G.paused){ cv.setPointerCapture&&e.pointerId!=null&&cv.setPointerCapture(e.pointerId); setTarget(e); } });
  cv.addEventListener('pointermove',function(e){ if(!G.over&&!G.paused) setTarget(e); });
  /* —— 开火 —— */
  function fire(){
    var bx=jet.x, by=jet.y-46;
    if(power===1) bullets.push(mkBullet(bx,by,0,0));
    else if(power===2){ bullets.push(mkBullet(bx-12,by,-40,0)); bullets.push(mkBullet(bx+12,by,40,0)); }
    else{ bullets.push(mkBullet(bx,by,0,0)); bullets.push(mkBullet(bx-16,by,-90,0)); bullets.push(mkBullet(bx+16,by,90,0)); }
    parts.push({x:bx,y:by-6,t:0,c:'#B98BFF',flash:6});
    arBeep(power>1?920:820,35,'sine');
  }
  function mkBullet(x,y,vx,vy){ return {x:x,y:y,vx:vx,vy:vy,trail:[]}; }
  function hurtJet(){
    if(invT>0) return;
    hearts--; invT=1.6;
    puff(jet.x,jet.y,'#FF8FB0',16,70);
    arBeep(150,240,'square');
    floatAt(jet.x,jet.y-30,'-'+(power>1?' 火力受损':'1 颗心'),'#FF8FB0');
    if(power>1) power--;
    if(hearts<=0){ arSettle(G,false,'战机被击落啦'); }
  }
  function killFoe(f,i){
    foes.splice(i,1);
    boomFx(f.x,f.y,false);
    var now=performance.now();
    combo=(now-lastHit<2000)?combo+1:1; lastHit=now;
    var mult=combo>=6?3:(combo>=3?2:1);
    var gain=(f.kind==='jelly'?20:10)*mult;
    arAddScore(G,gain);
    floatAt(f.x,f.y,'+'+gain+(mult>1?' 🔥x'+mult:''),'#9FF3B0');
    if(combo>=6) arComboTxt(combo+' 连击！王牌飞行员🔥');
    arBeep(700+Math.min(500,combo*40),80,'square');
    kills++; goalTxt();
    var rr=Math.random();
    if(rr<0.06) drops.push({x:f.x,y:f.y,k:'heart',v:120});
    else if(rr<0.16) drops.push({x:f.x,y:f.y,k:'power',v:120});
    else if(rr<0.30) drops.push({x:f.x,y:f.y,k:'gem',v:120});
    if(kills>=need&&!bossPhase){ setTimeout(function(){ if(!G.over&&foes.length===0) spawnBoss(); else if(!G.over) spawnBoss(); },700); }
  }
  function bossDie(){
    boomFx(boss.x,boss.y,true);
    boomFx(boss.x-60,boss.y+20,true);
    boomFx(boss.x+60,boss.y-10,true);
    arAddScore(G,80);
    drops.push({x:boss.x-20,y:boss.y,k:'heart',v:110});
    drops.push({x:boss.x+20,y:boss.y,k:'power',v:110});
    var lv=G.level, bonus=40+lv*12;
    arAddScore(G,bonus); praise();
    arSetLevel(G,lv+1);
    boss=null; bossPhase=false; foes=[]; ebullets=[];
    kills=0; need=8+lv*2; goalTxt();
    arLevelUp(G,lv,bonus,function(){ banner='🚀 第 '+(lv+1)+' 关 · 出击！'; bannerT=1.8; spawnCd=1.0; });
  }
  function step(){
    if(G.over) return;
    var dt=Math.min(0.05,(performance.now()-(step._t||performance.now()))/1000); step._t=performance.now();
    if(!G.paused){
      /* 背景滚动 */
      for(var s=0;s<stars.length;s++){ var st=stars[s]; st.y+=st.v*dt*G.slow; if(st.y>H+4){ st.y=-4; st.x=Math.random()*W; } }
      for(var n2=0;n2<nebulas.length;n2++){ var nb2=nebulas[n2]; nb2.y+=nb2.v*dt*G.slow; if(nb2.y-nb2.r>H){ nb2.y=-nb2.r; nb2.x=Math.random()*W; } }
      /* 战机跟随 */
      jet.x+=(jet.tx-jet.x)*Math.min(1,dt*9);
      jet.y+=(jet.ty-jet.y)*Math.min(1,dt*9);
      jet.tilt=Math.max(-0.28,Math.min(0.28,(jet.tx-jet.x)*0.004));
      if(invT>0) invT-=dt;
      /* 引擎火焰 */
      if(Math.random()<0.85) parts.push({x:jet.x+(Math.random()-.5)*8,y:jet.y+30,vx:(Math.random()-.5)*30,vy:120+Math.random()*60,t:0,c:Math.random()<.5?'#7ED0FF':'#B98BFF',flame:true});
      /* 自动开火 */
      fireCd-=dt;
      if(fireCd<=0){ fireCd=0.26/G.slow; fire(); }
      /* 敌机生成 */
      if(!bossPhase){
        spawnCd-=dt;
        if(spawnCd<=0){
          spawnFoe();
          spawnCd=Math.max(0.5,(1.35-G.level*0.07))*G.slow*(0.7+Math.random()*0.6);
        }
      }
      /* 敌机行为 */
      for(var i=foes.length-1;i>=0;i--){
        var f=foes[i];
        f.y+=f.vy*dt;
        if(f.kind==='ufo'){ f.x+=Math.sin(performance.now()/500+f.seed)*60*dt; }
        if(f.kind==='bat'){ f.x+=f.vx*dt; if(f.x<30||f.x>W-30) f.vx*=-1; }
        if(f.kind==='jelly'){
          f.fire-=dt;
          if(f.fire<=0&&f.y>40&&f.y<H-220){
            f.fire=2.1;
            var dx=jet.x-f.x, dy=jet.y-f.y, dd=Math.sqrt(dx*dx+dy*dy)||1;
            ebullets.push({x:f.x,y:f.y+16,vx:dx/dd*130,vy:dy/dd*130});
            arBeep(300,50,'triangle');
          }
        }
        if(f.hurt>0) f.hurt-=dt;
        if(f.y>H+60){ foes.splice(i,1); continue; }
        /* 撞机 */
        var ddx=f.x-jet.x, ddy=f.y-jet.y;
        if(ddx*ddx+ddy*ddy<42*42){ foes.splice(i,1); boomFx(f.x,f.y,false); hurtJet(); continue; }
      }
      /* Boss 行为 */
      if(boss){
        if(boss.hurt>0) boss.hurt-=dt;
        if(boss.enter){ boss.y+=(boss.ty-boss.y)*Math.min(1,dt*2); if(Math.abs(boss.y-boss.ty)<3) boss.enter=false; }
        else{
          boss.x+=boss.dir*85*dt*G.slow;
          if(boss.x<90) boss.dir=1;
          if(boss.x>W-90) boss.dir=-1;
          boss.burst-=dt;
          if(boss.burst<=0){
            boss.burst=2.6;
            for(var a=0;a<8;a++){
              var ang=a*6.28/8+performance.now()/900;
              ebullets.push({x:boss.x,y:boss.y+30,vx:Math.cos(ang)*120,vy:Math.sin(ang)*120+40});
            }
            arBeep(220,120,'sawtooth');
          }
          boss.fire-=dt;
          if(boss.fire<=0){
            boss.fire=0.9;
            var dx2=jet.x-boss.x, dy2=jet.y-boss.y, dd2=Math.sqrt(dx2*dx2+dy2*dy2)||1;
            ebullets.push({x:boss.x,y:boss.y+40,vx:dx2/dd2*180,vy:dy2/dd2*180});
          }
        }
        /* 撞 Boss */
        var bdx=boss.x-jet.x, bdy=boss.y-jet.y;
        if(bdx*bdx+bdy*bdy<80*80) hurtJet();
      }
      /* 玩家子弹 */
      for(var b=bullets.length-1;b>=0;b--){
        var bl=bullets[b];
        bl.trail.push({x:bl.x,y:bl.y}); if(bl.trail.length>6) bl.trail.shift();
        bl.x+=bl.vx*dt; bl.y+=bl.vy*dt-380*dt;
        if(bl.y<-20){ bullets.splice(b,1); continue; }
        var hit=null,hi=-1;
        for(var j=0;j<foes.length;j++){
          var mm=foes[j], d=(mm.x-bl.x)*(mm.x-bl.x)+(mm.y-bl.y)*(mm.y-bl.y);
          if(d<38*38){ hit=mm; hi=j; break; }
        }
        if(!hit&&boss&&!boss.enter&&(bl.x-boss.x)*(bl.x-boss.x)+(bl.y-boss.y)*(bl.y-boss.y)<70*70) hit='boss';
        if(hit==='boss'){
          bullets.splice(b,1);
          boss.hp--; boss.hurt=0.15;
          puff(bl.x,bl.y,'#FFD76E',6);
          arBeep(500,30,'square');
          if(boss.hp<=0) bossDie();
        }else if(hit){
          bullets.splice(b,1);
          hit.hp--; hit.hurt=0.15;
          puff(bl.x,bl.y,'#FFD76E',5);
          if(hit.hp<=0) killFoe(hit,hi);
          else arBeep(340,40,'square');
        }
      }
      /* 敌方子弹 */
      for(var e2=ebullets.length-1;e2>=0;e2--){
        var eb=ebullets[e2];
        eb.x+=eb.vx*dt; eb.y+=eb.vy*dt;
        if(eb.x<-20||eb.x>W+20||eb.y>H+20||eb.y<-20){ ebullets.splice(e2,1); continue; }
        var edx=eb.x-jet.x, edy=eb.y-jet.y;
        if(edx*edx+edy*edy<26*26){ ebullets.splice(e2,1); hurtJet(); }
      }
      /* 道具下落 */
      for(var d2=drops.length-1;d2>=0;d2--){
        var dp=drops[d2];
        dp.y+=dp.v*dt;
        if(dp.y>H+30){ drops.splice(d2,1); continue; }
        var pdx=dp.x-jet.x, pdy=dp.y-jet.y;
        if(pdx*pdx+pdy*pdy<46*46){
          drops.splice(d2,1);
          if(dp.k==='gem'){ arAddScore(G,15); floatAt(dp.x,dp.y,'+15 💎','#9BD7FF'); }
          if(dp.k==='power'){ if(power<3){ power++; floatAt(dp.x,dp.y,'火力升级！⚡','#FFD76E'); } else { arAddScore(G,20); floatAt(dp.x,dp.y,'+20 ⚡','#FFD76E'); } }
          if(dp.k==='heart'){ if(hearts<4){ hearts++; floatAt(dp.x,dp.y,'+1 ❤','#FF8FB0'); } else { arAddScore(G,20); floatAt(dp.x,dp.y,'+20 ❤','#FF8FB0'); } }
          arBeep(880,90,'triangle');
        }
      }
      /* 粒子 */
      for(var q=parts.length-1;q>=0;q--){
        var pt=parts[q];
        if(pt.ring) pt.t+=0.05;
        else if(pt.flash){ pt.t+=0.15; }
        else if(pt.flame){ pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.t+=0.10; }
        else{ pt.x+=pt.vx; pt.y+=pt.vy; pt.t+=0.045; }
        if(pt.t>=1) parts.splice(q,1);
      }
      if(bannerT>0) bannerT-=dt;
    }
    draw();
    G.raf=requestAnimationFrame(step);
  }
  function draw(){
    /* 深空背景 */
    var bg=ctx.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#141034'); bg.addColorStop(0.5,'#221751'); bg.addColorStop(1,'#33206B');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    for(var n3=0;n3<nebulas.length;n3++){
      var nb3=nebulas[n3];
      var ng=ctx.createRadialGradient(nb3.x,nb3.y,10,nb3.x,nb3.y,nb3.r);
      ng.addColorStop(0,nb3.hue+'0.16)'); ng.addColorStop(1,nb3.hue+'0)');
      ctx.fillStyle=ng; ctx.beginPath(); ctx.arc(nb3.x,nb3.y,nb3.r,0,6.28); ctx.fill();
    }
    for(var s2=0;s2<stars.length;s2++){
      var st2=stars[s2];
      ctx.globalAlpha=0.5+0.5*Math.abs(Math.sin(st2.tw+performance.now()/800));
      ctx.fillStyle='#FFFFFF';
      ctx.beginPath(); ctx.arc(st2.x,st2.y,st2.r,0,6.28); ctx.fill();
    }
    ctx.globalAlpha=1;
    /* 月亮 */
    ctx.save();
    var mg=ctx.createRadialGradient(W-70,90,10,W-70,90,60);
    mg.addColorStop(0,'rgba(255,240,180,.9)'); mg.addColorStop(0.5,'rgba(255,220,140,.35)'); mg.addColorStop(1,'rgba(255,220,140,0)');
    ctx.fillStyle=mg; ctx.beginPath(); ctx.arc(W-70,90,60,0,6.28); ctx.fill();
    ctx.fillStyle='#FFEFAE'; ctx.beginPath(); ctx.arc(W-70,90,26,0,6.28); ctx.fill();
    ctx.restore();
    /* 玩家子弹（拖尾星弹） */
    for(var b2=0;b2<bullets.length;b2++){
      var bl2=bullets[b2];
      for(var t2=0;t2<bl2.trail.length;t2++){
        ctx.globalAlpha=(t2+1)/bl2.trail.length*0.5;
        ctx.fillStyle='#B98BFF';
        ctx.beginPath(); ctx.arc(bl2.trail[t2].x,bl2.trail[t2].y,5*(t2+1)/bl2.trail.length,0,6.28); ctx.fill();
      }
      ctx.globalAlpha=1;
      var gg2=ctx.createRadialGradient(bl2.x,bl2.y,1,bl2.x,bl2.y,9);
      gg2.addColorStop(0,'#FFFFFF'); gg2.addColorStop(0.5,'#FFD76E'); gg2.addColorStop(1,'rgba(255,215,110,0)');
      ctx.fillStyle=gg2; ctx.beginPath(); ctx.arc(bl2.x,bl2.y,9,0,6.28); ctx.fill();
    }
    /* 敌机 */
    for(var f2=0;f2<foes.length;f2++){
      var fo=foes[f2];
      var art=fo.kind==='ufo'?'e_ufo':(fo.kind==='jelly'?'e_jelly':'e_bat');
      var im=gaImg(art);
      if(im){
        ctx.save(); ctx.translate(fo.x,fo.y);
        ctx.rotate(Math.sin(performance.now()/400+fo.seed)*0.12);
        if(fo.hurt>0) ctx.filter='brightness(2.2)';
        var wob=Math.sin(performance.now()/300+fo.seed)*3;
        ctx.drawImage(im,-im.width/2,-im.height/2+wob);
        ctx.restore();
      }
      if(fo.maxhp>1&&fo.hp<fo.maxhp){
        ctx.fillStyle='rgba(0,0,0,.45)'; ctx.fillRect(fo.x-16,fo.y-30,32,4);
        ctx.fillStyle='#FF6B8A'; ctx.fillRect(fo.x-15,fo.y-29,30*Math.max(0,fo.hp/fo.maxhp),2);
      }
    }
    /* Boss */
    if(boss){
      var bim=gaImg('bossJet');
      if(bim){
        ctx.save(); ctx.translate(boss.x,boss.y);
        ctx.rotate(Math.sin(performance.now()/700)*0.06);
        if(boss.hurt>0) ctx.filter='brightness(1.9)';
        ctx.drawImage(bim,-bim.width/2,-bim.height/2);
        ctx.restore();
      }
      /* Boss 血条 */
      ctx.fillStyle='rgba(0,0,0,.5)'; ctx.fillRect(W/2-150,26,300,16);
      ctx.fillStyle='#FF4E6E'; ctx.fillRect(W/2-148,28,296*Math.max(0,boss.hp/boss.maxhp),12);
      ctx.strokeStyle='#FFD76E'; ctx.lineWidth=1.5; ctx.strokeRect(W/2-150,26,300,16);
      ctx.fillStyle='#FFD76E'; ctx.font='bold 12px sans-serif'; ctx.textAlign='center';
      ctx.fillText('👾 巨龙堡垒 Boss',W/2,56);
    }
    /* 敌弹 */
    for(var e3=0;e3<ebullets.length;e3++){
      var eb2=ebullets[e3];
      var eg=ctx.createRadialGradient(eb2.x,eb2.y,1,eb2.x,eb2.y,8);
      eg.addColorStop(0,'#FFFFFF'); eg.addColorStop(0.5,'#FF6B9E'); eg.addColorStop(1,'rgba(255,107,158,0)');
      ctx.fillStyle=eg; ctx.beginPath(); ctx.arc(eb2.x,eb2.y,8,0,6.28); ctx.fill();
    }
    /* 道具 */
    for(var d3=0;d3<drops.length;d3++){
      var dp2=drops[d3], ic=dp2.k==='gem'?'💎':(dp2.k==='power'?'⚡':'💖');
      ctx.save(); ctx.translate(dp2.x,dp2.y);
      var pu2=1+Math.sin(performance.now()/200)*0.12; ctx.scale(pu2,pu2);
      var dg=ctx.createRadialGradient(0,0,2,0,0,20);
      dg.addColorStop(0,'rgba(255,255,255,.5)'); dg.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=dg; ctx.beginPath(); ctx.arc(0,0,20,0,6.28); ctx.fill();
      ctx.font='22px serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(ic,0,0);
      ctx.restore();
    }
    /* 粒子 */
    for(var q2=0;q2<parts.length;q2++){
      var p3=parts[q2];
      if(p3.ring){ ctx.globalAlpha=1-p3.t; ctx.strokeStyle=p3.c; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(p3.x,p3.y,p3.ring*p3.t+6,0,6.28); ctx.stroke(); }
      else if(p3.flash){ ctx.globalAlpha=1-p3.t; ctx.fillStyle=p3.c; ctx.beginPath(); ctx.arc(p3.x,p3.y,8+p3.flash*p3.t,0,6.28); ctx.fill(); }
      else{ ctx.globalAlpha=Math.max(0,1-p3.t)*(p3.flame?0.85:1); ctx.fillStyle=p3.c;
        ctx.beginPath(); ctx.arc(p3.x,p3.y,p3.flame?3.5:4,0,6.28); ctx.fill(); }
    }
    ctx.globalAlpha=1;
    /* 战机 */
    var jim=gaImg('jet');
    if(jim){
      ctx.save(); ctx.translate(jet.x,jet.y);
      ctx.rotate(jet.tilt);
      if(invT>0&&Math.floor(performance.now()/90)%2===0) ctx.globalAlpha=0.35;
      ctx.drawImage(jim,-jim.width/2,-jim.height/2);
      ctx.restore();
    }
    /* 护盾（无敌闪烁圈） */
    if(invT>0.3){
      ctx.strokeStyle='rgba(185,139,255,'+(0.25+0.2*Math.sin(performance.now()/120))+')';
      ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(jet.x,jet.y,44,0,6.28); ctx.stroke();
    }
    ctx.globalAlpha=1;
    /* HUD：血量+火力 */
    for(var hh=0;hh<hearts;hh++){
      ctx.font='20px serif'; ctx.textAlign='left'; ctx.textBaseline='top';
      ctx.fillText('❤️',12+hh*24,10);
    }
    ctx.font='bold 14px sans-serif'; ctx.textAlign='right'; ctx.fillStyle='#FFD76E';
    ctx.fillText('⚡火力 Lv.'+power,W-14,14);
    /* 横幅 */
    if(bannerT>0){
      var prog2=(bannerT>1.6)?(1.6-(bannerT-1.6))/0.3:1;
      ctx.save(); ctx.globalAlpha=Math.min(1,bannerT*2);
      ctx.translate(W/2,H/2-60); ctx.scale(0.7+0.3*Math.min(1,prog2),0.7+0.3*Math.min(1,prog2));
      ctx.fillStyle='rgba(10,5,30,.78)';
      ctx.beginPath(); ctx.roundRect?ctx.roundRect(-170,-34,340,68,16):ctx.rect(-170,-34,340,68); ctx.fill();
      ctx.strokeStyle='#FFD76E'; ctx.lineWidth=2; ctx.stroke();
      ctx.fillStyle='#FFD76E'; ctx.font='900 24px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(banner,0,0);
      ctx.restore();
    }
  }
  spawnCd=1.0;
  step();
}
