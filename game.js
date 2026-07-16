const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const ui = { coins:document.querySelector('#coins'), lives:document.querySelector('#lives'), time:document.querySelector('#time'), overlay:document.querySelector('#overlay'), title:document.querySelector('#overlayTitle'), text:document.querySelector('#overlayText'), start:document.querySelector('#startBtn') };
const keys = new Set();
const world = { width:3900, ground:466, gravity:0.72 };
const player = { x:90,y:360,w:38,h:52,vx:0,vy:0,speed:0.72,max:6.2,jump:14,onGround:false,facing:1,invincible:0 };
let camera=0, stars=0, lives=3, seconds=120, state='menu', last=0, timerAcc=0;

const platforms = [
  [0,466,680,74],[760,466,510,74],[1340,466,600,74],[2030,466,420,74],[2540,466,630,74],[3260,466,640,74],
  [290,375,150,28],[530,302,135,28],[840,368,170,28],[1080,284,145,28],[1450,360,150,28],[1700,280,150,28],[2110,350,150,28],[2350,270,105,28],[2640,360,160,28],[2900,290,150,28],[3320,365,130,28],[3540,295,140,28]
].map(([x,y,w,h])=>({x,y,w,h}));
const starSeed=[[350,330],[590,257],[910,323],[1145,239],[1510,315],[1760,235],[2180,305],[2400,225],[2710,315],[2960,245],[3380,320],[3600,250]];
const enemySeed=[[500,430,1],[900,430,-1],[1500,430,1],[1800,430,-1],[2180,314,1],[2740,430,-1],[3370,430,1]];
let collectibles=[], enemies=[];

function reset(full=true){
  Object.assign(player,{x:90,y:360,vx:0,vy:0,invincible:0}); camera=0; seconds=120; timerAcc=0;
  if(full){stars=0;lives=3;collectibles=starSeed.map(([x,y])=>({x,y,taken:false,bob:Math.random()*6.28}));enemies=enemySeed.map(([x,y,dir])=>({x,y,w:38,h:36,vx:dir*1.4,alive:true,base:x,range:105}));}
  updateUI();
}
function start(){ reset(true); state='play'; ui.overlay.classList.add('hidden'); }
function updateUI(){ui.coins.textContent=stars;ui.lives.textContent=lives;ui.time.textContent=seconds;}
function showEnd(win){state=win?'won':'lost';ui.title.textContent=win?'传送成功！':'冒险暂停';ui.text.textContent=win?`你收集了 ${stars}/12 颗星星，用时 ${120-seconds} 秒。`:'别灰心，星芽已经准备好再来一次。';ui.start.innerHTML=win?'再玩一次 <span>↻</span>':'重新挑战 <span>↻</span>';ui.overlay.classList.remove('hidden');}

function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function respawn(){lives--;updateUI();if(lives<=0){showEnd(false);return}Object.assign(player,{x:Math.max(50,camera+80),y:280,vx:0,vy:0,invincible:100});}
function movePlayer(){
  const left=keys.has('ArrowLeft')||keys.has('KeyA'), right=keys.has('ArrowRight')||keys.has('KeyD');
  if(left){player.vx-=player.speed;player.facing=-1} if(right){player.vx+=player.speed;player.facing=1} if(!left&&!right)player.vx*=.78;
  player.vx=Math.max(-player.max,Math.min(player.max,player.vx)); player.vy+=world.gravity; player.vy=Math.min(player.vy,16);
  player.x+=player.vx; player.x=Math.max(0,Math.min(world.width-player.w,player.x));
  for(const p of platforms)if(overlap(player,p)){if(player.vx>0)player.x=p.x-player.w;else if(player.vx<0)player.x=p.x+p.w;player.vx=0;}
  const oldBottom=player.y+player.h; player.y+=player.vy; player.onGround=false;
  for(const p of platforms)if(overlap(player,p)){if(player.vy>=0&&oldBottom<=p.y+8){player.y=p.y-player.h;player.vy=0;player.onGround=true}else if(player.vy<0){player.y=p.y+p.h;player.vy=1;}}
  if(player.y>620)respawn(); if(player.invincible>0)player.invincible--;
}
function jump(){if(state==='menu'||state==='won'||state==='lost'){start();return}if(player.onGround&&state==='play'){player.vy=-player.jump;player.onGround=false;}}
function update(){
  if(state!=='play')return; movePlayer();
  collectibles.forEach(s=>{s.bob+=.06;if(!s.taken&&Math.hypot(player.x+19-s.x,player.y+25-s.y)<35){s.taken=true;stars++;updateUI();}});
  enemies.forEach(e=>{if(!e.alive)return;e.x+=e.vx;if(Math.abs(e.x-e.base)>e.range)e.vx*=-1;if(overlap(player,e)){if(player.vy>2&&player.y+player.h-e.y<24){e.alive=false;player.vy=-9}else if(!player.invincible)respawn();}});
  if(player.x>3790)showEnd(true);
  const target=Math.max(0,Math.min(world.width-canvas.width,player.x-canvas.width*.36));camera+=(target-camera)*.1;
}

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-camera),Math.round(y),w,h)}
function drawCloud(x,y,s=1){x-=camera*.18;ctx.fillStyle='#fff';ctx.fillRect(x,y+16*s,70*s,22*s);ctx.fillRect(x+14*s,y,30*s,38*s);ctx.fillRect(x+42*s,y+8*s,34*s,30*s);}
function drawBackground(){
  const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,'#61c9f2');g.addColorStop(1,'#d9f7ff');ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
  [[130,80,1],[580,145,.75],[960,65,1.2],[1450,130,.85],[2100,70,1]].forEach(c=>drawCloud(...c));
  ctx.fillStyle='#96cf72';for(let i=0;i<10;i++){const x=i*430-(camera*.35%430)-100;ctx.beginPath();ctx.arc(x,470,190,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#5aa85f';for(let i=0;i<12;i++){const x=i*330-(camera*.55%330)-80;ctx.beginPath();ctx.arc(x,500,125,0,Math.PI*2);ctx.fill()}
}
function drawPlatform(p){rect(p.x,p.y,p.w,p.h,'#714426');rect(p.x,p.y,p.w,12,'#b9f34a');rect(p.x,p.y+12,p.w,8,'#609c3c');for(let x=p.x+12;x<p.x+p.w;x+=36)rect(x,p.y+30,6,6,'#9c6540');}
function drawStar(s){if(s.taken)return;const x=s.x-camera,y=s.y+Math.sin(s.bob)*5;ctx.save();ctx.translate(x,y);ctx.fillStyle='#ffd23f';ctx.strokeStyle='#c78318';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?8:18;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function drawEnemy(e){if(!e.alive)return;const x=e.x-camera,y=e.y;ctx.fillStyle='#6e3d9b';ctx.fillRect(x+4,y+8,30,28);ctx.fillRect(x,y+18,38,12);ctx.fillStyle='#f7f2dd';ctx.fillRect(x+8,y+12,8,8);ctx.fillRect(x+23,y+12,8,8);ctx.fillStyle='#191329';ctx.fillRect(x+11,y+14,4,5);ctx.fillRect(x+23,y+14,4,5);ctx.fillStyle='#321a49';ctx.fillRect(x+4,y+34,10,5);ctx.fillRect(x+25,y+34,10,5);}
function drawPlayer(){if(player.invincible&&Math.floor(player.invincible/5)%2)return;const x=player.x-camera,y=player.y;ctx.save();ctx.translate(x+player.w/2,y);ctx.scale(player.facing,1);ctx.translate(-player.w/2,0);ctx.fillStyle='#ff6b5f';ctx.fillRect(6,0,26,13);ctx.fillRect(2,9,34,9);ctx.fillStyle='#f2b67d';ctx.fillRect(8,15,25,17);ctx.fillStyle='#18203a';ctx.fillRect(23,18,5,6);ctx.fillStyle='#4d6de3';ctx.fillRect(5,31,28,17);ctx.fillStyle='#b9f34a';ctx.fillRect(14,29,12,14);ctx.fillStyle='#302719';ctx.fillRect(3,47,14,6);ctx.fillRect(23,47,14,6);ctx.restore();}
function drawPortal(){const x=3805-camera,y=350;ctx.fillStyle='#202846';ctx.fillRect(x,y,58,116);ctx.fillStyle='#b9f34a';ctx.fillRect(x+7,y+7,44,103);ctx.fillStyle='#4d6de3';ctx.fillRect(x+14,y+14,30,90);ctx.fillStyle=`rgba(255,255,255,${.45+Math.sin(performance.now()/160)*.2})`;ctx.fillRect(x+22,y+22,8,72);}
function draw(){drawBackground();platforms.forEach(drawPlatform);collectibles.forEach(drawStar);enemies.forEach(drawEnemy);drawPortal();drawPlayer();ctx.fillStyle='#203052';ctx.font='12px "Press Start 2P"';ctx.fillText('START',45-camera,435);ctx.fillText('GOAL',3795-camera,330);}
function loop(t){const dt=Math.min(32,t-last);last=t;if(state==='play'){timerAcc+=dt;if(timerAcc>=1000){timerAcc-=1000;seconds--;updateUI();if(seconds<=0)showEnd(false)}update()}draw();requestAnimationFrame(loop);}

addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();jump()}if(e.code==='KeyR')start();if(e.code==='Enter'&&state!=='play')start();});
addEventListener('keyup',e=>keys.delete(e.code));
document.querySelectorAll('[data-key]').forEach(btn=>{const code=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(code);if(code==='Space')jump()});['pointerup','pointercancel','pointerleave'].forEach(type=>btn.addEventListener(type,()=>keys.delete(code)));});
ui.start.addEventListener('click',start);reset(true);requestAnimationFrame(loop);
