(function (root) {
  function limits(settings = {}) {
    const clamp = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;
    return { rotation: [0,90,180,270].includes(Number(settings.rotation)) ? Number(settings.rotation) : 0,
      brightness: clamp(settings.brightness,-60,60,0), contrast: clamp(settings.contrast,0.5,2,1.15),
      enhance: settings.enhance !== false, invert: settings.invert === true,
      maxSide: clamp(settings.maxSide,128,1600,1600), region: settings.region };
  }
  function regionFor(region, width, height) {
    if (!Array.isArray(region) || region.length!==4 || !region.every(Number.isFinite)) return [0,0,width,height];
    const x=Math.max(0,Math.min(.99,region[0])), y=Math.max(0,Math.min(.99,region[1]));
    return [x*width,y*height,Math.max(.01,Math.min(1-x,region[2]))*width,Math.max(.01,Math.min(1-y,region[3]))*height];
  }
  async function normalizePixels(data, width, settings, active = () => true, yieldFrame = () => new Promise(resolve=>setTimeout(resolve,0))) {
    const o=limits(settings), histogram=new Uint32Array(256), count=data.length/4;
    const gray=(r,g,b)=>Math.round(.299*r+.587*g+.114*b);
    for(let i=0;i<data.length;i+=4){histogram[gray(data[i],data[i+1],data[i+2])]++;
      if(i && i%(width*4*48)===0){if(!active())throw Error('cancelled');await yieldFrame();}}
    let low=0,high=255,sum=0;
    for(let i=0;i<256;i++){sum+=histogram[i];if(sum>=count*.01){low=i;break;}}
    sum=0;for(let i=255;i>=0;i--){sum+=histogram[i];if(sum>=count*.01){high=i;break;}}
    if(high-low<24){low=0;high=255;}
    for(let i=0;i<data.length;i+=4){
      let value=gray(data[i],data[i+1],data[i+2]);
      if(o.enhance)value=((value-low)*255/(high-low)-128)*o.contrast+128+o.brightness;
      if(o.invert)value=255-value;
      value=Math.max(0,Math.min(255,Math.round(value)));
      data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
      if(i && i%(width*4*48)===0){if(!active())throw Error('cancelled');await yieldFrame();}
    }
    if(!active())throw Error('cancelled');
    return {low,high};
  }
  async function prepare(image, settings = {}, active = () => true) {
    const started=performance.now(), o=limits(settings), sideways=o.rotation%180!==0;
    const width=sideways?image.height:image.width, height=sideways?image.width:image.height;
    const [x,y,w,h]=regionFor(o.region,width,height), padding=16;
    const scale=Math.min(2,(o.maxSide-padding*2)/Math.max(w,h));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(w*scale))+padding*2;canvas.height=Math.max(1,Math.round(h*scale))+padding*2;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.save();
    ctx.beginPath();ctx.rect(padding,padding,canvas.width-padding*2,canvas.height-padding*2);ctx.clip();
    ctx.translate(padding-x*scale,padding-y*scale);ctx.scale(scale,scale);
    if(o.rotation===90){ctx.translate(image.height,0);ctx.rotate(Math.PI/2);}
    if(o.rotation===180){ctx.translate(image.width,image.height);ctx.rotate(Math.PI);}
    if(o.rotation===270){ctx.translate(0,image.width);ctx.rotate(-Math.PI/2);}
    ctx.drawImage(image,0,0);ctx.restore();
    if(!active())throw Error('cancelled');
    if(o.enhance || o.invert){
      const pixels=ctx.getImageData(padding,padding,canvas.width-padding*2,canvas.height-padding*2);
      await normalizePixels(pixels.data,pixels.width,o,active);
      ctx.putImageData(pixels,padding,padding);
    }
    return {canvas,preprocessMs:performance.now()-started,width:canvas.width,height:canvas.height,
      canvasBytes:canvas.width*canvas.height*4};
  }
  const api={limits,regionFor,normalizePixels,prepare};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FridgeOCRPreprocess=api;
})(globalThis);
