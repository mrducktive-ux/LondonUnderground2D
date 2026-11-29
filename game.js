(() => {
"use strict";
const stations = [
"Harrow & Wealdstone","Kenton","South Kenton","North Wembley","Wembley Central","Stonebridge Park","Harlesden","Willesden Junction","Kensal Green","Queen's Park","Kilburn Park","Maida Vale","Warwick Avenue","Paddington","Edgware Road","Marylebone","Baker Street","Regent's Park","Oxford Circus","Piccadilly Circus","Charing Cross","Embankment","Waterloo","Lambeth North","Elephant & Castle"
];
const canvas=document.getElementById("scene"),ctx=canvas.getContext("2d");
const $=id=>document.getElementById(id);
let width=1000,height=420,dpr=1,last=0;
let speed=0,power=0,brake=100,position=0,current=0,doorsOpen=false,doorTimer=0,passengers=0,clockMinutes=8*60;
let toastTimer=0,serviceStarted=false,arrivalSeconds=0;
const segmentLength=1200, maxSpeed=45;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const formatTime=m=>`${String(Math.floor(m/60)%24).padStart(2,"0")}:${String(Math.floor(m)%60).padStart(2,"0")}`;
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);width=r.width;height=r.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
new ResizeObserver(resize).observe(canvas);resize();
function showToast(t){$("toast").textContent=t;toastTimer=4}
function period(){let m=clockMinutes%1440;return (m>=420&&m<570)||(m>=960&&m<1140)?"PEAK":(m>=1380||m<300)?"LATE NIGHT":"OFF-PEAK"}
function demand(){const p=period();return p==="PEAK"?Math.round(65+Math.random()*30):p==="OFF-PEAK"?Math.round(25+Math.random()*30):Math.round(5+Math.random()*15)}
function updateUI(){
 const mph=Math.round(speed);$("speed").textContent=mph;$("powerRead").textContent=Math.round(power)+"%";$("brakeRead").textContent=Math.round(brake)+"%";
 $("powerMeter").style.width=power+"%";$("brakeMeter").style.width=brake+"%";$("power").value=power;$("brake").value=brake;
 $("clock").textContent=formatTime(clockMinutes);$("period").textContent=period()+" PERIOD";
 $("currentStation").textContent=stations[current];$("stationCount").textContent=(current+1)+" / 25 stations";
 $("nextStation").textContent=stations[Math.min(current+1,24)]||"Terminus";
 const dist=Math.max(0,segmentLength-position);$("distance").textContent=current===24?"Terminus":Math.round(dist).toLocaleString()+" m";
 const sig=dist<350?"RED":dist<650?"YELLOW":"GREEN";$("signal").textContent=sig;$("signal").className=sig==="GREEN"?"green":"redtxt";
 $("speedLimit").textContent="Limit "+(dist<250?15:maxSpeed)+" mph";
 $("passengers").textContent=passengers.toLocaleString();$("crowding").textContent=passengers>500?"Very busy":passengers>250?"Busy train":"Moderate loading";
 $("doorState").textContent=doorsOpen?"OPEN":"CLOSED";$("status").textContent=doorsOpen?"At station — boarding":speed>1?"In service":"Stopped";
 $("arrival").textContent=formatTime(clockMinutes+Math.max(1,Math.ceil(dist/Math.max(5,speed*0.447)/60)));
 $("target").textContent=dist<350?15:maxSpeed;
 $("punctuality").textContent=serviceStarted?(arrivalSeconds<45?"ON TIME":"CHECK"): "—";
 $("service").textContent=doorsOpen?"DWELLING":"SERVICE RUNNING";
}
function drawBackground(){
 const g=ctx.createLinearGradient(0,0,0,height);g.addColorStop(0,"#a8c0ce");g.addColorStop(.58,"#d4d8d2");g.addColorStop(.59,"#4c4e50");g.addColorStop(1,"#25292e");ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
 // distant London rooftops / station wall
 ctx.fillStyle="#7d8990";for(let x=0;x<width;x+=85){let h=35+(Math.sin(x*.03)*15+20);ctx.fillRect(x,120-h,65,h);ctx.fillStyle="#a5afb3";for(let wx=x+9;wx<x+58;wx+=18)ctx.fillRect(wx,130-h,8,12);ctx.fillStyle="#7d8990"}
 ctx.fillStyle="#ddd8ca";ctx.fillRect(0,178,width,93);ctx.fillStyle="#c7c2b5";for(let x=0;x<width;x+=80){ctx.fillRect(x,178,4,93);ctx.fillStyle="#eee9dc";ctx.fillRect(x+5,186,66,2);ctx.fillStyle="#c7c2b5"}
 // roundel-like station sign
 ctx.fillStyle="#222b35";ctx.fillRect(width*.7,188,150,38);ctx.fillStyle="#fff";ctx.beginPath();ctx.ellipse(width*.7+75,207,65,16,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#d62920";ctx.fillRect(width*.7+8,203,134,8);ctx.fillStyle="#fff";ctx.font="bold 13px sans-serif";ctx.textAlign="center";ctx.fillText("UNDERGROUND",width*.7+75,211);
 // platform
 ctx.fillStyle="#7c7d7a";ctx.fillRect(0,271,width,19);ctx.fillStyle="#e7c84a";ctx.fillRect(0,270,width,4);ctx.fillStyle="#aaa";ctx.fillRect(0,290,width,6);
 // track bed
 ctx.fillStyle="#383c40";ctx.fillRect(0,296,width,height-296);
 ctx.fillStyle="#8b8d8c";for(let x=-30;x<width+30;x+=42){ctx.save();ctx.translate(x,326);ctx.rotate(-.08);ctx.fillRect(0,0,28,8);ctx.restore()}
 ctx.fillStyle="#c6c8c6";ctx.fillRect(0,321,width,4);ctx.fillRect(0,341,width,4);
 // tunnel arch vignette at far right for underground feeling
}
function drawPassenger(x,y,scale=1,color="#263d52"){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,-17,5,0,Math.PI*2);ctx.fill();ctx.fillRect(-4,-12,8,16);ctx.strokeStyle="#263d52";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,3);ctx.lineTo(-4,12);ctx.moveTo(2,3);ctx.lineTo(4,12);ctx.stroke();ctx.restore();
}
function drawTrain(){
 const trainW=Math.min(width*.78,760),carW=trainW/5.6,trainX=(width-trainW)/2,base=270;
 // shadows
 ctx.fillStyle="#24282c66";ctx.fillRect(trainX+10,base+8,trainW-20,13);
 for(let c=0;c<6;c++){
  const x=trainX+c*carW;const end=c===5;
  ctx.fillStyle="#a8aeb0";ctx.fillRect(x,base-73,carW-3,72);
  ctx.fillStyle="#8b9296";ctx.fillRect(x,base-73,carW-3,7);
  ctx.fillStyle="#b9bec0";ctx.fillRect(x+3,base-66,carW-9,60);
  // windows
  for(let w=0;w<3;w++){ctx.fillStyle="#243d50";ctx.fillRect(x+7+w*(carW-22)/3,base-57,(carW-26)/3,25);ctx.fillStyle="#8ea3ad";ctx.fillRect(x+9+w*(carW-22)/3,base-55,3,21)}
  // red/orange Bakerloo line stripe
  ctx.fillStyle="#b3638a";ctx.fillRect(x,base-30,carW-3,9);
  // doors
  ctx.strokeStyle="#717a80";ctx.lineWidth=2;ctx.strokeRect(x+carW*.39,base-63,carW*.22,57);
  ctx.fillStyle="#d5d9d8";ctx.fillRect(x+carW*.49,base-61,2,53);
  // underframe and bogies
  ctx.fillStyle="#333a40";ctx.fillRect(x+5,base-5,carW-13,12);
  for(const wx of [x+carW*.25,x+carW*.75]){ctx.fillStyle="#20262c";ctx.beginPath();ctx.arc(wx,base+6,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#899198";ctx.stroke()}
 }
 // front cab face
 ctx.fillStyle="#c0c5c6";ctx.fillRect(trainX+trainW-18,base-73,18,72);ctx.fillStyle="#253d4d";ctx.fillRect(trainX+trainW-17,base-60,15,28);ctx.fillStyle="#e7e5d7";ctx.fillRect(trainX+trainW-8,base-12,5,5);
 ctx.fillStyle="#f7e7b0";ctx.beginPath();ctx.arc(trainX+trainW-8,base-45,3,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#d5d5d0";ctx.fillRect(trainX-4,base-70,5,66);
 // passengers visible through windows
 for(let c=0;c<6;c++)for(let w=0;w<3;w++){let x=trainX+c*carW+12+w*(carW-22)/3;ctx.fillStyle="#e3c9a7";ctx.beginPath();ctx.arc(x+5,base-48,3,0,Math.PI*2);ctx.fill();ctx.fillStyle="#263b4e";ctx.fillRect(x+2,base-44,6,9)}
 // rails foreground
}
function draw(){
 ctx.clearRect(0,0,width,height);drawBackground();
 // waiting passengers on platform; density changes by time
 const count=period()==="PEAK"?16:period()==="OFF-PEAK"?9:4;
 for(let i=0;i<count;i++){const x=((i*79+20)%Math.max(1,width-30))+10;drawPassenger(x,269,.85,i%3===0?"#3e4c59":"#263d52")}
 // signal
 ctx.fillStyle="#252b31";ctx.fillRect(36,214,13,82);ctx.fillStyle="#111";ctx.beginPath();ctx.arc(42.5,224,6,0,7);ctx.fill();ctx.beginPath();ctx.arc(42.5,242,6,0,7);ctx.fill();ctx.fillStyle=position>850?"#d62920":"#28a76d";ctx.beginPath();ctx.arc(42.5,position>850?224:242,4,0,7);ctx.fill();
 drawTrain();
 // platform label
 ctx.fillStyle="#182434";ctx.fillRect(15,height-31,180,21);ctx.fillStyle="#fff";ctx.font="bold 10px sans-serif";ctx.textAlign="left";ctx.fillText(stations[current].toUpperCase(),24,height-17);
}
function tick(t){
 const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(serviceStarted){
  clockMinutes+=dt*0.28; // game clock runs faster than real time
  if(!doorsOpen){
   const dist=segmentLength-position;
   const limit=dist<250?15:maxSpeed;
   const signalStop=dist<80?0:limit;
   let acceleration=power*.025 - brake*.055 - .012;
   if(speed>signalStop*.447)acceleration-=.12;
   speed=clamp(speed+acceleration*dt,0,Math.min(maxSpeed,signalStop)*.447);
   position+=speed*0.447*dt;
   if(position>=segmentLength){
    position=segmentLength;speed=0;power=0;brake=100;
    if(current<24) current++;
    doorsOpen=true;doorTimer=0;passengers=demand();
    showToast("Arrived at "+stations[current]+". Open doors to exchange passengers.");
   }
  }else{speed=0;doorTimer+=dt;if(doorTimer>22)showToast("Passengers are boarding. Close doors when ready.");}
 }
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$("toast").textContent="";}
 draw();updateUI();requestAnimationFrame(tick);
}
function setPower(v){power=clamp(Number(v),0,100);if(power>0&&brake>0)brake=0}
function setBrake(v){brake=clamp(Number(v),0,100);if(brake>0)power=0}
$("power").addEventListener("input",e=>setPower(e.target.value));$("brake").addEventListener("input",e=>setBrake(e.target.value));
$("powerDown").onclick=()=>setPower(power-10);$("powerUp").onclick=()=>setPower(power+10);
$("brakeDown").onclick=()=>setBrake(brake-10);$("brakeUp").onclick=()=>setBrake(brake+10);
$("doors").onclick=()=>{if(speed>0.5){showToast("Doors are locked while the train is moving.");return}doorsOpen=!doorsOpen;showToast(doorsOpen?"Doors released. Passengers may board.":"Doors closed.");};
$("departure").onclick=()=>{if(current>=24){showToast("End of the line. Reset to start another service.");return}if(!serviceStarted){serviceStarted=true;doorsOpen=true;passengers=demand();showToast("Welcome aboard. Doors open for boarding.");return}if(!doorsOpen){showToast("Doors are already closed. Apply power to depart.");return}doorsOpen=false;doorTimer=0;power=0;brake=0;showToast("Doors closed. Check signal and depart when safe.");};
function nextStation(){if(current<24){current++;position=0;speed=0;power=0;brake=100;doorsOpen=true;passengers=demand();doorTimer=0;showToast("Stopped at "+stations[current]+". Check platform and exchange passengers.");}}
$("map").innerHTML=stations.map((s,i)=>`<button data-station="${i}" title="${s}">${s}</button>`).join("");
$("map").addEventListener("click",e=>{const b=e.target.closest("button[data-station]");if(!b)return;const i=Number(b.dataset.station);if(i===current){showToast("You are already at "+stations[i]+".");return}showToast("The route map is informational. Drive to the next station in sequence.");});
$("routeLine").innerHTML=stations.map((s,i)=>`<div class="stop ${i===0?"active":""}" data-stop="${i}">${i===0?"H&W":i===24?"E&C":s.replace(" ","<br>")}</div>`).join("");
function updateRoute(){document.querySelectorAll(".stop").forEach((el,i)=>el.classList.toggle("active",i===current));document.querySelectorAll("#map button").forEach((el,i)=>{el.classList.toggle("current",i===current);el.classList.toggle("passed",i<current)})}
const originalUI=updateUI;updateUI=function(){originalUI();updateRoute()};
document.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown"," "].includes(e.key))e.preventDefault();if(e.repeat)return;const k=e.key.toLowerCase();if(k==="w"||k==="arrowup")setPower(power+10);if(k==="s"||k==="arrowdown")setPower(power-10);if(k===" "||k==="b")setBrake(brake+10);if(k==="n")setBrake(brake-10);if(k==="e")$("doors").click();if(k==="h")showToast("Horn sounded.");if(k==="r"){current=0;position=0;speed=0;power=0;brake=100;doorsOpen=false;serviceStarted=false;passengers=0;clockMinutes=8*60;showToast("Service reset to Harrow & Wealdstone.");}});
$("doors").setAttribute("aria-label","Toggle train doors");
updateUI();requestAnimationFrame(tick);
})();