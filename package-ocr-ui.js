(function () {
  if(globalThis.FridgePersistence?.isIOS)return;
  const panel=document.querySelector('#packageOCR');if(!panel)return;
  const canvas=document.querySelector('#ocrRegion'),ctx=canvas.getContext('2d');
  const regionStatus=document.querySelector('#ocrRegionStatus');
  let source,rotation=0,region=null,anchor=null,pointer=null;
  const invalidate=()=>globalThis.FridgeFoodRecognition?.invalidate();
  function paint(){
    if(!source)return;
    const sideways=rotation%180!==0,w=sideways?source.height:source.width,h=sideways?source.width:source.height;
    const scale=Math.min(1,900/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    ctx.save();ctx.scale(scale,scale);
    if(rotation===90){ctx.translate(source.height,0);ctx.rotate(Math.PI/2);}
    if(rotation===180){ctx.translate(source.width,source.height);ctx.rotate(Math.PI);}
    if(rotation===270){ctx.translate(0,source.width);ctx.rotate(-Math.PI/2);}
    ctx.drawImage(source,0,0);ctx.restore();
    if(region){ctx.strokeStyle='#bd4a17';ctx.lineWidth=3;ctx.strokeRect(region[0]*canvas.width,region[1]*canvas.height,region[2]*canvas.width,region[3]*canvas.height);}
    regionStatus.textContent=region?'囲んだ文字部分だけを読み取ります。保存する写真は変わりません。':'商品名か、期限の種類と日付を一緒に囲んでください。未選択なら写真全体を読み取ります。';
  }
  function setSource(image){
    clear();source=image;panel.hidden=false;rotation=0;region=null;
    document.querySelector('#ocrMode').value='name';
    document.querySelector('#ocrBrightness').value='0';document.querySelector('#ocrContrast').value='115';
    document.querySelector('#ocrEnhance').checked=true;document.querySelector('#ocrInvert').checked=false;paint();
  }
  function clear(){source=null;region=null;anchor=null;pointer=null;panel.hidden=true;canvas.width=canvas.height=1;}
  function point(event){const box=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(event.clientX-box.left)/box.width)),Math.max(0,Math.min(1,(event.clientY-box.top)/box.height))];}
  canvas.onpointerdown=event=>{if(!source||anchor)return;invalidate();pointer=event.pointerId;anchor=point(event);canvas.setPointerCapture(pointer);};
  canvas.onpointermove=event=>{if(!anchor||pointer!==event.pointerId)return;const p=point(event);const old=region;region=[Math.min(p[0],anchor[0]),Math.min(p[1],anchor[1]),Math.abs(p[0]-anchor[0]),Math.abs(p[1]-anchor[1])];paint();region=old;};
  canvas.onpointerup=event=>{if(!anchor||pointer!==event.pointerId)return;const p=point(event);if(Math.abs(p[0]-anchor[0])>.01&&Math.abs(p[1]-anchor[1])>.01)region=[Math.min(p[0],anchor[0]),Math.min(p[1],anchor[1]),Math.abs(p[0]-anchor[0]),Math.abs(p[1]-anchor[1])];anchor=null;pointer=null;paint();};
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{anchor=null;pointer=null;paint();};
  canvas.onkeydown=event=>{
    if(!source||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();invalidate();region=region||[.1,.1,.8,.8];
    const axis=event.key==='ArrowLeft'||event.key==='ArrowRight'?0:1,delta=event.key==='ArrowLeft'||event.key==='ArrowUp'?-.02:.02;
    if(event.shiftKey)region[axis+2]=Math.max(.02,Math.min(1-region[axis],region[axis+2]+delta));
    else region[axis]=Math.max(0,Math.min(1-region[axis+2],region[axis]+delta));paint();
  };
  document.querySelector('#ocrRotateLeft').onclick=()=>{invalidate();rotation=(rotation+270)%360;region=null;paint();};
  document.querySelector('#ocrRotateRight').onclick=()=>{invalidate();rotation=(rotation+90)%360;region=null;paint();};
  document.querySelector('#ocrResetRegion').onclick=()=>{invalidate();region=null;document.querySelector('#ocrMode').value='auto';paint();};
  for(const id of ['#ocrMode','#ocrBrightness','#ocrContrast','#ocrEnhance','#ocrInvert'])document.querySelector(id).addEventListener('input',invalidate);
  document.querySelector('#ocrRun').onclick=()=>globalThis.FridgeFoodRecognition?.start({ocrOnly:true});
  function selection(){return source?{image:source,mode:document.querySelector('#ocrMode').value,
    preprocess:{region,rotation,brightness:Number(document.querySelector('#ocrBrightness').value),contrast:Number(document.querySelector('#ocrContrast').value)/100,
      enhance:document.querySelector('#ocrEnhance').checked,invert:document.querySelector('#ocrInvert').checked}}:null;}
  globalThis.FridgePackageOCR={setSource,clear,selection};
})();
