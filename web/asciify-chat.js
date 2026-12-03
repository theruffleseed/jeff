var es=Object.defineProperty;var wn=(e,n,t)=>()=>{if(t)throw t[0];try{return e&&(n=e(e=0)),n}catch(a){throw t=[a],a}};var ts=(e,n)=>{for(var t in n)es(e,t,{get:n[t],enumerable:!0})};var Si={};ts(Si,{default:()=>ns});var ns,Li=wn(()=>{ns=`"use strict";(()=>{var Oe=self,Ee={width:0,height:0,left:0,top:0,hidden:!1,reducedMotion:!1,darkScheme:!1};for(let e of["HTMLElement","HTMLImageElement","HTMLVideoElement","HTMLCanvasElement","Element"])typeof Oe[e]!="function"&&(Oe[e]=class{});var Hn=e=>({addEventListener(t,n){e.has(t)||e.set(t,new Set),e.get(t).add(n)},removeEventListener(t,n){e.get(t)?.delete(n)}}),Wr=(e,t,n)=>{for(let a of[...e.get(t)??[]])a(n)},uo=new Map,Xn={...Hn(uo),load:()=>Promise.resolve([]),check:()=>!0,ready:Promise.resolve(),announce(e){Wr(uo,"loadingdone",Object.assign(new Event("loadingdone"),{fontfaces:[{family:e}]}))}},zn=new Map;Oe.document={...Hn(zn),get hidden(){return Ee.hidden},fonts:Xn,documentElement:null,body:null,createElement(e){if(e==="canvas")return new OffscreenCanvas(1,1);throw new Error(\`A glyph field in a worker cannot create a <\${e}>.\`)}};var qn=e=>{Ee.hidden=e,Wr(zn,"visibilitychange",new Event("visibilitychange"))};Oe.window=self;typeof Oe.devicePixelRatio!="number"&&(Oe.devicePixelRatio=1);var Nn=new Map,fo=e=>/reduced-motion/.test(e)?Ee.reducedMotion:/color-scheme:\\s*dark/.test(e)?Ee.darkScheme:!1;Oe.matchMedia=e=>{let t=Nn.get(e);t||Nn.set(e,t={matches:fo(e),events:new Map});let n=t;return{media:e,get matches(){return n.matches},...Hn(n.events)}};var Vn=(e,t)=>{Ee.reducedMotion=e,Ee.darkScheme=t;for(let[n,a]of Nn){let i=fo(n);i!==a.matches&&(a.matches=i,Wr(a.events,"change",Object.assign(new Event("change"),{matches:i,media:n})))}},Or=new Set;Oe.ResizeObserver=class{constructor(e){this.callback=e}observe(){Or.add(this.callback)}unobserve(){Or.delete(this.callback)}disconnect(){Or.delete(this.callback)}};var Br=new Set,jn=null,ho=!0;Oe.IntersectionObserver=class{constructor(e){this.callback=e}observe(e){jn=e,Br.add(this.callback),queueMicrotask(()=>this.callback([{target:e,isIntersecting:ho}]))}unobserve(){Br.delete(this.callback)}disconnect(){Br.delete(this.callback)}};var $n=(e,t,n,a)=>{let i=e!==Ee.width||t!==Ee.height;if(Object.assign(Ee,{width:e,height:t,left:n,top:a}),i)for(let l of[...Or])l([{target:jn}])},Kn=e=>{ho=e;for(let t of[...Br])t([{target:jn,isIntersecting:e}])},mo=(e,t)=>{if(e==="pointerleave"){Wr(zn,"pointerleave",new Event("pointerleave"));return}let n=Object.assign(new Event(e),t,{composedPath:()=>[]});Oe.dispatchEvent(n)};typeof Oe.requestAnimationFrame!="function"&&(Oe.requestAnimationFrame=e=>setTimeout(()=>e(performance.now()),16),Oe.cancelAnimationFrame=e=>clearTimeout(e));function po(e){let t=e;return Object.defineProperties(t,{clientWidth:{get:()=>Ee.width,configurable:!0},clientHeight:{get:()=>Ee.height,configurable:!0},ownerDocument:{value:void 0,configurable:!0}}),t.getBoundingClientRect=()=>({left:Ee.left,top:Ee.top,x:Ee.left,y:Ee.top,width:Ee.width,height:Ee.height,right:Ee.left+Ee.width,bottom:Ee.top+Ee.height}),t.setAttribute=()=>{},t.removeAttribute=()=>{},t.dataset={},t.style={},e}var Yn=e=>Object.keys(e.params);function go(e){if(!e.length)return null;let t=e.map((l,c)=>{let o=Yn(l);return\`struct Fx\${c}Params{\${o.length?o.map(f=>\`float \${f};\`).join(""):"float unused;"}};\`}).join(\`
\`),n=(l,c)=>{let o=Yn(l),f=o.length?o.map((d,m)=>\`uFx[\${c*2+(m>>2)}].\${"xyzw"[m&3]}\`).join(","):"0.";return\`Fx\${c}Params params=Fx\${c}Params(\${f});\`},a={displace:["vec2 at=sampleAt;","sampleAt=at;"],shade:["vec3 color=rgb;vec3 ink=fxInk;float inkAmount=fxInkAmount;float glyph=fxGlyph;","fxInk=ink;fxInkAmount=inkAmount;fxGlyph=glyph;"]},i=l=>e.map((c,o)=>c[l]?\`{// effect "\${c.name}"
\${n(c,o)}\${a[l][0]}
\${c[l]}
\${a[l][1]}}\`:"").filter(Boolean).join(\`
\`);return{declarations:\`uniform vec4 uFx[8];
uniform vec4 uFxPointer;
uniform float uFxTime;
\${t}\`,displace:i("displace"),shade:i("shade")}}function bo(e,t=new Float32Array(32)){return t.fill(0),e.slice(0,4).forEach((n,a)=>{Yn(n).forEach((i,l)=>{t[a*8+l]=n.params[i]})}),t}var zi={none:3,flow:1,orb:2,drift:4,swell:5,caustics:6,contour:7,aurora:8,ripple:9,halo:10,interference:11,mesh:12,cascade:13,constellation:14},vo=e=>zi[e]??3,yo=\`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}\`,Eo=e=>e?\`
const float VSCALE=6.;
vec4 decodeFluid(vec4 t){return vec4((t.xy*2.-1.)*VSCALE,t.z,t.w);}
vec4 encodeFluid(vec4 v){return vec4(clamp(v.xy/VSCALE*.5+.5,0.,1.),clamp(v.z,0.,1.),1.);}\`:\`
vec4 decodeFluid(vec4 t){return t;}
vec4 encodeFluid(vec4 v){return vec4(v.xyz,1.);}\`,Mo=e=>\`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uPrevious;
uniform vec2 uSize;
uniform float uAspect, uDt, uDecay, uEnergyDecay, uRadius, uSplat;
uniform vec2 uFrom, uTo, uForce;
out vec4 outColor;
\${Eo(e)}
float segment(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.);return length(pa-ba*h);}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize;
  vec4 here=decodeFluid(texture(uPrevious,uv));
  vec4 state=decodeFluid(texture(uPrevious,uv-uDt*here.xy*vec2(1./uAspect,1.)));
  state.xy*=exp(-uDt*uDecay);
  state.z*=exp(-uDt*uEnergyDecay);
  if(uSplat>.5){
    vec2 scale=vec2(uAspect,1.);
    float d=segment(uv*scale,uFrom*scale,uTo*scale);
    float g=exp(-d*d/(uRadius*uRadius));
    state.xy+=uForce*g;
    state.z=min(1.,state.z+g*min(1.,length(uForce)*.5+.08));
  }
  float speed=length(state.xy);
  if(speed>5.)state.xy*=5./speed;
  outColor=encodeFluid(state);
}\`,qi=e=>\`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uSource, uFluid;
uniform vec2 uResolution, uCell;
uniform float uCount, uBlend;
const float BAYER[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
uniform vec3 uRamp[6];
uniform float uRampCount;
// The gradient map: the tone run through the ramp's stops, evenly spaced, faintest first.
vec3 rampAt(float t){
  float x=clamp(t,0.,1.)*(uRampCount-1.);
  int i=int(min(floor(x),uRampCount-2.));
  vec3 a=uRamp[0],b=uRamp[1];
  for(int k=1;k<5;k++)if(k==i){a=uRamp[k];b=uRamp[k+1];}
  return mix(a,b,clamp(x-float(i),0.,1.));
}
uniform vec4 uSourceMap;
uniform int uScene;
uniform vec3 uInk, uHighlight;
uniform vec4 uBackground;
uniform float uBrightness, uContrast, uGamma, uInvert, uVignette, uSourceColor;
uniform float uRefraction, uGlow, uTime, uDrift, uFluidOn, uLod, uSaturation, uBackdrop, uShade, uHighlightAuto, uFluidMode;
uniform vec2 uFluidTexel;
uniform int uHoverMode;
uniform vec3 uLight;
uniform vec3 uTrail[12];
uniform float uLightRadius, uLightGain, uClock, uFlicker, uTrailAmount;
uniform sampler2D uTrailMap, uScope;
uniform float uScopeMode;
uniform vec2 uLevels;
// A moving source's levels, measured on the GPU (field-measure.ts), when uLevelsFromMap is set.
uniform sampler2D uLevelMap;
uniform float uLevelsFromMap;
// Shape sampling: each cell read in 3 by 5 parts and matched to the glyphs' own ink in those parts (see GlyphFieldOptions.sample).
uniform float uShapeOn, uShapeLod, uShapeTone, uShapeWindow, uShapeGate;
uniform sampler2D uShapes;
uniform int uMark;
uniform float uScale, uClearFeather, uClearShape, uOrder, uClearPointer;
// Text order by rows: each word's first glyph index and length, and how many words there are (0 reads the charset as one stream).
uniform vec2 uWords[8];
uniform float uWordCount;
uniform vec4 uClear;
uniform vec4 uPulse[4];
uniform sampler2D uTapMap;
uniform float uTapOn;
uniform sampler2D uClearMap;
uniform float uClearMapOn, uClearBend;
uniform vec2 uClearTexel;
layout(location=0) out vec4 outInk;
layout(location=1) out vec4 outUnder;
// The cell's light for bloom: its ink weighted by its tone, empty where the cell is blank. Only kept when bloom is on.
layout(location=2) out vec4 outGlow;
\${Eo(e)}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 generated(vec2 uv,float aspect){
  vec2 p=(uv-.5)*vec2(aspect,1.)*uScale;
  if(uScene==1){
    float t=uTime*.08;
    vec2 q=vec2(fbm(p*1.6+t),fbm(p*1.6-t+3.1));
    return vec3(smoothstep(.28,.86,fbm(p*1.8+q*1.6+vec2(t*.6,-t*.4))));
  }
  if(uScene==2){
    float r=.36,d=length(p),a=uTime*.25;
    vec3 l=normalize(vec3(cos(a)*.8,.55,sin(a)*.6+.6));
    if(d<r){
      vec3 n=normalize(vec3(p.x,-p.y,sqrt(r*r-d*d)));
      float diffuse=max(dot(n,l),0.),rim=pow(1.-n.z,2.5);
      float lon=atan(n.x,n.z)+uTime*.35,lat=asin(clamp(n.y,-1.,1.));
      float bands=.5+.25*sin(lat*14.)+.25*sin(lon*6.);
      return vec3(clamp(diffuse*.85+rim*.5+bands*.12,0.,1.));
    }
    return vec3(exp(-pow((d-r)*9.,2.))*.35);
  }
  if(uScene==4){
    // Drift: a few broad lobes that wander slowly. Built for halftone, where large soft shapes read best.
    float t=uTime*.045;
    vec2 q=p*1.15;
    vec2 w=vec2(fbm(q*.7+vec2(t,-t*.7)),fbm(q*.7+vec2(4.3-t*.8,t+1.7)));
    float n=fbm(q+w*1.3+vec2(t*.4,t*.25));
    return vec3(smoothstep(.36,.74,n));
  }
  if(uScene==5){
    // Swell: three crossing swells, the second bent by the first, so crests roll diagonally instead of pooling.
    float t=uTime;
    float s=sin((dot(p,vec2(.94,.33))/.95-t/9.)*6.2831853);
    float c=sin((dot(p,vec2(.6,-.8))/.58-t/13.)*6.2831853+s*.9);
    float k=sin((dot(p,vec2(-.29,.96))/.36+t/17.)*6.2831853);
    return vec3(smoothstep(.3,.9,.5+.5*(s*.5+c*.35+k*.15)));
  }
  // The kit's background scenes. Each starts a little way in, so a reduced-motion still is already composed.
  float t=uTime+40.,px=uCell.y/uResolution.y*uScale;
  if(uScene==6){
    // Caustics: light focused by a moving water surface. Two layers of warped sine waves drift against each other; each draws
    // smooth filaments along its zero line, about a character wide. Where they cross the light lifts a little, never to a blot.
    float tt=t*.12,a=0.,b=0.;
    for(int l=0;l<2;l++){
      float f=float(l),sc=5.4+f*2.4;
      vec2 q=(l==0?p:mat2(.8,-.6,.6,.8)*p)*sc;
      q+=vec2(sin(q.y*.45+tt*(1.+f*.3)),cos(q.x*.4-tt*(.8+f*.4)))*1.3;
      float v=sin(q.x+1.4*sin(q.y*.7+tt))+sin(q.y*1.1+1.2*sin(q.x*.8-tt*1.3))*.9;
      float wv=max(fwidth(v),1e-4);
      float line=(1.-smoothstep(.2,1.5,abs(v)/wv))*(l==0?.78:.62)+exp(-abs(v)/(wv*5.))*.16;
      if(l==0)a=line;else b=line;
    }
    float pulse=.85+.15*sin(tt*3.+p.x*1.7-p.y*1.1);
    float light=max(a,b)+.3*min(a,b);
    return vec3(clamp(light*light*pulse,0.,.78));
  }
  if(uScene==7){
    // Contour: a slow terrain read as survey lines about a character wide at any size; every fifth is an index line.
    float tt=t*.02;
    vec2 q=p*1.15+vec2(tt,-tt*.6);
    float h=noise(q)*.62+noise(q*2.07+3.1)*.27+noise(q*4.3-tt+7.)*.11;
    h+=.08*sin(tt*2.+p.x*.8);
    float k=h*13.,w=max(fwidth(k),1e-4),d=abs(fract(k+.5)-.5)/w;
    float major=mod(floor(k+.5),5.)<.5?1.:0.;
    return vec3((1.-smoothstep(.35,1.25-major*.25,d))*mix(.55,1.,major));
  }
  if(uScene==8){
    // Aurora: three curtains at different distances hang from the top. Far ones sit higher and dimmer; the nearest is tallest
    // and brightest. Each folds slowly and is brightest along its lower hem, fading upward. The rays are set per character
    // column, so the curtains read as vertical strokes at any stage size, from a small card to a phone.
    float tt=t*.05,a=0.,cw=uCell.x/uResolution.x;
    float col=floor(uv.x/cw+.5);
    for(int n=0;n<3;n++){
      float f=float(n),near=f/2.;
      float x=p.x*(1.3-near*.4)+f*3.7;
      float hem=-.28+near*.3+.16*sin(x*1.3+tt*(.9+f*.25)+f*2.)+.045*sin(x*3.4-tt*1.5+f);
      float d=hem-p.y;
      float body=d>0.?exp(-d/(.14+near*.26))*(.45+.55*exp(-d/.03)):exp(-d*d/.0002);
      float fold=.5+.5*sin(x*2.1+tt*.9+f*1.7+.7*sin(x*.8-tt*.6));
      float ray=mix(hash(vec2(col,f*7.1)),noise(vec2(col*.18+f*9.,tt*.7+f)),.55);
      float layer=clamp(body*(.1+.9*fold*fold)*(.2+.8*ray)*(.4+near*.6)*4.2,0.,1.);
      a=1.-(1.-a)*(1.-layer);
    }
    return vec3(smoothstep(.12,.9,a));
  }
  if(uScene==9){
    // Ripple: still water. Drops land here and there, each a few rings that widen and fade; the pointer drops its own.
    float tone=0.,g=.72;
    vec2 q=p/g,id=floor(q);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 c=id+vec2(i,j),h=vec2(hash(c),hash(c+7.3));
      float period=5.+h.x*5.,age=fract(t*.3/period*4.+h.y);
      vec2 at=(c+.2+.6*h)*g;
      float d=length(p-at),r=age*.62;
      float rings=max(0.,cos((d-r)*34.))*exp(-pow((d-r)/.11,2.));
      tone+=rings*pow(1.-age,1.8)*smoothstep(0.,.06,age)*(.7+.3*h.x);
    }
    return vec3(clamp(tone*1.25,0.,1.));
  }
  if(uScene==10){
    // Halo: a slow breathing corona that frames the content, its rays turning. The ring fits the stage: wide on a desktop
    // hero, tall on a phone, so the whole halo stays on screen; the middle stays empty for a headline.
    vec2 r=vec2(min(.46,aspect*.4),min(.34,.36/max(aspect,.01)*.5+.2));
    vec2 e=p/r;
    float d=length(e),a=atan(e.y,e.x),tt=t*.07,k=min(r.x,r.y);
    float breathe=1.+.04*sin(tt*3.1);
    float rays=.5+.5*noise(vec2(a*3.2+tt,tt*.5))*(.6+.4*noise(vec2(a*7.-tt*1.2,3.+tt*.4)));
    float s=(d-breathe)*k;
    float rim=exp(-pow(s/.03,2.));
    float corona=exp(-max(0.,s)/(.1+.08*rays))*smoothstep(-.04,.015,s)*rays*smoothstep(.36,.12,s);
    return vec3(clamp(rim*(.55+.45*rays)+corona*.85,0.,1.));
  }
  if(uScene==11){
    // Interference: two ring grids from slowly orbiting centres. Where they cross, broad moire bands open and close.
    float tt=t*.05;
    vec2 a=vec2(-.3+.12*sin(tt),.07*cos(tt*1.3)),b=vec2(.3+.1*cos(tt*.8),-.06*sin(tt*1.1));
    float f=6.2831853/max(px*4.6,.004);
    float m=cos(length(p-a)*f)+cos(length(p-b)*f);
    return vec3(smoothstep(.7,2.,m));
  }
  if(uScene==12){
    // Mesh: four soft lights on slow Lissajous paths, a gradient mesh written in characters.
    float tt=t*.07,m=0.;
    for(int n=0;n<4;n++){
      float f=float(n)*1.7;
      vec2 c=vec2(.66*sin(tt*(.7+f*.13)+f),.34*cos(tt*(.9-f*.07)+f*1.3));
      float s=.3+.07*sin(tt+f);
      m+=exp(-dot(p-c,p-c)/(s*s))*(.8-float(n)*.1);
    }
    return vec3(smoothstep(.06,1.1,m));
  }
  if(uScene==13){
    // Cascade: streaks fall in three depths. Far ones are frequent, faint, short and slow; near ones rare, long, bright and
    // quick. Each has a bright head and a tail that fades behind it, and a column can carry two streaks at once.
    float tone=0.,cw=uCell.x/uResolution.x,ch=uCell.y/uResolution.y;
    float col=floor(uv.x/cw+.5);
    for(int n=0;n<3;n++){
      float f=float(n);
      for(int k=0;k<2;k++){
        float seed=f*13.1+float(k)*41.7,h=hash(vec2(col,seed));
        if(h<1.-(.5-f*.15))continue;
        float speed=(.045+f*.07)*(.75+.5*hash(vec2(col,seed+2.)));
        float tail=.12+f*.16,y=fract(t*speed+hash(vec2(col,seed+5.)))*(1.+tail*2.)-tail;
        float d=y-uv.y;
        if(d<0.||d>tail)continue;
        float head=d<ch*1.2?1.:0.;
        tone=max(tone,max(head*(.55+f*.22),pow(1.-d/tail,1.7)*(.28+f*.3)));
      }
    }
    return vec3(clamp(tone,0.,1.));
  }
  if(uScene==14){
    // Constellation: points wander in their own cells; neighbours close enough are linked by fine lines. Each point is a
    // bright core in a soft halo, so it reads at card size as well as full width.
    float g=.23,tt=t*.18;
    vec2 q=p/g,id=floor(q);
    vec2 pts[9];
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 c=id+vec2(i,j);
      float h=hash(c),k=hash(c+3.7);
      pts[(j+1)*3+i+1]=c+.5+.36*vec2(sin(tt*(.6+h)+h*6.28),cos(tt*(.5+k)+k*6.28));
    }
    float line=0.,star=0.,lw=max(px/g,.02);
    for(int n=0;n<9;n++){
      vec2 e=q-pts[n];
      float d2=dot(e,e),tw=.8+.2*sin(tt*3.+float(n)*1.7);
      star=max(star,max(exp(-d2/(lw*lw*1.6)),.38*exp(-d2/(lw*lw*7.)))*tw);
      for(int m=n+1;m<9;m++){
        vec2 a=pts[n],ba=pts[m]-a;
        float len=length(ba);
        if(len>1.35)continue;
        float hh=clamp(dot(q-a,ba)/dot(ba,ba),0.,1.);
        float d=length(q-a-ba*hh);
        line=max(line,(1.-smoothstep(lw*.3,lw*.75,d))*smoothstep(1.35,.6,len)*.72);
      }
    }
    return vec3(clamp(max(line,star),0.,1.));
  }
  return vec3(0.);
}
// The source's brightness to the field's tone: levels, contrast and brightness, gamma, invert.
float transfer(float tone){
  vec2 levels=uLevelsFromMap>.5?texelFetch(uLevelMap,ivec2(0),0).rg:uLevels;
  tone=clamp((tone-levels.x)/max(levels.y-levels.x,.01),0.,1.);
  tone=clamp((tone-.5)*uContrast+.5+uBrightness,0.,1.);
  tone=pow(tone,1./uGamma);
  return uInvert>.5?1.-tone:tone;
}
// Hover scope: 1 where the pointer response may act. The map holds the source's soft subject coverage in alpha.
float hoverScope(vec2 uv){
  if(uScopeMode<.5||uScene!=0)return 1.;
  vec2 s=uv*uSourceMap.xy+uSourceMap.zw;
  vec4 scope=texture(uScope,clamp(s,0.,1.));
  // Red set: a source with no subject to key (measured on the GPU), where every scope acts everywhere.
  if(scope.r>.5)return 1.;
  float c=(s.x<0.||s.y<0.||s.x>1.||s.y>1.)?0.:scope.a;
  return uScopeMode<1.5?c:1.-c;
}
void main(){
  vec2 cell=floor(gl_FragCoord.xy);
  vec2 uv=(cell+.5)*uCell/uResolution;
  float aspect=uResolution.x/uResolution.y;
  float hs=hoverScope(uv);
  vec4 fluid=vec4(0.);
  // lift: signed tone change. The solver's flow brightens one side of each eddy and opens the other into gaps.
  float lift=0.,wake=0.,bend=1.,swirl=0.,speed=0.;
  if(uFluidOn>.5){
    vec4 raw=texture(uFluid,vec2(uv.x,1.-uv.y));
    if(uFluidMode>.5){
      vec2 v=raw.xy*uFluidTexel*vec2(aspect,1.)*hs;
      fluid=vec4(v,0.,1.);
      swirl=clamp(dot(v,vec2(.4,.65))*uGlow*.32,-.65,.65);
      speed=clamp(length(v)*uGlow*.055,0.,.38);
      bend=.4;
    } else {
      fluid=decodeFluid(raw);
      fluid.xyz*=hs;
      wake=clamp(fluid.z*uGlow,0.,1.);
      lift=wake*.55;
    }
  }
  vec2 drift=uDrift*.006*vec2(sin(uv.y*5.3+uTime*.6),cos(uv.x*4.1-uTime*.5));
  vec2 sampleAt=uv-vec2(fluid.x/aspect,-fluid.y)*uRefraction*bend+drift;
  float keep=0.;
  if(uClearMapOn>0.){
    // Text-shaped clear map: quiet right behind the content, and the field leans away from its edges so it flows round them.
    keep=texture(uClearMap,uv).r;
    vec2 t=uClearTexel*1.5;
    vec2 g=vec2(texture(uClearMap,uv+vec2(t.x,0.)).r-texture(uClearMap,uv-vec2(t.x,0.)).r,texture(uClearMap,uv+vec2(0.,t.y)).r-texture(uClearMap,uv-vec2(0.,t.y)).r);
    sampleAt+=g*vec2(1./aspect,1.)*uClearBend;
  }
  float spot=0.;
  if(uHoverMode==4||uHoverMode==5){
    vec2 d=(uv-uLight.xy)*vec2(aspect,1.);
    float q2=dot(d,d)/(uLightRadius*uLightRadius*2.2);
    // Loupe: flat-topped zoom with a soft rim. Reveal: a soft spot in the source's colours.
    if(uHoverMode==4) sampleAt-=(uv-uLight.xy)*exp(-q2*q2)*.45*uLight.z*min(1.,uLightGain*1.6)*hs;
    else spot=exp(-q2*1.6)*uLight.z*min(1.,uLightGain*1.6)*hs;
  }
  vec3 rgb,glow=vec3(0.);
  float sub[15];float subMean=-1.,subLo=0.,subHi=0.;
  if(uScene==0){
    vec2 s=sampleAt*uSourceMap.xy+uSourceMap.zw;
    bool inside=!(s.x<0.||s.y<0.||s.x>1.||s.y>1.);
    rgb=inside?textureLod(uSource,s,uLod).rgb:vec3(0.);
    if(uShapeOn>.5){
      vec2 cu=uCell/uResolution;
      subMean=0.;subLo=1.;subHi=0.;
      for(int j=0;j<5;j++)for(int i=0;i<3;i++){
        vec2 o=(vec2((float(i)+.5)/3.,(float(j)+.5)/5.)-.5)*cu,ss=(sampleAt+o)*uSourceMap.xy+uSourceMap.zw;
        float v=(ss.x<0.||ss.y<0.||ss.x>1.||ss.y>1.)?transfer(0.):transfer(dot(textureLod(uSource,ss,uShapeLod).rgb,vec3(.2126,.7152,.0722)));
        sub[j*3+i]=v;subMean+=v;subLo=min(subLo,v);subHi=max(subHi,v);
      }
      subMean/=15.;
    }
    if(uBackdrop>0.){
      vec2 b=(uv-vec2(fluid.x/aspect,-fluid.y)*uRefraction*bend*.5)*uSourceMap.xy+uSourceMap.zw;
      glow=(b.x<0.||b.y<0.||b.x>1.||b.y>1.)?vec3(0.):textureLod(uSource,b,uLod+3.).rgb*uBackdrop;
    }
  } else rgb=generated(sampleAt,aspect);
  float tone=transfer(dot(rgb,vec3(.2126,.7152,.0722)));
  // Shape sampling takes its tone from its parts, so the character's ink matches the cell's.
  if(subMean>=0.)tone=subMean;
  float flick=0.,trailFold=0.;
  // Reveal: under the spot the characters take the source's own colour and a little more ink.
  if(spot>0.)lift=spot*.22;
  if(uHoverMode==2){
    // Lantern: a soft light and its fading tail lift the characters they pass. Nothing moves the image.
    vec2 ap=vec2(aspect,1.),d=(uv-uLight.xy)*ap;
    float r2=uLightRadius*uLightRadius,glowL=uLight.z*exp(-dot(d,d)/r2);
    for(int i=0;i<12;i++){vec2 e=(uv-uTrail[i].xy)*ap;glowL+=uTrail[i].z*exp(-dot(e,e)/(r2*.55));}
    glowL=min(glowL,1.)*hs;
    float grain=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
    lift=glowL*uLightGain*(.7+.6*grain);
    wake=glowL*.4;
    // A few letters at the light's rim step up the ramp and back, as if being retyped.
    flick=uFlicker*step(.9,fract(grain*13.7+floor(uClock*7.+grain*5.)*.37))*glowL*(1.-glowL)*4.;
  }
  if(uHoverMode==3){
    // Trail: the studio's ink field, as a 16-bit density. Sparse marks fill in, dense marks open up.
    vec4 ink=texture(uTrailMap,uv);
    float density=(ink.r*65280.+ink.g*255.)/65535.*uTrailAmount;
    float t=clamp(density/.38,0.,1.);
    trailFold=t*t*(3.-2.*t)*hs;
  }
  if(uFluidMode>.5&&uHoverMode==1){
    // Dark ground: any motion lights the characters. Lit ground: the flow lights one side of each eddy and opens the other.
    // A little cell-to-cell grain keeps the lit area a shimmer of letters rather than a solid block.
    float grain=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
    lift=mix(abs(swirl)*.5+speed,swirl+speed*.35,smoothstep(.12,.55,tone))*(.65+.7*grain);
    wake=clamp(lift*1.6,0.,1.);
  }
  // The resting tone, before the pointer's response: a clear zone may quiet the one and keep part of the other.
  float calm=tone;
  tone=clamp(tone+lift,0.,1.);
  tone+=(1.-2.*tone)*trailFold;
  // Pulses: rings sent by the interface (field.pulse()), e.g. on a save or a notification.
  for(int i=0;i<4;i++){
    if(uPulse[i].w<=0.)continue;
    float dist=length((uv-uPulse[i].xy)*vec2(aspect,1.)),front=uPulse[i].z*.95;
    float ring=exp(-pow((dist-front)/.1,2.))*uPulse[i].w*exp(-uPulse[i].z*.85);
    tone=clamp(tone+ring*.85,0.,1.);
  }
  if(uTapOn>0.){
    // A surface tap: a signed lift (16 bits) and a glint, worked out on the CPU over the photo's own medium.
    vec4 tap=texture(uTapMap,uv);
    float lift=(tap.r*65280.+tap.g*255.)/65535.*2.-1.;
    tone=clamp(tone+(lift*1.25+tap.b)*uTapOn,0.,1.);
  }
  tone*=1.-uVignette*smoothstep(.35,1.05,length((uv-.5)*vec2(min(aspect,1.8),1.)*2.));
  if(uClearMapOn>0.)tone*=1.-uClearMapOn*smoothstep(0.,1.,keep);
  if(uClear.z>0.){
    // Clear zone: the field fades out around content so text above it stays readable.
    vec2 half_=uClear.zw*.5*vec2(aspect,1.),q=(uv-uClear.xy-uClear.zw*.5)*vec2(aspect,1.);
    float dz;
    if(uClearShape>.5){vec2 e=abs(q)-half_;dz=length(max(e,0.))+min(max(e.x,e.y),0.);}
    else dz=(length(q/max(half_,vec2(1e-4)))-1.)*min(half_.x,half_.y);
    float keepZone=smoothstep(0.,uClearFeather,dz);
    tone=calm*keepZone+(tone-calm)*mix(keepZone,1.,uClearPointer);
  }
  // Blend: a shade between two characters takes the upper one in the share of cells a 4x4 Bayer pattern gives it.
  float level=tone*(uCount-1.),upper=fract(level)>=.5?1.:0.;
  if(uBlend>.5&&tone>.02&&tone<.98){
    ivec2 q=ivec2(mod(gl_FragCoord.xy,4.));
    upper=fract(level)>(BAYER[q.y*4+q.x]+.5)/16.?1.:0.;
  }
  if(subMean>=0.&&uOrder<.5&&tone>.008){
    // Shape: among the characters near the cell's tone, the one whose ink in each part best matches the cell's parts after the
    // hovers' lift. Each glyph's ink is scaled to its place on the ramp, so shape decides among glyphs and the ramp keeps the tone.
    float n=uCount-1.,d=tone-subMean,best=1e9,c0=floor(tone*n+.5);
    upper=0.;
    level=c0;
    // A cell without an edge in it keeps the character its tone gives: shape only decides where there is shape to follow.
    if(subHi-subLo>=uShapeGate)for(int k=-6;k<=6;k++){
      float g=c0+float(k);
      if(abs(float(k))>uShapeWindow||g<1.||g>n)continue;
      float r=g/n,scale=r/max(texelFetch(uShapes,ivec2(15,int(g)),0).r,.004),e=0.;
      for(int i=0;i<15;i++){float q=clamp(sub[i]+d,0.,1.)-texelFetch(uShapes,ivec2(i,int(g)),0).r*scale;e+=q*q;}
      e=e/15.+uShapeTone*(tone-r)*(tone-r);
      if(e<best){best=e;level=g;}
    }
  }
  float index=min(uCount-1.,floor(level)+upper+(flick>.5&&tone>.02?1.:0.));
  if(uOrder>1.5){
    // Scatter order: each cell keeps one character picked from the charset by a hash of its place, and the tone sets how
    // strongly it shows rather than which character it is, so a field of letters brightens and fades like a lit screen.
    index=tone>.008?1.+min(uCount-2.,floor(hash(cell*.731+vec2(19.17,3.71))*(uCount-1.))):0.;
  } else if(uOrder>.5){
    // Text order: the charset after its blank is read in sequence along each row, each row a few letters on, so words stay
    // legible. Every letter is there; the tone sets how strongly it shows, so the words fade out toward the field's quiet edges.
    float n=max(1.,uCount-1.);
    index=tone>.015?1.+mod(cell.x+cell.y*(floor(n*.38)+1.),n):0.;
    if(uWordCount>.5&&tone>.015){
      // One word a row, repeated with a space between, rows taking the words in turn and each a few letters along.
      int k=int(mod(cell.y,uWordCount));
      vec2 word=uWords[0];
      for(int i=1;i<8;i++)if(i==k)word=uWords[i];
      float at=mod(cell.x+cell.y*3.,word.y+1.);
      index=at<word.y?word.x+at:0.;
    }
  }
  vec3 hue=rgb/max(max(rgb.r,rgb.g),max(rgb.b,.03));
  hue=mix(vec3(dot(hue,vec3(.2126,.7152,.0722))),hue,uSaturation);
  vec3 base=uRampCount>1.5?rampAt(tone):uInk;
  vec3 ink=mix(base*mix(1.,.3+.7*tone,uRampCount>1.5?0.:uShade),clamp(hue*(.38+.62*tone),0.,1.),uSourceColor);
  // Scatter, text and inlay carry the tone in the ink's strength, which the pixel pass reads back as opacity or tile shade.
  if(uOrder>1.5||(uOrder>.5&&uMark==0)||uMark==17)ink=mix(uInk,hue,uSourceColor)*tone;
  vec3 lifted=uHighlightAuto>.5?ink/max(max(ink.r,ink.g),max(ink.b,.06)):uHighlight;
  ink=mix(ink,lifted,wake*.7);
  if(spot>0.)ink=mix(ink,clamp(rgb/max(max(rgb.r,rgb.g),max(rgb.b,.08))*(.45+.55*tone),0.,1.),spot);
  float underAlpha=max(uBackground.a,min(1.,max(glow.r,max(glow.g,glow.b))));
  vec3 under=min(uBackground.rgb*uBackground.a+glow,vec3(underAlpha));
  // Glyphs keep their atlas index, exact in 8 bits; the other marks keep the tone, and empty where the charset is blank.
  outInk=vec4(ink,uMark==0||uMark==17?index/255.:uMark==1?(tone>.003?tone:0.):index>0.?max(tone,1./255.):0.);
  outUnder=vec4(under,underAlpha);
  // Highlights carry most of the light, as a lens blooms: the tone squared, so mid tones glow a little and shadows not at all.
  float lit=outInk.a>0.?tone*tone:0.;
  outGlow=vec4(ink*lit,lit);
}\`,Nr=(e,t=[])=>{let n=qi(e),a=go(t);if(!a)return n;let i=(c,o,f,d=!1)=>{let m=c.indexOf(o);if(m<0||c.indexOf(o,m+1)>=0)throw new Error(\`The cell pass lost its effect anchor: \${o}\`);return d?c.slice(0,m)+f+c.slice(m):c.slice(0,m+o.length)+f+c.slice(m+o.length)},l=i(n,"void main(){",\`\${a.declarations}
\`,!0);return l=i(l,"float aspect=uResolution.x/uResolution.y;",\`
  vec2 pointer=uFxPointer.xy;float pointerOn=uFxPointer.z,motion=uFxPointer.w,time=uFxTime;
  vec3 fxInk=vec3(0.);float fxInkAmount=0.,fxGlyph=0.;\`),l=i(l,\`+drift;
\`,\`\${a.displace}
\`),l=i(l,"  tone*=1.-uVignette*",\`\${a.shade}
  tone=clamp(tone,0.,1.);
\`,!0),l=i(l,"+(flick>.5&&tone>.02?1.:0.));",\`
  if(tone>.008)index=clamp(index+floor(fxGlyph+.5),tone>.008?1.:0.,uCount-1.);\`),l=i(l,"ink=mix(ink,lifted,wake*.7);",\`
  ink=mix(ink,clamp(fxInk,0.,1.),clamp(fxInkAmount,0.,1.));\`),l},Vi=\`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uAtlas, uCells, uUnder;
uniform vec2 uResolution, uCell, uPitch;
uniform float uColumns, uDotScale, uSourceColor;
uniform vec2 uDir;
uniform int uMark;
// Inlay accents: share of tiles, letter shuffle span, a seed that steps a few times a second, charset length.
uniform vec4 uInlay;
// Line marks: pitch in cell heights, weight, the share of cells that sparkle.
uniform vec4 uLine;
uniform vec4 uFade;
// Finishing passes: bloom amount and radius in cells, scanlines, grain; chromatic split, curvature, time, rows per scanline pair.
uniform vec4 uPost, uPost2;
uniform sampler2D uGlow;
out vec4 outColor;
const float BAYER[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
uniform vec3 uRamp[6];
uniform float uRampCount;
// The gradient map: the tone run through the ramp's stops, evenly spaced, faintest first.
vec3 rampAt(float t){
  float x=clamp(t,0.,1.)*(uRampCount-1.);
  int i=int(min(floor(x),uRampCount-2.));
  vec3 a=uRamp[0],b=uRamp[1];
  for(int k=1;k<5;k++)if(k==i){a=uRamp[k];b=uRamp[k+1];}
  return mix(a,b,clamp(x-float(i),0.,1.));
}
// The Studio's print defaults: roughness .35, seed 7, registration .2 and its coral second ink. The screen angle is uDir (-35deg).
const float ROUGH=.35,SEED=7.;
const vec3 SECOND=vec3(.925,.404,.322);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// Coverage of a signed distance given in device pixels.
float cover(float d){return clamp(.5-d,0.,1.);}
float box(vec2 p,vec2 lo,vec2 hi){vec2 a=clamp(p-lo,0.,1.)*clamp(hi-p,0.,1.);return a.x*a.y;}
float disc(vec2 p,vec2 c,float r){return r>.05?cover(length(p-c)-r):0.;}
float ellipse(vec2 p,vec2 c,vec2 r,float a){vec2 d=p-c;d=vec2(cos(a)*d.x+sin(a)*d.y,-sin(a)*d.x+cos(a)*d.y);float k=length(d/r);return cover((k-1.)*min(r.x,r.y));}
// World-anchored parallel cuts across direction d: period and width in cell heights, so lines run on from cell to cell.
float cuts(vec2 w,vec2 d,float period,float width,float px){
  if(width<=0.)return 0.;
  float proj=dot(vec2(-d.y,d.x),w);
  return cover((abs(fract(proj/period+.5)-.5)*period-width*.5)*px);
}
// Lays an ink over what is already down, multiplying where they overlap, as transparent inks do on paper.
void lay(inout vec3 rgb,inout float a,vec3 c,float k){
  float next=a+k*(1.-a);
  rgb=next>0.?(rgb*a*(1.-k)+mix(c,rgb*c,a)*k)/next:c;
  a=next;
}
vec4 drawAt(vec2 frag){
  vec2 DIR=uDir;
  // The pitch is the atlas cell, or a fractional one under cellFit 'fill', where each glyph sits centred in its stretched cell.
  vec2 cell=floor(frag/uPitch);
  vec4 ink=texelFetch(uCells,ivec2(cell),0),under=texelFetch(uUnder,ivec2(cell),0);
  vec2 local=frag-cell*uPitch;
  float coverage;
  vec3 rgb=ink.rgb;
  // Scatter and inlay: the cell's strength, read back from its ink, and the ink itself at full strength.
  float strength=1.;
  if(uFade.w>.5){
    float top=max(rgb.r,max(rgb.g,rgb.b));
    strength=uSourceColor>.5?top:clamp(top/max(max(uFade.r,max(uFade.g,uFade.b)),.004),0.,1.);
    rgb=uSourceColor>.5?rgb/max(top,.004):uFade.rgb;
  }
  if(uMark==0||uMark==17){
    float index=floor(ink.a*255.+.5);
    // Inlay shuffle: every tiled cell takes a letter from the upper charset, traded for a neighbour a few times a second, so a
    // tiled body flickers through its letters rather than banding by tone; the tile's shade still carries the tone.
    float hs=hash(cell*.917+uInlay.z*1.37);
    if(uMark==17&&uInlay.y>0.&&index>0.&&(index>=uInlay.w*.62||strength>=.2))index=clamp(max(index,ceil(uInlay.w*.62)+1.)+floor((hs-.5)*(2.*uInlay.y+1.)),ceil(uInlay.w*.62),uInlay.w-1.);
    ivec2 tile=ivec2(int(mod(index,uColumns)),int(floor(index/uColumns)));
    vec2 texel=floor(local-floor((uPitch-uCell)*.5));
    coverage=all(greaterThanEqual(texel,vec2(0.)))&&all(lessThan(texel,uCell))?texelFetch(uAtlas,tile*ivec2(uCell)+ivec2(texel),0).a:0.;
    if(uMark==17){
      // Inlay: a gapped tile in the ink, lighter the denser the cell, with its character set into it in a darker shade. Faint
      // cells keep only the character, so a shape's edge frays into specks; empty cells show a hairline grid.
      vec2 p=local+.5;
      float gap=max(1.,floor(min(uPitch.x,uPitch.y)*.08+.5));
      float plate=index>0.?smoothstep(.2,.32,strength)*box(p,vec2(0.),uPitch-gap):0.;
      // Tile and letter are the ink at two strengths over whatever ground lies below, so the inlay reads on light and dark pages:
      // the tile strengthens with the tone and the letter is cut back toward the ground.
      float face=(.18+.8*smoothstep(.05,.8,strength))*plate;
      // With shuffle on, tiles also vary a little in shade, as worn inlay does.
      if(uInlay.y>0.)face*=.8+.34*hs;
      float speck=coverage*min(1.,strength*6.)*(1.-plate);
      float grid=index>0.?0.:(1.-box(p,vec2(0.),uPitch-1.))*.035;
      float a=mix(face,face*.22,coverage*plate)+speck;
      // Accents: a few lit tiles carry a coloured letter, a tinted tile or a white glint, picked afresh with the seed.
      float ha=hash(cell*1.31+uInlay.z*.71+vec2(7.3,1.9));
      if(plate>0.&&ha<uInlay.x){
        float pick=hash(cell+uInlay.z*2.11+vec2(3.1,8.7));
        vec3 hue=pick<.16?vec3(.86,.27,.27):pick<.3?vec3(.92,.55,.2):pick<.42?vec3(.9,.78,.25):pick<.58?vec3(.35,.72,.38):pick<.72?vec3(.3,.72,.8):pick<.84?vec3(.32,.42,.92):vec3(.66,.42,.86);
        float kind=ha/uInlay.x;
        if(kind<.55){float k=coverage*plate;rgb=mix(rgb,hue,k);a=mix(a,1.,k);}
        else if(kind<.88){rgb=mix(rgb,hue,.55);}
        else{float k=coverage*plate;rgb=mix(rgb,vec3(1.),1.-k);a=mix(max(a,.96),face*.3,k);}
      }
      coverage=a>0.?a:grid;
    } else coverage*=strength;
  } else if(uMark==1){
    // Halftone: dot area follows tone, so midtones read true; edges are antialiased to one device pixel.
    float r=sqrt(ink.a)*min(uPitch.x,uPitch.y)*.5*uDotScale;
    coverage=ink.a>.003?clamp(r-length(local-uPitch*.5)+.5,0.,1.):0.;
  } else if(ink.a<=0.){
    coverage=0.;
  } else {
    float tone=ink.a,side=min(uPitch.x,uPitch.y);
    vec2 q=local/uPitch,c=uPitch*.5,p=local+.5;
    // Tiles fade with the tone in one ink, as the Studio's do; in source colour the colour already carries it.
    float fade=uSourceColor>.5?1.:tone,gap=max(.5,uPitch.x*.06),grain=hash(cell+SEED);
    vec2 w=(cell+q)*uPitch/uPitch.y;
    if(uMark==2)coverage=fade;
    else if(uMark==3)coverage=box(p,vec2(0.),uPitch-gap)*fade;
    else if(uMark==4){
      // Lego: a gapped brick, lit from above, with a raised stud ringed by its shadow.
      coverage=box(p,vec2(0.),uPitch-gap)*fade;
      rgb*=1.06-.14*q.y;
      float r=side*.28,d=length(local-c)-r,lit=clamp(dot(c-local,vec2(.6,.8))/r,-1.,1.);
      rgb=mix(rgb,mix(rgb,vec3(1.),.2+.12*lit),cover(d));
      rgb=mix(rgb,rgb*.72,cover(abs(d)-max(.5,side*.04)));
    } else if(uMark==5){
      // Voxel: an isometric cube; top, left and right faces at full, .72 and .42 strength.
      float h=.5*abs(q.x-.5);
      coverage=cover(-min(q.y-h,1.-h-q.y)*uPitch.y)*cover(-min(q.x,1.-q.x)*uPitch.x);
      coverage*=mix(q.x<.5?.72:.42,1.,cover((q.y-(.5-h))*uPitch.y))*fade;
    } else if(uMark==6){
      // Disco: a gapped mirror tile, its upper facet catching light and its lower in shade.
      coverage=box(p,vec2(0.),uPitch-gap)*fade;
      rgb=q.y<.35?mix(rgb,vec3(1.),.1+grain*.25):q.y>.65?rgb*.75:rgb;
    } else if(uMark==18){
      // Tick: a printed glow. A smooth wash carries the light; over it every cell holds one short upright tick whose strength
      // steps through four levels by a 4x4 ordered threshold, so the mid tones read as a crisp dither of ticks that brightens
      // toward the light and melts into the wash at its core. With a ramp the wash runs through it and the ticks sit a step up.
      ivec2 b=ivec2(mod(cell,4.));
      float th=(BAYER[b.y*4+b.x]+.5)/16.;
      float tw=max(1.,floor(uPitch.x*.28+.5)),tl=max(2.,floor(uPitch.y*.46+.5));
      vec2 lo=floor(c-vec2(tw,tl)*.5);
      float bar=box(p,lo,lo+vec2(tw,tl));
      float lvl=clamp(floor(tone*4.+th)/4.,0.,1.);
      float melt=1.-smoothstep(.7,.96,tone);
      float at=bar*melt*(.42+.58*lvl);
      bool ramped=uRampCount>1.5&&uSourceColor<.5;
      float aw=ramped?pow(smoothstep(.08,.88,tone),1.4):tone*tone*.92;
      vec3 W=ramped?rampAt(tone):rgb,T=ramped?rampAt(min(1.,lvl+.38)):rgb;
      float a=at+aw*(1.-at);
      rgb=a>0.?(T*at+W*aw*(1.-at))/a:W;
      coverage=a;
    } else if(uMark==19){
      // Bayer: one gapped square a cell, on or off by a 4x4 ordered threshold at two strengths, so a picture steps through
      // empty, half and full squares in the brand's tones, as pixel-dithered art does.
      ivec2 b=ivec2(mod(cell,4.));
      float th=(BAYER[b.y*4+b.x]+.5)/16.,g=max(1.,floor(min(uPitch.x,uPitch.y)*(1.-uDotScale)+.5));
      float lvl=tone>.5+th*.5?1.:tone>th*.5?.5:0.;
      // An empty cell keeps a small faint square, so the ground reads as a dot grid that the picture fills.
      vec2 d=floor(c-max(1.,floor(min(uPitch.x,uPitch.y)*.3))*.5);
      coverage=lvl>0.?box(p,vec2(0.),uPitch-g)*lvl:box(p,d,d+max(1.,floor(min(uPitch.x,uPitch.y)*.3)))*.35;
    } else if(uMark==7){
      // Dither: an ordered 4x4 Bayer screen at about five dots a cell, lit where the cell's tone passes the threshold.
      ivec2 b=ivec2(mod(floor(frag/max(1.,floor(side/5.))),4.));
      coverage=tone>(BAYER[b.y*4+b.x]+.5)/16.?1.:0.;
    } else if(uMark==8){
      // Hex: a flat-topped hexagon filling the cell.
      vec2 h=abs((local-c)/(uPitch*.49));
      coverage=cover(max(h.y-.866,h.x*.866+h.y*.5-.866)*side*.49)*fade;
    } else if(uMark==9){
      // LED: a round lamp with a soft halo and a specular glint, separated by an unlit matrix.
      float r=side*.39,d=length(local-c);
      coverage=max(cover(d-r),.3*exp(-pow(max(0.,d-r)/(side*.12),2.)))*fade;
      rgb=mix(rgb,vec3(1.),.35*disc(local,uPitch*vec2(.43,.4),side*.11));
    } else if(uMark==10){
      // CMYK: the cell's hue separated into offset cyan, magenta and yellow dots, each sized by its share of the tone. The
      // key screen carries the neutral share in the ink's own lightness, since a light ink on a dark page has no black.
      float top=max(rgb.r,max(rgb.g,rgb.b)),low=min(rgb.r,min(rgb.g,rgb.b));
      vec3 cmy=(top-rgb)/max(top,.001);
      float a=0.;vec3 col=vec3(1.);
      lay(col,a,vec3(top),disc(local,c,side*.48*sqrt(tone*low/max(top,.001))));
      lay(col,a,vec3(0.,1.,1.),disc(local,uPitch*vec2(.36,.36),side*.48*sqrt(tone*cmy.x)));
      lay(col,a,vec3(1.,0.,1.),disc(local,uPitch*vec2(.64,.36),side*.48*sqrt(tone*cmy.y)));
      lay(col,a,vec3(1.,1.,0.),disc(local,uPitch*vec2(.5,.66),side*.48*sqrt(tone*cmy.z)));
      rgb=col;coverage=a;
    } else if(uMark==11||uMark==16){
      // Stipple and pointillism: four jittered marks a cell, their size following the tone.
      coverage=0.;vec3 col=rgb;
      for(int m=0;m<4;m++){
        vec2 o=vec2(float(m%2),float(m/2));
        float j=hash(cell*2.+o+SEED),jy=hash(cell+o*11.+SEED+1.);
        vec2 at=((o+.5)/2.+(vec2(j,jy)-.5)*ROUGH*.28)*uPitch;
        float r=min(min(min(at.x,uPitch.x-at.x),min(at.y,uPitch.y-at.y)),side*min(.245,.21*sqrt(tone)*(1.-ROUGH*j*.35)));
        float k=uMark==11?disc(local,at,r):ellipse(local,at,vec2(r,r*.64),j*3.14159);
        if(uMark==16&&k>coverage)col=uSourceColor>.5?clamp(rgb+(j-.5)*ROUGH*.25*vec3(1.,-.4,-1.),0.,1.):rgb*(1.+(j-.5)*ROUGH*.5);
        coverage=max(coverage,k);
      }
      rgb=col;
    } else if(uMark==12||uMark==13){
      // Engraving and crosshatch: parallel cuts whose weight follows the tone; crossings join only in the darker tones.
      float cv=tone*(1.-ROUGH*grain*.3),px=uPitch.y,P=uLine.x,W=uLine.y*.72*P;
      coverage=cuts(w,DIR,P,min(.94*P,W*cv),px);
      if(uMark==13){
        coverage=max(coverage,cuts(w,vec2(-DIR.y,DIR.x),P,min(.94*P,W*max(0.,cv*1.5-.3)),px)*step(.2,cv));
        coverage=max(coverage,cuts(w,normalize(DIR+vec2(-DIR.y,DIR.x)),P,min(.94*P,W*max(0.,cv*2.-1.2)),px)*step(.6,cv));
      }
      // Sparkle: now and then a lit cell catches a small bright square, picked afresh a few times a second.
      if(uLine.z>0.&&tone>.2&&hash(cell*1.7+uInlay.z*.53)<uLine.z){float sq=max(1.,floor(side*.3+.5));vec2 lo=floor(c-sq*.5);float k=box(p,lo,lo+sq);coverage=max(coverage,k);rgb=mix(rgb,vec3(1.),k*.6);}
    } else if(uMark==14){
      // Woodblock: broad carved bands in five stepped weights, their edges wavering along the grain.
      float cv=ceil(tone*(1.-ROUGH*grain*.3)*5.)/5.,width=min(.94,.72*cv);
      float proj=dot(vec2(-DIR.y,DIR.x),w),line=floor(proj+.5),along=dot(DIR,w);
      float cut=sin(along*5.3+line*1.9+SEED)*.5+sin(along*13.1+line)*.25;
      coverage=cover((abs(proj-line)-width*.5*(1.+ROUGH*cut*.5))*uPitch.y);
    } else if(uMark==15){
      // Risograph: two offset screens, the main ink and the coral second ink, misregistered along the screen angle.
      float split=uSourceColor>.5?clamp(.5+(rgb.r-rgb.b)*.5,0.,1.):.5,r=side*min(.48,.44*sqrt(tone));
      float a=0.;vec3 col=rgb;
      lay(col,a,rgb,disc(local,c,r*sqrt(.35+(1.-split)*.65)));
      lay(col,a,SECOND,disc(local,c+DIR*.2*.38*side,r*sqrt(.3+split*.7)*(1.-ROUGH*hash(cell+SEED+13.)*.3)));
      rgb=col;coverage=a;
    } else coverage=0.;
  }
  return vec4(rgb*coverage+under.rgb*(1.-coverage),coverage+under.a*(1.-coverage));
}
void main(){
  vec2 frag=vec2(gl_FragCoord.x,uResolution.y-gl_FragCoord.y);
  if(uPost2.y>0.){
    // Curvature: the picture bows outward as on a tube, normalised so its corners stay near the frame; outside it is empty.
    vec2 q=frag/uResolution-.5;
    float k=uPost2.y*.5;
    q=q*(1.+k*dot(q,q)*vec2(1.,1.))/(1.+k*.5);
    frag=(q+.5)*uResolution;
    if(frag.x<0.||frag.y<0.||frag.x>=uResolution.x||frag.y>=uResolution.y){outColor=vec4(0.);return;}
  }
  vec4 c=drawAt(frag);
  if(uPost2.x>0.){
    // Chromatic split: red and blue drawn a little apart, more toward the edges.
    vec2 q=frag/uResolution-.5,d=q*dot(q,q)*uPost2.x*uResolution.y*.08+normalize(q+1e-5)*uPost2.x*1.5;
    vec4 r=drawAt(clamp(frag+d,vec2(0.),uResolution-1.)),b=drawAt(clamp(frag-d,vec2(0.),uResolution-1.));
    c=vec4(r.r,c.g,b.b,max(c.a,max(r.a,b.a)));
  }
  if(uPost.x>0.){
    // Bloom: the cells' light, blurred through its mip chain at two radii, laid over in screen-like fashion.
    vec2 uv=frag/uPitch/vec2(textureSize(uGlow,0));
    float l=log2(max(uPost.y,.5));
    vec3 g=textureLod(uGlow,uv,l).rgb*.55+textureLod(uGlow,uv,l+1.5).rgb*.45;
    vec3 add=g*uPost.x;
    c.rgb=c.rgb+add*(1.-c.rgb*.5);
    c.a=max(c.a,min(1.,max(add.r,max(add.g,add.b))));
  }
  if(uPost.z>0.){
    // Scanlines: two thin dark bands a text row, as on a tube.
    float s=.5-.5*cos(frag.y*6.2831853*uPost2.w/uPitch.y);
    c.rgb*=1.-uPost.z*.45*s;
  }
  if(uPost.w>0.){
    // Film grain, new each frame, in the drawn light only so a transparent ground stays clear.
    float n=hash(floor(frag)+fract(uPost2.z*7.13)*vec2(91.7,37.3))-.5;
    c.rgb=clamp(c.rgb+n*uPost.w*.22*c.a,0.,1.);
  }
  outColor=c;
}\`,xo=new Map;function fr(e,t=!1){let n=\`\${e}\${t?"p":""}\`,a=xo.get(n);return a||(a=Vi.replace("uniform int uMark;",\`const int uMark=\${e};\`),t||(a=a.replace("uniform vec4 uPost, uPost2;","const vec4 uPost=vec4(0.), uPost2=vec4(0.,0.,0.,2.);")),xo.set(n,a)),a}var yt=\`#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uTexel;
out vec4 outColor;
vec2 here(){return gl_FragCoord.xy*uTexel;}
\`,ji=yt+\`
uniform sampler2D uVelocity;
uniform vec2 uFrom, uTo, uForce;
uniform float uAspect, uRadius;
float segment(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.);return length(pa-ba*h);}
void main(){
  vec2 uv=here(),scale=vec2(uAspect,1.);
  float d=segment(uv*scale,uFrom*scale,uTo*scale);
  outColor=vec4(texture(uVelocity,uv).xy+uForce*exp(-d*d/(uRadius*uRadius)),0.,1.);
}\`,$i=yt+\`
uniform sampler2D uVelocity;
void main(){
  vec2 uv=here();
  float l=texture(uVelocity,uv-vec2(uTexel.x,0.)).y,r=texture(uVelocity,uv+vec2(uTexel.x,0.)).y;
  float t=texture(uVelocity,uv+vec2(0.,uTexel.y)).x,b=texture(uVelocity,uv-vec2(0.,uTexel.y)).x;
  outColor=vec4(.5*(r-l-t+b),0.,0.,1.);
}\`,Ki=yt+\`
uniform sampler2D uVelocity, uCurl;
uniform float uStrength, uDt;
void main(){
  vec2 uv=here();
  float l=texture(uCurl,uv-vec2(uTexel.x,0.)).x,r=texture(uCurl,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uCurl,uv+vec2(0.,uTexel.y)).x,b=texture(uCurl,uv-vec2(0.,uTexel.y)).x,c=texture(uCurl,uv).x;
  vec2 force=.5*vec2(abs(t)-abs(b),abs(r)-abs(l));
  force=force/(length(force)+1e-4)*uStrength*c;
  force.y=-force.y;
  outColor=vec4(clamp(texture(uVelocity,uv).xy+force*uDt,-1000.,1000.),0.,1.);
}\`,Yi=yt+\`
uniform sampler2D uVelocity;
void main(){
  vec2 uv=here(),c=texture(uVelocity,uv).xy;
  float l=texture(uVelocity,uv-vec2(uTexel.x,0.)).x,r=texture(uVelocity,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uVelocity,uv+vec2(0.,uTexel.y)).y,b=texture(uVelocity,uv-vec2(0.,uTexel.y)).y;
  if(uv.x-uTexel.x<0.)l=-c.x;
  if(uv.x+uTexel.x>1.)r=-c.x;
  if(uv.y+uTexel.y>1.)t=-c.y;
  if(uv.y-uTexel.y<0.)b=-c.y;
  outColor=vec4(.5*(r-l+t-b),0.,0.,1.);
}\`,Qi=yt+\`
uniform sampler2D uSource;
uniform float uAmount;
void main(){outColor=vec4(texture(uSource,here()).x*uAmount,0.,0.,1.);}\`,Zi=yt+\`
uniform sampler2D uPressure, uDivergence;
void main(){
  vec2 uv=here();
  float l=texture(uPressure,uv-vec2(uTexel.x,0.)).x,r=texture(uPressure,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uPressure,uv+vec2(0.,uTexel.y)).x,b=texture(uPressure,uv-vec2(0.,uTexel.y)).x;
  outColor=vec4((l+r+b+t-texture(uDivergence,uv).x)*.25,0.,0.,1.);
}\`,Ji=yt+\`
uniform sampler2D uPressure, uVelocity;
void main(){
  vec2 uv=here();
  float l=texture(uPressure,uv-vec2(uTexel.x,0.)).x,r=texture(uPressure,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uPressure,uv+vec2(0.,uTexel.y)).x,b=texture(uPressure,uv-vec2(0.,uTexel.y)).x;
  outColor=vec4(texture(uVelocity,uv).xy-vec2(r-l,t-b),0.,1.);
}\`,el=yt+\`
uniform sampler2D uVelocity;
uniform float uDt, uDissipation;
void main(){
  vec2 uv=here();
  vec2 back=uv-uDt*texture(uVelocity,uv).xy*uTexel;
  outColor=vec4(texture(uVelocity,back).xy/(1.+uDissipation*uDt),0.,1.);
}\`,tl=20;function To(e,t,n){let a={splat:t(ji),curl:t($i),vorticity:t(Ki),divergence:t(Yi),fade:t(Qi),pressure:t(Zi),gradient:t(Ji),advect:t(el)},i=Object.values(a),l=0,c=0,o=[],f=[],d=null,m=null,g=A=>{let r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,A),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,A),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,l,c,0,e.RGBA,e.HALF_FLOAT,null);let E=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,E),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE?(e.deleteFramebuffer(E),e.deleteTexture(r),null):(e.viewport(0,0,l,c),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT),{texture:r,buffer:E})},w=A=>{A&&(e.deleteTexture(A.texture),e.deleteFramebuffer(A.buffer))},T=()=>{[...o,...f,d,m].forEach(w),o=[],f=[],d=m=null},M=(A,r)=>{let E=A.locations;return e.useProgram(A.program),e.bindFramebuffer(e.FRAMEBUFFER,r.buffer),e.uniform2f(E.uTexel,1/l,1/c),E},x=(A,r,E,L)=>{e.activeTexture(e.TEXTURE0+E),e.bindTexture(e.TEXTURE_2D,L),e.uniform1i(A[r],E)},F=()=>e.drawArrays(e.TRIANGLES,0,3),v=A=>{let r=A[0];A[0]=A[1],A[1]=r};return{resize(A,r){T(),l=A,c=r;let E=[g(e.LINEAR),g(e.LINEAR),g(e.NEAREST),g(e.NEAREST),g(e.NEAREST),g(e.NEAREST)];return e.bindFramebuffer(e.FRAMEBUFFER,null),E.some(L=>!L)?(E.forEach(w),!1):(o=[E[0],E[1]],f=[E[2],E[3]],d=E[4],m=E[5],!0)},ready(){return i.every(n)},step(A,r){if(!o.length||!d||!m)return;e.viewport(0,0,l,c);let E;A&&(E=M(a.splat,o[1]),x(E,"uVelocity",0,o[0].texture),e.uniform2f(E.uFrom,A.from[0],A.from[1]),e.uniform2f(E.uTo,A.to[0],A.to[1]),e.uniform2f(E.uForce,A.force[0],A.force[1]),e.uniform1f(E.uAspect,r.aspect),e.uniform1f(E.uRadius,r.radius),F(),v(o)),r.curl>0&&(E=M(a.curl,m),x(E,"uVelocity",0,o[0].texture),F(),E=M(a.vorticity,o[1]),x(E,"uVelocity",0,o[0].texture),x(E,"uCurl",1,m.texture),e.uniform1f(E.uStrength,r.curl),e.uniform1f(E.uDt,r.dt),F(),v(o)),E=M(a.divergence,d),x(E,"uVelocity",0,o[0].texture),F(),E=M(a.fade,f[1]),x(E,"uSource",0,f[0].texture),e.uniform1f(E.uAmount,.8),F(),v(f);for(let L=0;L<tl;L++)E=M(a.pressure,f[1]),x(E,"uPressure",0,f[0].texture),x(E,"uDivergence",1,d.texture),F(),v(f);E=M(a.gradient,o[1]),x(E,"uPressure",0,f[0].texture),x(E,"uVelocity",1,o[0].texture),F(),v(o),E=M(a.advect,o[1]),x(E,"uVelocity",0,o[0].texture),e.uniform1f(E.uDt,r.dt),e.uniform1f(E.uDissipation,r.dissipation),F(),v(o),e.bindFramebuffer(e.FRAMEBUFFER,null)},get velocity(){return o[0]?.texture??null},get size(){return[l,c]},release:T,dispose(){T(),i.forEach(({program:A})=>e.deleteProgram(A))}}}function Hr(e,t,n){let a=0;for(;Math.max(e>>a,t>>a)>n&&e>>a+1>=1&&t>>a+1>=1;)a++;return{level:a,width:Math.max(1,e>>a),height:Math.max(1,t>>a)}}function Fo(e){let t=null,n=null,a=null,i=0,l=0,c=0,o=!1,f=null,d=-1;return{get pending(){return!!a},request(m,g,w,T){if(a||o||!g||!w)return!1;let M=Hr(g,w,T);try{t??(t=e.createFramebuffer()),n??(n=e.createBuffer());let x=e.getParameter(e.FRAMEBUFFER_BINDING);if(e.bindFramebuffer(e.FRAMEBUFFER,t),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,m,M.level),f!==m||d!==M.level){if(e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)return e.bindFramebuffer(e.FRAMEBUFFER,x),o=!0,!1;f=m,d=M.level}let F=M.width*M.height*4;return e.bindBuffer(e.PIXEL_PACK_BUFFER,n),F!==i&&(e.bufferData(e.PIXEL_PACK_BUFFER,F,e.STREAM_READ),i=F),e.pixelStorei(e.PACK_ALIGNMENT,4),e.readPixels(0,0,M.width,M.height,e.RGBA,e.UNSIGNED_BYTE,0),e.bindBuffer(e.PIXEL_PACK_BUFFER,null),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,null,0),e.bindFramebuffer(e.FRAMEBUFFER,x),a=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0),e.flush(),l=M.width,c=M.height,!!a}catch{return o=!0,!1}},poll(){if(!a)return null;let m=e.clientWaitSync(a,0,0);if(m!==e.ALREADY_SIGNALED&&m!==e.CONDITION_SATISFIED)return m===e.WAIT_FAILED&&(e.deleteSync(a),a=null,o=!0),null;e.deleteSync(a),a=null;let g=new Uint8Array(l*c*4);return e.bindBuffer(e.PIXEL_PACK_BUFFER,n),e.getBufferSubData(e.PIXEL_PACK_BUFFER,0,g),e.bindBuffer(e.PIXEL_PACK_BUFFER,null),{data:g,width:l,height:c}},dispose(){a&&e.deleteSync(a),t&&e.deleteFramebuffer(t),n&&e.deleteBuffer(n),a=t=n=null}}}var rl=\`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}\`,wo=\`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uSource;
uniform int uLevel;
float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
\`,nl=\`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uSource;
uniform int uLevel, uWidth;
void main(){
  vec4 c=texelFetch(uSource,ivec2(gl_VertexID%uWidth,gl_VertexID/uWidth),uLevel);
  float bin=floor(dot(c.rgb,vec3(.2126,.7152,.0722))*255.+.5);
  gl_Position=c.a*255.<8.?vec4(2.,2.,0.,1.):vec4((bin+.5)/128.-1.,0.,0.,1.);
  gl_PointSize=1.;
}\`,al=\`#version 300 es
precision highp float;
out vec4 o;
void main(){ o=vec4(1.); }\`,ol=\`#version 300 es
precision highp float;
uniform sampler2D uHistogram;
out vec4 o;
void main(){
  float count=0.;
  for(int v=0;v<256;v++)count+=texelFetch(uHistogram,ivec2(v,0),0).r;
  if(count<.5){o=vec4(0.,1.,0.,1.);return;}
  float low=1.,high=1.,seen=0.;bool lowFound=false;
  for(int v=0;v<256;v++){
    seen+=texelFetch(uHistogram,ivec2(v,0),0).r;
    if(!lowFound&&seen>=count*.02){low=float(v)/255.;lowFound=true;}
    if(seen>=count*.98){high=float(v)/255.;break;}
  }
  o=high-low<.08?vec4(0.,1.,0.,1.):vec4(low,high,0.,1.);
}\`,il=\`\${wo}
uniform ivec2 uSize;
out vec4 o;
void main(){
  int ring=max(1,int(floor(float(min(uSize.x,uSize.y))*.03+.5)));
  float clear=0.,sum=0.,square=0.,count=0.;
  for(int y=0;y<128;y++){
    if(y>=uSize.y)break;
    for(int x=0;x<128;x++){
      if(x>=uSize.x)break;
      vec4 c=texelFetch(uSource,ivec2(x,y),uLevel);
      if(c.a*255.<249.5)clear+=1.;
      if(x>=ring&&y>=ring&&x<uSize.x-ring&&y<uSize.y-ring)continue;
      float l=lum(c.rgb);sum+=l;square+=l*l;count+=1.;
    }
  }
  float ground=sum/max(1.,count);
  o=vec4(clear/float(uSize.x*uSize.y),ground,sqrt(max(0.,square/max(1.,count)-ground*ground)),1.);
}\`,ll=\`\${wo}
uniform sampler2D uStats;
out vec4 o;
void main(){
  vec4 stats=texelFetch(uStats,ivec2(0),0);
  vec4 c=texelFetch(uSource,ivec2(gl_FragCoord.xy),uLevel);
  if(stats.x>.01){o=vec4(0.,0.,0.,c.a);return;}
  if(stats.z>=.07){o=vec4(1.,0.,0.,1.);return;}
  float t=clamp((abs(lum(c.rgb)-stats.y)-.035)/.12,0.,1.);
  o=vec4(0.,0.,0.,t*t*(3.-2.*t));
}\`,sl=\`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uImage;
uniform ivec2 uStep;
uniform int uRadius;
out vec4 o;
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy),last=textureSize(uImage,0)-1;
  float sum=0.,total=0.;
  for(int k=-16;k<=16;k++){
    if(k<-2*uRadius||k>2*uRadius)continue;
    float w=float(2*uRadius+1-abs(k));
    sum+=texelFetch(uImage,clamp(at+uStep*k,ivec2(0),last),0).a*w;total+=w;
  }
  o=vec4(texelFetch(uImage,at,0).r,0.,0.,sum/total);
}\`,Qn=new WeakMap,ko=e=>{Qn.delete(e)};function Ao(e){if(!e.getExtension("EXT_color_buffer_float")||!e.getExtension("EXT_float_blend"))return null;let t=(v,A=rl)=>{let r=(re,J)=>{let ne=e.createShader(re);return e.shaderSource(ne,J),e.compileShader(ne),ne},E=e.createProgram(),L=r(e.VERTEX_SHADER,A),Y=r(e.FRAGMENT_SHADER,v);if(e.attachShader(E,L),e.attachShader(E,Y),e.linkProgram(E),e.deleteShader(L),e.deleteShader(Y),!e.getProgramParameter(E,e.LINK_STATUS))return e.deleteProgram(E),null;let Q=new Map;return{program:E,at:re=>(Q.has(re)||Q.set(re,e.getUniformLocation(E,re)),Q.get(re))}},n=Qn.get(e);n||Qn.set(e,n=new Map);let a=n,i=(v,A)=>{let r=a.get(v);if(r)return r;let E=A();if(!E)throw new Error("The glyph field could not build its GPU measure.");return a.set(v,E),E},l=[],c=(v,A,r,E)=>{let L=e.createTexture(),Y=e.createFramebuffer();e.bindTexture(e.TEXTURE_2D,L);for(let[re,J]of[[e.TEXTURE_MIN_FILTER,E],[e.TEXTURE_MAG_FILTER,E],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE]])e.texParameteri(e.TEXTURE_2D,re,J);let Q={texture:L,buffer:Y,width:0,height:0,format:v,type:A,base:r};return l.push(Q),Q},o=(v,A,r)=>{let E=v;v.width===A&&v.height===r||(v.width=A,v.height=r,e.bindTexture(e.TEXTURE_2D,v.texture),e.texImage2D(e.TEXTURE_2D,0,E.format,A,r,0,E.base,E.type,null),e.bindFramebuffer(e.FRAMEBUFFER,v.buffer),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,v.texture,0))},f=null,d=null,m=null,g=null,w=null,T=null,M=e.createVertexArray(),x=(v,A)=>{e.bindFramebuffer(e.FRAMEBUFFER,A.buffer),e.viewport(0,0,A.width,A.height),e.useProgram(v.program)},F=(v,A,r)=>{e.activeTexture(e.TEXTURE11),e.bindTexture(e.TEXTURE_2D,v),e.uniform1i(A.at(r),11)};return{get levels(){return d?.texture??null},get scope(){return T?.texture??null},measureLevels(v,A,r){let E=Hr(A,r,128),L=i("histogram",()=>t(al,nl)),Y=i("levels",()=>t(ol));f??(f=c(e.R32F,e.FLOAT,e.RED,e.NEAREST)),d??(d=c(e.RGBA32F,e.FLOAT,e.RGBA,e.NEAREST)),o(f,256,1),o(d,1,1),x(L,f),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),F(v,L,"uSource"),e.uniform1i(L.at("uLevel"),E.level),e.uniform1i(L.at("uWidth"),E.width),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.bindVertexArray(M),e.drawArrays(e.POINTS,0,E.width*E.height),e.disable(e.BLEND),x(Y,d),F(f.texture,Y,"uHistogram"),e.drawArrays(e.TRIANGLES,0,3)},measureScope(v,A,r){let E=Hr(A,r,128),L=Math.min(128,E.width),Y=Math.min(128,E.height),Q=i("stats",()=>t(il)),re=i("subject",()=>t(ll)),J=i("blur",()=>t(sl));m??(m=c(e.RGBA32F,e.FLOAT,e.RGBA,e.NEAREST)),g??(g=c(e.RGBA8,e.UNSIGNED_BYTE,e.RGBA,e.NEAREST)),w??(w=c(e.RGBA8,e.UNSIGNED_BYTE,e.RGBA,e.NEAREST)),T??(T=c(e.RGBA8,e.UNSIGNED_BYTE,e.RGBA,e.LINEAR)),o(m,1,1),o(g,L,Y),o(w,L,Y),o(T,L,Y),e.bindVertexArray(M),x(Q,m),F(v,Q,"uSource"),e.uniform1i(Q.at("uLevel"),E.level),e.uniform2i(Q.at("uSize"),L,Y),e.drawArrays(e.TRIANGLES,0,3),x(re,g),F(v,re,"uSource"),e.uniform1i(re.at("uLevel"),E.level),e.activeTexture(e.TEXTURE12),e.bindTexture(e.TEXTURE_2D,m.texture),e.uniform1i(re.at("uStats"),12),e.drawArrays(e.TRIANGLES,0,3);let ne=Math.min(8,Math.max(1,Math.round(Math.min(L,Y)*.02)));x(J,w),F(g.texture,J,"uImage"),e.uniform2i(J.at("uStep"),1,0),e.uniform1i(J.at("uRadius"),ne),e.drawArrays(e.TRIANGLES,0,3),x(J,T),F(w.texture,J,"uImage"),e.uniform2i(J.at("uStep"),0,1),e.drawArrays(e.TRIANGLES,0,3)},dispose(){for(let v of l)e.deleteTexture(v.texture),e.deleteFramebuffer(v.buffer);M&&e.deleteVertexArray(M),l.length=0,f=d=m=g=w=T=null}}}var cl=\`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}\`,Yt=new Set,Ro=new Set,Et=0,ra=0,So=null,Vr=120,No=new Float64Array(Vr),Qt=0,Ho=(e=Qt)=>{let t=Math.min(e,Qt),n=new Array(t);for(let a=0;a<t;a++)n[a]=No[(pr-t+a)%Vr];return n},Kt=0,pr=0,mr=1,Xr=0,Lo=0;function ul(e){Et=0,Kt&&e>Kt&&(No[pr%Vr]=e-Kt,pr++,Qt<Vr&&Qt++),Kt=e,ra=performance.now();let t=Yt;Yt=Ro,Ro=t;for(let a of t)try{a(e)}catch(i){typeof console<"u"&&console.error(i)}t.clear(),Mt?.endFrame(e);let n=performance.now()-ra;if(Xr=Xr*.9+n*.1,e-Lo>500){Lo=e;let a=zo(),i=!!Mt?.overloaded;(Xr>a*.5||i)&&mr<3?mr++:Xr<a*.2&&!i&&mr>1&&mr--}Yt.size||(Kt=0)}var Xo=()=>mr;function aa(e){Yt.add(e),Et&&So!==requestAnimationFrame&&(Et=0),Et||(So=requestAnimationFrame,Et=requestAnimationFrame(ul))}function oa(e){Yt.delete(e),!Yt.size&&Et&&(cancelAnimationFrame(Et),Et=0,Kt=0)}var Co=1e3/60,_o=-1/0;function zo(){if(Qt<20)return 1e3/60;if(pr-_o<15)return Co;_o=pr;let e=Ho().sort((t,n)=>t-n);return Co=Math.min(1e3/60,Math.max(1e3/360,e[Math.floor(e.length*.2)]))}var gr=new Set,ia=new Set,la=new Set,qo=new Set,sa=new Set,Zn=!1,Po=null,Jn=null,ea=null,zr=null,Do=e=>{let t=null;for(let n of gr){if(n.target===window){(!n.near||n.near()||n.inside)&&n.move(e);continue}t??(t=e.composedPath()),t.includes(n.target)?(n.inside=!0,n.move(e)):n.inside&&(n.inside=!1,n.leave())}},fl=()=>{for(let e of gr)e.inside=!1,e.leave()},hl=()=>{for(let e of[...ia])e()},dl=()=>{for(let e of[...la])e()},Go=()=>{for(let e of[...qo])e()},ml=e=>{for(let t of[...sa])t(e)},pl=()=>typeof document>"u"?void 0:document.fonts;function Io(){let e=gr.size+ia.size+la.size+qo.size+sa.size>0;if(typeof document>"u"||(Po!==document&&(Zn=!1,Po=document,Jn=ea=null,zr=null),e===Zn))return;Zn=e;let t=e?"addEventListener":"removeEventListener";if(typeof window<"u"&&(window[t]?.("pointermove",Do,{capture:!0,passive:!0}),window[t]?.("pointerdown",Do,{capture:!0,passive:!0})),document[t]?.("pointerleave",fl),document[t]?.("visibilitychange",hl),pl()?.[t]?.("loadingdone",ml),Jn??(Jn=typeof matchMedia=="function"?matchMedia("(prefers-reduced-motion: reduce)"):null),ea??(ea=typeof matchMedia=="function"?matchMedia("(prefers-color-scheme: dark)"):null),Jn?.[t]?.("change",dl),ea?.[t]?.("change",Go),e){zr??(zr=typeof MutationObserver=="function"?new MutationObserver(Go):null);for(let n of[document.documentElement,document.body])n&&zr?.observe(n,{attributes:!0,attributeFilter:["class","data-theme","data-mode","style"]})}else zr?.disconnect()}var br=(e,t)=>(e.add(t),Io(),()=>{e.delete(t)&&Io()});function Vo(e){let t=e.target;if(typeof window>"u"||t===window||typeof document>"u")return br(gr,e);let n=t,a=n.getRootNode?.();if(n.ownerDocument===document&&(!a||a===document))return br(gr,e);let i=e.move,l=()=>e.leave();return n.addEventListener("pointermove",i,{passive:!0}),n.addEventListener("pointerdown",i,{passive:!0}),n.addEventListener("pointerleave",l),()=>{n.removeEventListener("pointermove",i),n.removeEventListener("pointerdown",i),n.removeEventListener("pointerleave",l)}}var jo=e=>br(ia,e),$o=e=>br(la,e);var Ko=e=>br(sa,e),hr=new Map,dr=null,ta=new Map,Yo=e=>t=>{for(let n of t)for(let a of[...e.get(n.target)??[]])a(n)},Qo=(e,t,n)=>{let a=e.get(t);return a?(a.add(n),!1):(e.set(t,new Set([n])),!0)},Zo=(e,t,n)=>{let a=e.get(t);return!a?.delete(n)||a.size?!1:(e.delete(t),!0)};function jr(e,t){return typeof ResizeObserver!="function"?()=>{}:(dr??(dr=new ResizeObserver(Yo(hr))),Qo(hr,e,t)?dr.observe(e):queueMicrotask(()=>{hr.get(e)?.has(t)&&t({target:e})}),()=>{Zo(hr,e,t)&&dr?.unobserve(e),hr.size||(dr?.disconnect(),dr=null)})}function Jo(e,t,n){if(typeof IntersectionObserver!="function")return()=>{};let a=ta.get(t);if(!a){let c=new Map;a={observer:new IntersectionObserver(Yo(c),{rootMargin:t}),watch:c},ta.set(t,a)}let{observer:i,watch:l}=a;return Qo(l,e,n)||i.unobserve(e),i.observe(e),()=>{Zo(l,e,n)&&i.unobserve(e),l.size||(i.disconnect(),ta.delete(t))}}var Uo=new WeakMap;function ca(e){let t=Uo.get(e);if(t)return t;let n={activeTexture:e.activeTexture.bind(e),bindTexture:e.bindTexture.bind(e),deleteTexture:e.deleteTexture.bind(e),useProgram:e.useProgram.bind(e),deleteProgram:e.deleteProgram.bind(e),bindFramebuffer:e.bindFramebuffer.bind(e),deleteFramebuffer:e.deleteFramebuffer.bind(e),viewport:e.viewport.bind(e),pixelStorei:e.pixelStorei.bind(e)},a=e.TEXTURE0,i=e.TEXTURE_2D,l=e.FRAMEBUFFER,c=[],o=-1,f,d,m="",g=new Map,w=()=>{c.length=0,o=-1,f=void 0,d=void 0,m="",g.clear()},T=e;return T.activeTexture=M=>{let x=M-a;x!==o&&(o=x,n.activeTexture(M))},T.bindTexture=(M,x)=>{if(M===i&&o>=0){if(c[o]===x)return;c[o]=x}else M===i&&(c.length=0);n.bindTexture(M,x)},T.deleteTexture=M=>{for(let x=0;x<c.length;x++)c[x]===M&&(c[x]=void 0);n.deleteTexture(M)},T.useProgram=M=>{M!==f&&(f=M,n.useProgram(M))},T.deleteProgram=M=>{M===f&&(f=void 0),n.deleteProgram(M)},T.bindFramebuffer=(M,x)=>{if(M===l){if(x===d)return;d=x}else d=void 0;n.bindFramebuffer(M,x)},T.deleteFramebuffer=M=>{M===d&&(d=void 0),n.deleteFramebuffer(M)},T.pixelStorei=(M,x)=>{g.get(M)!==x&&(g.set(M,x),n.pixelStorei(M,x))},T.viewport=(M,x,F,v)=>{let A=\`\${M},\${x},\${F},\${v}\`;A!==m&&(m=A,n.viewport(M,x,F,v))},Uo.set(e,w),w}var gl=3e3,Oo=256*1024*1024,bl=32,qr=[1,.85,.7,.58,.5],xr=class{constructor(t,n){this.gl=t;this.onChange=n;this.level=0;this.overloaded=!1;this.queries=[];this.open=null;this.drew=!1;this.gpuMs=[];this.cpuMs=[];this.changedAt=0;this.checkedAt=-1/0;this.frameNo=0;this.timer=t.getExtension("EXT_disjoint_timer_query_webgl2")}begin(){if(!this.drew&&(this.drew=!0,this.timer&&!this.open&&this.queries.length<4&&(this.frameNo++&7)===0)){let t=this.gl.createQuery();t&&(this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT,t),this.open=t)}}end(t,n){let a=this.gl,i=this.timer;if(this.drew&&(this.cpuMs.push(n),this.cpuMs.length>60&&this.cpuMs.shift(),i&&this.open&&(a.endQuery(i.TIME_ELAPSED_EXT),this.queries.push({query:this.open,frame:t}),this.open=null)),this.drew=!1,i&&this.queries.length&&a.getQueryParameter(this.queries[0].query,a.QUERY_RESULT_AVAILABLE)){let l=a.getParameter(i.GPU_DISJOINT_EXT);for(;this.queries.length&&a.getQueryParameter(this.queries[0].query,a.QUERY_RESULT_AVAILABLE);){let{query:c}=this.queries.shift();l||(this.gpuMs.push(a.getQueryParameter(c,a.QUERY_RESULT)/1e6),this.gpuMs.length>60&&this.gpuMs.shift()),a.deleteQuery(c)}}this.adapt(t)}skip(){this.drew=!1}reset(){this.queries=[],this.open=null,this.gpuMs=[],this.cpuMs=[]}adapt(t){if(t-this.checkedAt<250)return;this.checkedAt=t;let n=zo(),a=this.gpuMs.length>=5&&Math.min(...this.gpuMs.slice(-5))>n*1.5,i=this.gpuMs.length>=10||a?this.gpuMs:null,l;if(i)l=i.slice().sort((o,f)=>o-f)[Math.floor(i.length*.75)]/n;else{if(Qt<30||this.cpuMs.length<10)return;let o=Ho(30).sort((d,m)=>d-m),f=this.cpuMs.slice().sort((d,m)=>d-m)[this.cpuMs.length>>1];l=o[Math.floor(o.length*.75)]/n>1.6&&f<n*.5?1:.5}if(this.overloaded=l>.8&&this.atMinimum,t-this.changedAt<(l>.8?800:4e3))return;let c=this.level;l>2?c=qr.length-1:l>.8&&c<qr.length-1?c++:l<.3&&c>0&&c--,c!==this.level&&(this.level=c,this.changedAt=t,this.gpuMs=[],this.cpuMs=[],this.onChange())}get scale(){return qr[this.level]}get atMinimum(){return this.level===qr.length-1}},na=class{constructor(){this.lost=!1;this.programs=new Map;this.atlases=new Map;this.vertex=null;this.vao=null;this.clients=new Set;this.parallel=null;this.lostTimer=0;this.renderer="";this.forgetState=()=>{};this.onLost=t=>{t.preventDefault(),this.lost=!0,this.forgetState(),this.reset();for(let n of[...this.clients])n.lost();clearTimeout(this.lostTimer),this.lostTimer=setTimeout(()=>{if(this.lost){this.canvas.removeEventListener?.("webglcontextlost",this.onLost),this.canvas.removeEventListener?.("webglcontextrestored",this.onRestored);try{this.create()}catch{return}this.restored()}},1e3)};this.onRestored=()=>{clearTimeout(this.lostTimer),this.lost=!1,this.forgetState(),this.restored()};this.idleTimer=0;this.create()}create(){let t=null,n=null,a={alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!0,powerPreference:"high-performance"};if(typeof document<"u"&&(t=document.createElement("canvas"),n=t.getContext("webgl2",a)),!n&&typeof OffscreenCanvas=="function")try{t=new OffscreenCanvas(1,1),n=t.getContext("webgl2",a)}catch{n=null}if(!n||!t)throw new Error("WebGL2 is not available for the glyph field.");this.canvas=t,this.gl=n,this.forgetState=ca(n),this.lost=!1,t.width=t.height=1,this.parallel=n.getExtension("KHR_parallel_shader_compile");let i=this.frames?.level??0;this.frames=new xr(n,()=>{for(let o of[...this.clients])o.rescale()}),this.frames.level=i;let l=n.getExtension("WEBGL_debug_renderer_info");this.renderer=String(n.getParameter(l?l.UNMASKED_RENDERER_WEBGL:n.RENDERER)??""),t.addEventListener?.("webglcontextlost",this.onLost),t.addEventListener?.("webglcontextrestored",this.onRestored);let c=!n.getExtension("EXT_color_buffer_float")&&!n.getExtension("EXT_color_buffer_half_float");this.program(Nr(c)),this.program(fr(0))}restored(){for(let t of[...this.clients])t.restored()}reset(){this.programs.clear(),this.atlases.clear(),this.vertex=null,this.vao=null,this.frames.reset()}join(t){this.clients.add(t),clearTimeout(this.idleTimer)}leave(t){if(this.clients.delete(t),this.clients.size){this.fit();return}this.lost||(this.canvas.width=this.canvas.height=1,this.frames.level=0),clearTimeout(this.idleTimer),this.idleTimer=setTimeout(()=>{this.clients.size||this.dispose()},gl)}dispose(){if(clearTimeout(this.lostTimer),this.canvas.removeEventListener?.("webglcontextlost",this.onLost),this.canvas.removeEventListener?.("webglcontextrestored",this.onRestored),!this.lost)try{this.gl.getExtension("WEBGL_lose_context")?.loseContext()}catch{}this.reset(),Mt===this&&(Mt=null)}program(t){let n=this.programs.get(t);if(n)return n;let a=this.gl,i=(f,d)=>{let m=a.createShader(f);return a.shaderSource(m,d),a.compileShader(m),m};this.vertex??(this.vertex=i(a.VERTEX_SHADER,cl));let l=a.createProgram(),c=i(a.FRAGMENT_SHADER,t);a.attachShader(l,this.vertex),a.attachShader(l,c),a.linkProgram(l);let o={program:l,locations:null,fragment:c};return this.programs.set(t,o),o}linked(t,n=!1){if(t.locations)return!0;let a=this.gl;if(!n&&this.parallel&&!a.getProgramParameter(t.program,this.parallel.COMPLETION_STATUS_KHR))return!1;if(!a.getProgramParameter(t.program,a.LINK_STATUS)){if(a.isContextLost())return!1;throw new Error(t.fragment&&a.getShaderInfoLog(t.fragment)||a.getProgramInfoLog(t.program)||"Glyph field program failed to link.")}let i={};for(let l=a.getProgramParameter(t.program,a.ACTIVE_UNIFORMS)-1;l>=0;l--){let c=a.getActiveUniform(t.program,l).name.replace(/\\[0\\]$/,"");i[c]=a.getUniformLocation(t.program,c)}return t.locations=i,!0}get canCompileInParallel(){return!!this.parallel}vertexArray(){return this.vao??(this.vao=this.gl.createVertexArray())}atlas(t,n,a){let i=this.atlases.get(t);if(i)i.refs||(this.atlases.delete(t),this.atlases.set(t,i));else{let l=this.gl,c=l.createTexture();l.bindTexture(l.TEXTURE_2D,c);for(let[o,f]of[[l.TEXTURE_MIN_FILTER,l.NEAREST],[l.TEXTURE_MAG_FILTER,l.NEAREST],[l.TEXTURE_WRAP_S,l.CLAMP_TO_EDGE],[l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE]])l.texParameteri(l.TEXTURE_2D,o,f);i={key:t,texture:c,refs:0,final:!1,users:new Set,bytes:0},this.atlases.set(t,i),this.paintAtlas(i,n)}return i.refs++,i.users.add(a),i}hasAtlas(t){return this.atlases.has(t)}paintAtlas(t,n){let a=this.gl,{image:i,final:l}=n();a.bindTexture(a.TEXTURE_2D,t.texture),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),a.pixelStorei(a.UNPACK_FLIP_Y_WEBGL,!1),a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,a.RGBA,a.UNSIGNED_BYTE,i),t.bytes=i.width*i.height*4,t.final=l;for(let c of[...t.users])c()}releaseAtlas(t,n){!t||!t.users.delete(n)||--t.refs>0||this.evictAtlases()}evictAtlases(){let t=[...this.atlases.values()].filter(a=>!a.refs),n=t.length-bl;for(let a of t){if(n<=0&&!this.overBudget)break;n--,this.atlases.delete(a.key),this.lost||this.gl.deleteTexture(a.texture)}}fit(){if(this.lost)return;let t=1,n=1;for(let l of this.clients){let[c,o]=l.size();t=Math.max(t,c),n=Math.max(n,o)}let a=this.canvas,i=l=>Math.ceil(l/256)*256;a.width*a.height>i(t)*i(n)*2&&(a.width=i(t),a.height=i(n))}get bytes(){let t=this.canvas.width*this.canvas.height*4*2;for(let n of this.clients)t+=n.bytes();for(let n of this.atlases.values())t+=n.bytes;return t}get overBudget(){return this.bytes>Oo}get roomy(){return this.bytes<Oo*.85}begin(t,n){let a=this.canvas;if(a.width<t||a.height<n){let i=l=>Math.ceil(l/256)*256;a.width=Math.max(a.width,i(t)),a.height=Math.max(a.height,i(n))}this.frames.begin()}present(t,n,a){t.globalCompositeOperation="copy",t.imageSmoothingEnabled=!1,t.drawImage(this.canvas,0,this.canvas.height-a,n,a,0,0,n,a)}endFrame(t){if(this.lost){this.frames.skip();return}this.frames.end(t,performance.now()-ra)}get level(){return this.frames.level}get overloaded(){return this.frames.overloaded}get scale(){return this.frames.scale}get atMinimum(){return this.frames.atMinimum}},Mt=null,Bo=!1;function ei(){if(Mt||Bo)return Mt;try{Mt=new na}catch{Bo=!0}return Mt}var Wo=new WeakSet,ti=(e,t)=>{t?Wo.add(e):Wo.delete(e)};var xl=/^[\\u1100-\\u115f\\u2e80-\\ua4cf\\uac00-\\ud7a3\\uf900-\\ufaff\\ufe30-\\ufe4f\\uff00-\\uff60\\uffe0-\\uffe6]|^[\\u{20000}-\\u{3fffd}]/u,$r=e=>xl.test(e),ri='"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", YuGothic, "Noto Sans JP", "Noto Sans CJK JP", Meiryo, sans-serif';var Kr=class{constructor(t,n,a){this.previous=null;this.peak=0;this.width=t,this.height=n,this.span=a??Math.min(t,n);let i=t*n;this.pixels=new Uint8Array(i*4),this.signal=new Float32Array(i),this.offsetX=new Float32Array(i),this.offsetY=new Float32Array(i),this.driftX=new Float32Array(i),this.driftY=new Float32Array(i),this.u=new Float32Array(i),this.v=new Float32Array(i),this.ink=new Float32Array(i),this.a=new Float32Array(i),this.b=new Float32Array(i),this.c=new Float32Array(i),this.pressure=new Float32Array(i),this.pressureNext=new Float32Array(i),this.divergence=new Float32Array(i),this.curl=new Float32Array(i)}get active(){return this.peak>2e-4}clear(){for(let t of[this.u,this.v,this.ink,this.a,this.b,this.c,this.pressure,this.pressureNext,this.divergence,this.curl,this.signal,this.pixels,this.offsetX,this.offsetY,this.driftX,this.driftY])t.fill(0);this.previous=null,this.peak=0}leave(){this.previous=null}move(t,n,a,i=performance.now()){if(!Number.isFinite(t+n+a+i))return;t=Math.max(0,Math.min(1,t)),n=Math.max(0,Math.min(1,n)),a=Math.max(.1,Math.min(1,a));let l=this.previous;if(this.previous={x:t,y:n,time:i},!l)return;let c=(t-l.x)*(this.width-1),o=(n-l.y)*(this.height-1),f=Math.hypot(c,o);if(f<.001)return;let d=this.span,m=i>l.time?Math.max(1/240,(i-l.time)/1e3):1/60,g=Math.min(12,f/d/m),w=1-Math.exp(-g/2.2),T=d*(.022+a*.075)*(.65+w*.95),M=Math.min(128,Math.max(1,Math.ceil(f/(T*.4)))),x=f/T*(.32+w*.22)/M,F=c/f,v=o/f,A=-v,r=F,E=f*(2+w*18)/M;for(let L=0;L<M;L++){let Y=(L+.5)/M,Q=(l.x+(t-l.x)*Y)*(this.width-1),re=(l.y+(n-l.y)*Y)*(this.height-1),J=Math.max(1,Math.floor(Q-T*3)),ne=Math.min(this.width-2,Math.ceil(Q+T*3)),_=Math.max(1,Math.floor(re-T*3)),ee=Math.min(this.height-2,Math.ceil(re+T*3));for(let K=_;K<=ee;K++)for(let S=J;S<=ne;S++){let D=((S-Q)*F+(K-re)*v)/T,Z=((S-Q)*A+(K-re)*r)/T,q=Math.exp(-D*D*.65-Z*Z*1.7),C=K*this.width+S;this.ink[C]=1-(1-this.ink[C])*Math.exp(-q*x);let U=1-Z*Z*.55,H=D*Z*.7;this.u[C]=Math.max(-80,Math.min(80,this.u[C]+(F*U+A*H)*q*E)),this.v[C]=Math.max(-80,Math.min(80,this.v[C]+(v*U+r*H)*q*E))}}this.peak=1}read(t,n,a){n=Math.max(.5,Math.min(this.width-1.5,n)),a=Math.max(.5,Math.min(this.height-1.5,a));let i=n|0,l=a|0,c=n-i,o=a-l,f=l*this.width+i;return(t[f]*(1-c)+t[f+1]*c)*(1-o)+(t[f+this.width]*(1-c)+t[f+this.width+1]*c)*o}sample(t,n){return this.read(this.signal,t*(this.width-1),n*(this.height-1))}displacement(t,n,a){a[0]=this.read(this.offsetX,t*(this.width-1),n*(this.height-1)),a[1]=this.read(this.offsetY,t*(this.width-1),n*(this.height-1))}step(t){if(!this.active||!Number.isFinite(t))return;let n=Math.max(0,Math.min(.05,t)),a=this.width,i=this.height;for(;n>1e-7;){let l=Math.min(.016666666666666666,n);n-=l;let c=Math.exp(-1.9*l),o=Math.exp(-3.2*l);for(let d=1;d<i-1;d++)for(let m=1;m<a-1;m++){let g=d*a+m,w=Math.max(.5,Math.min(a-1.5,m-this.u[g]*l)),T=Math.max(.5,Math.min(i-1.5,d-this.v[g]*l)),M=w|0,x=T|0,F=w-M,v=T-x,A=x*a+M,r=(1-F)*(1-v),E=F*(1-v),L=(1-F)*v,Y=F*v;this.a[g]=(this.u[A]*r+this.u[A+1]*E+this.u[A+a]*L+this.u[A+a+1]*Y)*c,this.b[g]=(this.v[A]*r+this.v[A+1]*E+this.v[A+a]*L+this.v[A+a+1]*Y)*c,this.c[g]=(this.ink[A]*r+this.ink[A+1]*E+this.ink[A+a]*L+this.ink[A+a+1]*Y)*o}[this.u,this.a]=[this.a,this.u],[this.v,this.b]=[this.b,this.v],[this.ink,this.c]=[this.c,this.ink];for(let d=1;d<i-1;d++)for(let m=1;m<a-1;m++){let g=d*a+m;this.curl[g]=(this.v[g+1]-this.v[g-1]-this.u[g+a]+this.u[g-a])*.5}for(let d=1;d<i-1;d++)for(let m=1;m<a-1;m++){let g=d*a+m,w=Math.abs(this.curl[g+1])-Math.abs(this.curl[g-1]),T=Math.abs(this.curl[g+a])-Math.abs(this.curl[g-a]),M=Math.hypot(w,T)+1e-4,x=this.curl[g]*l*10,F=Math.hypot(this.u[g],this.v[g]);this.u[g]+=T/M*x,this.v[g]-=w/M*x;let v=Math.min(1,F/(Math.hypot(this.u[g],this.v[g])+1e-6));this.u[g]*=v,this.v[g]*=v,this.divergence[g]=-.5*(this.u[g+1]-this.u[g-1]+this.v[g+a]-this.v[g-a])}this.pressure.fill(0);for(let d=0;d<4;d++){for(let m=1;m<i-1;m++)for(let g=1;g<a-1;g++){let w=m*a+g;this.pressureNext[w]=(this.divergence[w]+this.pressure[w-1]+this.pressure[w+1]+this.pressure[w-a]+this.pressure[w+a])*.25}[this.pressure,this.pressureNext]=[this.pressureNext,this.pressure]}let f=0;for(let d=1;d<i-1;d++)for(let m=1;m<a-1;m++){let g=d*a+m;this.u[g]=Math.max(-80,Math.min(80,this.u[g]-(this.pressure[g+1]-this.pressure[g-1])*.5)),this.v[g]=Math.max(-80,Math.min(80,this.v[g]-(this.pressure[g+a]-this.pressure[g-a])*.5)),this.driftX[g]+=(this.u[g]*3.6-58*this.offsetX[g]-12*this.driftX[g])*l,this.driftY[g]+=(this.v[g]*3.6-58*this.offsetY[g]-12*this.driftY[g])*l,this.offsetX[g]=Math.max(-2,Math.min(2,this.offsetX[g]+this.driftX[g]*l)),this.offsetY[g]=Math.max(-2,Math.min(2,this.offsetY[g]+this.driftY[g]*l)),this.signal[g]=1-Math.exp(-Math.hypot(this.u[g],this.v[g])*.06-this.ink[g]*.16),f=Math.max(f,this.signal[g])}this.peak=f}if(!this.active){this.clear();return}for(let l=0;l<this.ink.length;l++){let c=Math.round(Math.min(1,this.signal[l])*65535);this.pixels[l*4]=c>>>8,this.pixels[l*4+1]=c&255,this.pixels[l*4+2]=Math.round(128+this.offsetX[l]*63.5),this.pixels[l*4+3]=Math.round(128+this.offsetY[l]*63.5)}}};var ni=e=>e==="subject"||e==="outside"?e:"all";function ye(e,t,n,a,i){if(!(i<1))for(let l=0;l<2;l++){for(let c=0;c<a;c++){let o=0,f=c*n;for(let d=-i;d<=i;d++)o+=e[f+Math.max(0,Math.min(n-1,d))];for(let d=0;d<n;d++)t[f+d]=o/(i*2+1),o+=e[f+Math.min(n-1,d+i+1)]-e[f+Math.max(0,d-i)]}for(let c=0;c<n;c++){let o=0;for(let f=-i;f<=i;f++)o+=t[Math.max(0,Math.min(a-1,f))*n+c];for(let f=0;f<a;f++)e[f*n+c]=o/(i*2+1),o+=t[Math.min(a-1,f+i+1)*n+c]-t[Math.max(0,f-i)*n+c]}}}var ua=new Float32Array(0);function Yr(e,t,n,a,i){let l=t*n,c=i&&i.width===t&&i.height===n?i:{width:t,height:n,subject:new Float32Array(l),depth:new Float32Array(l),key:"none"},{subject:o,depth:f}=c,d=0;for(let M=0;M<l;M++)e[M*4+3]<250&&d++;let m=M=>(e[M*4]*.2126+e[M*4+1]*.7152+e[M*4+2]*.0722)/255,g="none",w=0;if(d>l*.01)g="alpha";else if(a)g="mask";else{let M=0,x=0,F=0,v=Math.max(1,Math.round(Math.min(t,n)*.03));for(let r=0;r<n;r++)for(let E=0;E<t;E++){if(E>=v&&r>=v&&E<t-v&&r<n-v)continue;let L=m(r*t+E);M+=L,x+=L*L,F++}w=M/Math.max(1,F),Math.sqrt(Math.max(0,x/Math.max(1,F)-w*w))<.07&&(g="ground")}for(let M=0;M<l;M++){let x=e[M*4+3]/255,F=m(M),v=1;if(g==="alpha")v=x;else if(g==="ground"){let A=Math.max(0,Math.min(1,(Math.abs(F-w)-.035)/.12));v=A*A*(3-2*A)}o[M]=v*(a?Math.max(0,Math.min(1,a[M])):1),f[M]=F*x}c.key=g,ua.length<l&&(ua=new Float32Array(l));let T=ua;return ye(o,T,t,n,Math.max(1,Math.round(Math.min(t,n)*.02))),ye(f,T,t,n,Math.max(1,Math.round(Math.min(t,n)*.035))),c}var Gt=11,Be=e=>Math.max(0,Math.min(1,e)),G=(e,t,n)=>{let a=Be((n-e)/(t-e));return a*a*(3-2*a)};function je(e,t,n=256){let a=0;for(let o=0;o<e.length;o++)e[o]>a&&(a=e[o]);if(a<=0)return 0;let i=new Uint32Array(n);for(let o=0;o<e.length;o++)i[Math.min(n-1,Math.floor(Math.max(0,e[o])/a*n))]++;let l=0,c=e.length*t;for(let o=0;o<n;o++)if(l+=i[o],l>=c)return(o+1)/n*a;return a}var vl=12e3,da=class{constructor(t){this.n=t;this.arrays=[];this.next=0}take(t){this.next===this.arrays.length&&this.arrays.push(new Float32Array(this.n));let n=this.arrays[this.next++];return t?n.set(t):n.fill(0),n}reset(){this.next=0}},Qr=null;function yl(e,t,n,a,i,l,c,o,f){let d=i*l,m=f.take(),g=S=>(Dt(S,m,i,l,c),S),w=(S,D)=>{let Z=f.take();for(let q=0;q<d;q++)Z[q]=S[q]*D[q];return g(Z)},T=g(f.take(t)),M=g(f.take(n)),x=g(f.take(a)),F=g(f.take(e)),v=w(t,t),A=w(t,n),r=w(t,a),E=w(n,n),L=w(n,a),Y=w(a,a),Q=w(t,e),re=w(n,e),J=w(a,e),ne=f.take(),_=f.take(),ee=f.take(),K=f.take();for(let S=0;S<d;S++){let D=Q[S]-T[S]*F[S],Z=re[S]-M[S]*F[S],q=J[S]-x[S]*F[S],C=v[S]-T[S]*T[S]+o,U=A[S]-T[S]*M[S],H=r[S]-T[S]*x[S],te=E[S]-M[S]*M[S]+o,le=L[S]-M[S]*x[S],pe=Y[S]-x[S]*x[S]+o,De=te*pe-le*le,V=H*le-U*pe,ae=U*le-H*te,Re=C*pe-H*H,Me=U*H-C*le,xe=C*te-U*U,Le=C*De+U*V+H*ae,Te=Math.abs(Le)>1e-12?1/Le:0;ne[S]=(De*D+V*Z+ae*q)*Te,_[S]=(V*D+Re*Z+Me*q)*Te,ee[S]=(ae*D+Me*Z+xe*q)*Te,K[S]=F[S]-ne[S]*T[S]-_[S]*M[S]-ee[S]*x[S]}g(ne),g(_),g(ee),g(K);for(let S=0;S<d;S++)e[S]=ne[S]*t[S]+_[S]*n[S]+ee[S]*a[S]+K[S]}function Dt(e,t,n,a,i){let l=i*2+1;for(let c=0;c<a;c++){let o=c*n,f=0;for(let d=-i;d<=i;d++)f+=e[o+Math.max(0,Math.min(n-1,d))];for(let d=0;d<n;d++)t[o+d]=f/l,f+=e[o+Math.min(n-1,d+i+1)]-e[o+Math.max(0,d-i)]}for(let c=0;c<n;c++){let o=0;for(let f=-i;f<=i;f++)o+=t[Math.max(0,Math.min(a-1,f))*n+c];for(let f=0;f<a;f++)e[f*n+c]=o/l,o+=t[Math.min(a-1,f+i+1)*n+c]-t[Math.max(0,f-i)*n+c]}}function fa(e,t,n,a,i,l,c){let o=n*a,f=c.take(),d=c.take(t),m=c.take(e),g=c.take(),w=c.take();for(let T=0;T<o;T++)g[T]=t[T]*t[T],w[T]=t[T]*e[T];Dt(d,f,n,a,i),Dt(m,f,n,a,i),Dt(g,f,n,a,i),Dt(w,f,n,a,i);for(let T=0;T<o;T++){let M=(w[T]-d[T]*m[T])/(g[T]-d[T]*d[T]+l);g[T]=M,w[T]=m[T]-M*d[T]}Dt(g,f,n,a,i),Dt(w,f,n,a,i);for(let T=0;T<o;T++)e[T]=g[T]*t[T]+w[T]}function ha(e,t,n,a,i,l=2){for(let c=0;c<l;c++){for(let o=0;o<a;o++)for(let f=0;f<n;f++){let d=o*n+f,m=e[d];f>0&&(m=Math.max(m,Math.min(t[d],e[d-1]*i))),o>0&&(m=Math.max(m,Math.min(t[d],e[d-n]*i),f>0?Math.min(t[d],e[d-n-1]*i):0,f<n-1?Math.min(t[d],e[d-n+1]*i):0)),e[d]=m}for(let o=a-1;o>=0;o--)for(let f=n-1;f>=0;f--){let d=o*n+f,m=e[d];f<n-1&&(m=Math.max(m,Math.min(t[d],e[d+1]*i))),o<a-1&&(m=Math.max(m,Math.min(t[d],e[d+n]*i),f>0?Math.min(t[d],e[d+n-1]*i):0,f<n-1?Math.min(t[d],e[d+n+1]*i):0)),e[d]=m}}}function Zr(e,t,n,a,i){for(let l=0;l<a;l++)for(let c=0;c<n;c++){let o=1;for(let f=Math.max(0,c-i);f<=Math.min(n-1,c+i);f++)o=Math.min(o,e[l*n+f]);t[l*n+c]=o}for(let l=0;l<a;l++)for(let c=0;c<n;c++){let o=1;for(let f=Math.max(0,l-i);f<=Math.min(a-1,l+i);f++)o=Math.min(o,t[f*n+c]);e[l*n+c]=o}}function El(e,t,n,a,i){let l=n*a,c=Math.min(n,a),o=i.take(),f=i.take(),d=i.take(),m=i.take(),g=i.take();for(let h=0;h<l;h++){let P=e[h*4+3]/255;g[h]=P,o[h]=t[h*4]/255*P,f[h]=t[h*4+1]/255*P,d[h]=t[h*4+2]/255*P,m[h]=(e[h*4]*.299+e[h*4+1]*.587+e[h*4+2]*.114)/255*P}let w=i.take(),T=(h,P)=>{let R=i.take(h);return ye(R,w,n,a,P),R},M=Math.max(2,Math.round(c*.04)),x=Math.max(M+2,Math.round(c*.12)),F=Math.max(2,Math.round(c*.05)),v=T(m,1),A=T(m,M),r=T(m,x),E=i.take(),L=i.take(),Y=i.take(),Q=i.take(),re=i.take();for(let h=0;h<a;h++)for(let P=0;P<n;P++){let R=h*n+P;E[R]=Math.abs(m[R]-v[R]),L[R]=Math.abs(v[R]-A[R]),Y[R]=Math.abs(A[R]-r[R]),Q[R]=Math.abs(m[h*n+Math.min(n-1,P+1)]-m[h*n+Math.max(0,P-1)]),re[R]=Math.abs(m[Math.min(a-1,h+1)*n+P]-m[Math.max(0,h-1)*n+P])}ye(E,w,n,a,F),ye(L,w,n,a,F),ye(Y,w,n,a,F),ye(Q,w,n,a,2),ye(re,w,n,a,2);let J=Math.max(.01,je(E,.9)+je(L,.9)),ne=T(o,1),_=T(f,1),ee=T(d,1),K=i.take(),S=i.take(),D=i.take(),Z=0;for(let h=0;h<l;h++){let P=ne[h],R=_[h],ge=ee[h],ce=Math.max(P,R,ge),j=Math.min(P,R,ge),ue=ce-j;D[h]=ce,S[h]=ce>.001?ue/ce:0,Z+=ue;let me=0;ue>1e-4&&(me=ce===P?((R-ge)/ue+6)%6:ce===R?(ge-P)/ue+2:(P-R)/ue+4),K[h]=me*60}let q=G(.02,.07,Z/l),C=Math.max(2,Math.round(a*.06)),U=new Float32Array(a);for(let h=0;h<a;h++){let P=0;for(let R=0;R<n;R++)P+=E[h*n+R]+L[h*n+R];U[h]=P/n}let H=.5,te=0;for(let h=Math.max(C,Math.round(a*.12));h<=Math.min(a-C,Math.round(a*.88));h++){let P=0,R=0,ge=0,ce=0;for(let X=0;X<n;X++){let ie=0,fe=0,Ce=0,Se=0,Ge=0,Ie=0;for(let _e=1;_e<=C;_e++){let lt=(h-_e)*n+X,Ze=(h+_e-1)*n+X;ie+=ne[lt],fe+=_[lt],Ce+=ee[lt],Se+=ne[Ze],Ge+=_[Ze],Ie+=ee[Ze]}let ze=(Math.abs(ie-Se)+Math.abs(fe-Ge)+Math.abs(Ce-Ie))/C;P+=ze,R+=ze>.12?1:0}let j=Math.max(2,Math.round(a*.15)),ue=Math.max(0,h-j),me=Math.min(a,h+j);for(let X=ue;X<h;X++)ge+=U[X];for(let X=h;X<me;X++)ce+=U[X];ge/=h-ue,ce/=me-h;let I=G(-.05,.3,(ce-ge)/(ce+ge+1e-4)),B=G(.08,.35,P/n)*(R/n)*I;B>te&&(te=B,H=h/a)}let le=G(.15,.45,te),pe=i.take(),De=i.take(),V=i.take();for(let h=0;h<l;h++)pe[h]=Math.min(o[h],f[h],d[h]);Zr(pe,w,n,a,1),ye(pe,w,n,a,M);for(let h=0;h<l;h++)De[h]=L[h]+Y[h];let ae=0,Re=0,Me=0;for(let h=0;h<l;h++)ae+=ne[h],Re+=_[h],Me+=ee[h];ae/=l,Re/=l,Me/=l;let xe=T(ne,M),Le=T(_,M),Te=T(ee,M),$e=T(ne,x),tt=T(_,x),O=T(ee,x);for(let h=0;h<l;h++){let P=Math.hypot(xe[h]-ae,Le[h]-Re,Te[h]-Me),R=Math.hypot(xe[h]-$e[h],Le[h]-tt[h],Te[h]-O[h]);V[h]=(P+R*1.5)*(.4+.6*S[h]*q+.4*(1-q))}let ve=i.take(),He=i.take(),Ke=i.take(),de=i.take(),Ye=i.take(),Xe=i.take(),Fe=i.take(),rt=i.take(),ht=i.take(),nt=i.take();for(let h=0;h<a;h++)for(let P=0;P<n;P++)nt[h*n+P]=Math.abs(m[Math.min(a-1,h+1)*n+P]-m[Math.max(0,h-1)*n+P]);ye(nt,w,n,a,1);for(let h=0;h<a;h++)for(let P=0;P<n;P++){let R=h*n+P,ge=(h+.5)/a,ce=K[R],j=S[R]*q,ue=D[R],me=E[R]+L[R],I=G(175,200,ce)*(1-G(250,275,ce))*G(.08,.25,j),B=(1-G(45,65,ce)+G(290,330,ce))*G(.2,.45,j)*G(.3,.55,ue),X=(1-G(.15,.35,j))*G(.45,.7,ue)*le,ie=(1-G(.08,.2,ue))*le,fe=le>.3?1-G(H,H+.1,ge):1-G(.4,.8,ge),Ce=1-G(.02,.06,me),Se=1-G(.03,.09,me);He[R]=Math.max(I*Ce,ie*.7*(1-G(.008,.025,me)),B*Se*.9)*fe,Ke[R]=Math.max(He[R],X*Ce*fe),ve[R]=h===0?He[R]:0,de[R]=G(150,172,ce)*(1-G(232,250,ce))*G(.25,.45,j),Fe[R]=G(1.3,2.2,(Q[R]+.004)/(re[R]+.004))*G(.35,.55,v[R])*(1-G(.1,.18,S[R]*q))*G(.025,.07,me)*G(.025,.045,nt[R]);let Ge=1-G(.18,.4,j),Ie=G(.55,.8,ue)*G(.05,.12,me);Ye[R]=Math.max(de[R],Ge*.85,Ie*.8)}ha(ve,He,n,a,.995,1),ha(ve,Ke,n,a,.8,1);let dt=0;for(let h=0;h<l;h++)dt+=ve[h];let at=dt>l*.04&&le>.3;if(at)for(let h=0;h<a;h++)for(let P=0;P<n;P++)de[h*n+P]*=G(H,H+.05,(h+.5)/a);if(at){let h=i.take(),P=i.take(),R=i.take();for(let I=0;I<l;I++)h[I]=xe[I]*.299+Le[I]*.587+Te[I]*.114;for(let I=0;I<a;I++)for(let B=0;B<n;B++)P[I*n+B]=v[Math.min(a-1,I+1)*n+B]-v[Math.max(0,I-1)*n+B];let ge=new Uint8Array(l);for(let I=1;I<a-1;I++)for(let B=0;B<n;B++){let X=Math.abs(P[I*n+B]),ie=X>.03;for(let fe=-3;fe<=3&&ie;fe++)fe&&I+fe>=0&&I+fe<a&&Math.abs(P[(I+fe)*n+B])>X&&(ie=!1);ge[I*n+B]=ie?1:0}let ce=(I,B,X,ie=!0)=>{let fe=xe[B]+Le[B]+Te[B]+.05,Ce=xe[X]+Le[X]+Te[X]+.05,Se=Math.abs(xe[B]/fe-xe[X]/Ce)+Math.abs(Le[B]/fe-Le[X]/Ce)+Math.abs(Te[B]/fe-Te[X]/Ce),Ge=Math.min(Math.abs(K[B]-K[X]),360-Math.abs(K[B]-K[X])),Ie=Math.max(1-G(.1,.25,Se),(1-G(15,35,Ge))*G(.15,.3,Math.min(S[B],S[X]))),ze=Math.max(G(2,3,(re[B]+.004)/(Q[B]+.004))*G(.015,.04,E[B]+L[B])*G(.4,.55,E[B]/(E[B]+L[B]+1e-4)),1-G(.12,.25,h[B]));return Ie*(ie?ze:1)*(1-G(h[X]*.82+.02,h[X]*1.02+.05,h[B]))},j=0,ue=0;for(let I=Math.max(3,Math.round(a*Math.max(.25,H)));I<Math.round(a*.88);I++){let B=0;for(let ie=0;ie<n;ie++)(ge[(I-1)*n+ie]||ge[I*n+ie]||ge[(I+1)*n+ie])&&B++;if(B<n*.5)continue;let X=0;for(let ie=I+1;ie<Math.min(a,2*I);ie++)for(let fe=0;fe<n;fe++)X+=ce(I,ie*n+fe,(2*I-ie)*n+fe);X>ue&&(ue=X,j=I)}let me=G(.05,.1,ue/l);if(me>0)for(let I=j+1;I<Math.min(a,2*j);I++)for(let B=0;B<n;B++){let X=I*n+B;rt[X]=ce(j,X,(2*j-I)*n+B)*me,ht[X]=ce(j,X,(2*j-I)*n+B,!1)*me,R[X]=rt[X]}ye(R,w,n,a,1);for(let I=0;I<l;I++)rt[I]=Math.max(rt[I],R[I]),de[I]=Math.max(de[I],rt[I])}let ot=T(de,x);for(let h=0;h<l;h++)de[h]*=G(.15,.35,ot[h]);let Tr=T(de,M);for(let h=0;h<l;h++){de[h]*=1-He[h]*.8;let P=Math.min(Math.abs(K[h]-200),360-Math.abs(K[h]-200));Xe[h]=G(.28,.45,S[h]*q)*G(55,80,P)*(1-G(.3,.6,ht[h]))}let Fr=T(Xe,M);for(let h=0;h<l;h++)Xe[h]=Math.max(Xe[h]*(1-(1-G(.15,.3,Fr[h]))*G(.55,.7,D[h])*G(.5,.65,S[h])),1-g[h]),Ye[h]=Math.min(Math.max(Ye[h],ht[h]*.9),Math.max(de[h],G(.25,.6,Tr[h])))*(1-ve[h])*(1-Xe[h]);ha(de,Ye,n,a,.97);let Bt=i.take(Fe),it=Math.max(2,Math.round(a*.12));for(let h=0;h<n;h++){let P=0;for(let R=-it;R<=it;R++)P+=Fe[Math.max(0,Math.min(a-1,R))*n+h];for(let R=0;R<a;R++)Bt[R*n+h]=P/(it*2+1),P+=Fe[Math.min(a-1,R+it+1)*n+h]-Fe[Math.max(0,R-it)*n+h]}ye(Bt,w,n,a,1);for(let h=0;h<l;h++)Fe[h]=G(.2,.45,Bt[h])*G(.2,.5,Fe[h]+Bt[h]*.5)*(1-ve[h]);fa(ve,m,n,a,Math.max(2,Math.round(c*.04)),.002,i),fa(de,m,n,a,Math.max(2,Math.round(c*.04)),.002,i),fa(Fe,m,n,a,Math.max(2,Math.round(c*.03)),.002,i),ye(Xe,w,n,a,1);for(let h=0;h<l;h++)ve[h]=G(.3,.7,ve[h])*g[h],Fe[h]=G(.3,.7,Fe[h])*g[h]*(1-ve[h]),de[h]=G(.3,.7,de[h])*(1-ve[h])*(1-Fe[h])*(1-G(.15,.4,Xe[h]));Zr(ve,w,n,a,2),Zr(de,w,n,a,2),Zr(Fe,w,n,a,1),ye(ve,w,n,a,1),ye(de,w,n,a,1),ye(Fe,w,n,a,1);let Qe=1/Math.max(.02,je(V,.97)),tr=1/Math.max(.01,je(De,.9)),mt=je(pe,.97),se=je(pe,.1),Ve=G(.06,.25,mt-se),ke=i.take();for(let h=0;h<a;h++)for(let P=0;P<n;P++){let R=h*n+P,ge=(P+.5)/n,ce=(h+.5)/a,j=Math.max(ve[R],de[R]),ue=E[R]+L[R]+Y[R],me=Be(((E[R]+L[R]*.6)/(ue+.004)-.25)/.55)*.6+Be((E[R]+L[R])/J)*.4,I=G(.04,.35,ue/J)*(1-j),B=Be((pe[R]-se)/Math.max(.05,mt-se))*.55+(1-Be(De[R]*tr))*.25+Be((ee[R]-ne[R])*2+.3)*.2*q,X=Ve*G(.12,.35,A[R])*(.4+.6*le),ie=ce<H?.45:.45+.55*G(0,1,(ce-H)/Math.max(.15,1-H)),fe=le*ie+(1-le)*(.5+(ce-.5)*.4),Ce=E[R]/(E[R]+L[R]+1e-4),Se=G(.2,.7,(E[R]+L[R])/J)*(.35+.65*le)*(1-j),Ge=1-Be(Math.hypot((ge-.5)*1.2,ce-.52)*1.5),Ie=Be(V[R]*Qe)*(.55+.45*Ge),ze=.3*I,_e=.25*X,lt=.12+.45*le,Ze=.12*Se,st=.35*(1-.4*le)*(1-j);ke[R]=(ze*me+_e*(1-B)+lt*fe+Ze*Be(1.6-Ce*1.6)+st*Ie+.08*.5)/(ze+_e+lt+Ze+st+.08)*(1-.85*ve[R])*(1-.45*de[R]*(1-le))}let At=Yr(e,n,a);if(At.key!=="none")for(let h=0;h<l;h++)ke[h]=At.subject[h]*.7+ke[h]*.3;return ye(ke,w,n,a,Math.max(1,Math.round(c*.03))),yl(ke,ne,_,ee,n,a,Math.max(2,Math.round(c*.07)),.004,i),{depth:ke,water:de,sky:ve,falls:Fe}}function Jr(e,t,n,a,i,l,c){if(t===l&&n===c)return e[i*l+a];let o=Math.max(0,Math.min(t-1,(a+.5)*t/l-.5)),f=Math.max(0,Math.min(n-1,(i+.5)*n/c-.5)),d=Math.min(t-2,Math.floor(o)),m=Math.min(n-2,Math.floor(f)),g=o-d,w=f-m;if(d<0||m<0)return e[Math.round(f)*t+Math.round(o)];let T=m*t+d,M=T+t;return(e[T]*(1-g)+e[T+1]*g)*(1-w)+(e[M]*(1-g)+e[M+1]*g)*w}function ai(e,t,n,a,i=e){let l=t*n,c=a?.length===l*Gt?a:new Float32Array(l*Gt);if(!l)return c;let o=Math.min(t,n),f=new Float32Array(l),d=new Float32Array(l),m=new Float32Array(l),g=new Float32Array(l),w=new Float32Array(l),T=new Float32Array(l);for(let C=0;C<l;C++){let U=e[C*4+3]/255;f[C]=(e[C*4]*.299+e[C*4+1]*.587+e[C*4+2]*.114)/255*U}d.set(f),ye(d,T,t,n,Math.max(1,Math.round(o*.012))),m.set(f),ye(m,T,t,n,Math.max(1,Math.round(o*.03)));for(let C=0;C<l;C++){g[C]=Math.abs(f[C]-d[C]);let U=Math.max(0,f[C]-.55)/.45;w[C]=U*U}ye(g,T,t,n,Math.max(1,Math.round(o*.02)));let M=1/Math.max(.02,je(g,.95));ye(w,T,t,n,Math.max(1,Math.round(o*.05)));let x=1/Math.max(.03,je(w,.98)),F=Math.max(1,Math.ceil(Math.sqrt(l/vl))),v=Math.max(1,Math.floor(t/F)),A=Math.max(1,Math.floor(n/F)),r=v*A,E=e,L=i;if(F>1){let C=new Uint8ClampedArray(r*4),U=i===e?C:new Uint8ClampedArray(r*4);for(let H=0;H<A;H++)for(let te=0;te<v;te++){let le=[0,0,0,0,0,0,0];for(let V=H*F;V<(H+1)*F;V++)for(let ae=te*F;ae<(te+1)*F;ae++){let Re=(V*t+ae)*4;for(let Me=0;Me<4;Me++)le[Me]+=e[Re+Me];if(U!==C)for(let Me=0;Me<3;Me++)le[4+Me]+=i[Re+Me]}let pe=(H*v+te)*4,De=F*F;for(let V=0;V<4;V++)C[pe+V]=le[V]/De;if(U!==C){for(let V=0;V<3;V++)U[pe+V]=le[4+V]/De;U[pe+3]=C[pe+3]}}E=C,L=U}Qr?.n!==r&&(Qr=new da(r)),Qr.reset();let{depth:Y,water:Q,sky:re,falls:J}=El(E,L,v,A,Qr),ne=je(Y,.03),_=je(Y,.97),ee=Math.max(.05,_-ne),K=0,S=0,D=0,Z=new Float32Array(l);for(let C=0;C<n;C++)for(let U=0;U<t;U++){let H=C*t+U,te=H*Gt,le=Be((Jr(Y,v,A,U,C,t,n)-ne)/ee);c[te+1]=le,c[te+8]=Be(Jr(Q,v,A,U,C,t,n)),c[te+9]=Be(Jr(re,v,A,U,C,t,n)),c[te+10]=Be(Jr(J,v,A,U,C,t,n));let pe=le*le*le*(.25+f[H]);K+=(U+.5)/t*pe,S+=(C+.5)/n*pe,D+=pe,Z[H]=Math.hypot(m[C*t+Math.min(t-1,U+1)]-m[C*t+Math.max(0,U-1)],m[Math.min(n-1,C+1)*t+U]-m[Math.max(0,C-1)*t+U])}K=D>0?Math.max(.3,Math.min(.7,K/D)):.5,S=D>0?Math.max(.3,Math.min(.7,S/D)):.5;let q=1/Math.max(.004,je(Z,.97));for(let C=0;C<n;C++)for(let U=0;U<t;U++){let H=C*t+U,te=H*Gt,le=(m[C*t+Math.min(t-1,U+1)]-m[C*t+Math.max(0,U-1)])*q,pe=(m[Math.min(n-1,C+1)*t+U]-m[Math.max(0,C-1)*t+U])*q;c[te]=m[H],c[te+2]=Math.min(1,w[H]*x),c[te+3]=Math.min(1,g[H]*M),c[te+4]=Math.max(-1,Math.min(1,-le)),c[te+5]=Math.max(-1,Math.min(1,-pe)),c[te+6]=K,c[te+7]=S}return c}var Zt=(e,t,n)=>{let a=Math.max(0,Math.min(1,(n-e)/(t-e)));return a*a*(3-2*a)},en=class{constructor(t,n){this.base=40;this.mass=0;this.calm=0;this.drift=[0,0];this.fade=3;this.age=0;this.peak=0;this.front=0;this.live=!1;this.bins=new Uint32Array(64);this.spare=new Float32Array(0);this.cols=Math.max(3,t|0),this.rows=Math.max(3,n|0);let a=this.cols*this.rows;this.h=new Float32Array(a),this.p=new Float32Array(a),this.speed=new Float32Array(a).fill(1),this.damp=new Float32Array(a).fill(1),this.wall=new Float32Array(a),this.trace=new Float32Array(a)}clear(){this.h.fill(0),this.p.fill(0),this.trace.fill(0),this.live=!1,this.peak=0}drop(t,n,a=1,i=3){let{cols:l,rows:c,h:o,p:f}=this,d=Math.max(1,i),m=Math.ceil(d*3);for(let g=Math.max(1,Math.floor(n-m));g<Math.min(c-1,Math.ceil(n+m));g++)for(let w=Math.max(1,Math.floor(t-m));w<Math.min(l-1,Math.ceil(t+m));w++){let T=w-t,M=g-n,x=(T*T+M*M)/(d*d),F=a*(1-x)*Math.exp(-x),v=g*l+w;o[v]+=F,f[v]+=F}this.age=0,this.live=!0,this.peak=Math.max(this.peak,a),this.front=Math.max(this.front,a)}step(t,n=1){if(!this.live||!(t>0))return this.live;t=Math.min(.05,t),this.age+=t;let{cols:a,rows:i,speed:l,damp:c,wall:o,trace:f}=this,d=Math.max(0,this.base*n),m=0;for(let _=0;_<l.length;_++)l[_]>m&&(m=l[_]);let g=Math.max(1,Math.min(8,Math.ceil(d*t*Math.sqrt(m)/.6))),w=this.calm,T=t/g,M=d*T*(d*T),x=this.mass*T*T,F=this.h,v=this.p;for(let _=0;_<g;_++){for(let K=1;K<i-1;K++)for(let S=1,D=K*a+1;S<a-1;S++,D++){let Z=F[D],q=F[D-1]+F[D+1]+F[D-a]+F[D+a]-4*Z,C=f[D],U=C>.02?Math.max(0,1-Math.abs(Z)/C):0,H=w*U*U*T,te=1-Math.min(.5,c[D]*T+H);v[D]=(Z+(Z-v[D])*te+M*l[D]*q-x*Z)*(1-o[D])*(1-Math.min(.5,H*.5))}let ee=F;F=v,v=ee}this.h=F,this.p=v;let A=this.drift[0]*t,r=this.drift[1]*t;(A||r)&&(this.carry(F,A,r),this.carry(v,A,r));for(let _=0;_<a;_++)F[_]=F[a+_]*.5,F[(i-1)*a+_]=F[(i-2)*a+_]*.5;for(let _=0;_<i;_++)F[_*a]=F[_*a+1]*.5,F[_*a+a-1]=F[_*a+a-2]*.5;let E=Math.exp(-t*this.fade),L=0;for(let _=0;_<F.length;_++){let ee=Math.abs(F[_]);ee>L&&(L=ee);let K=f[_]*E;f[_]=ee>=K?ee:K<1e-4?0:K}this.peak=L;let Y=this.bins.fill(0),Q=L*.05,re=0;for(let _=0;_<F.length;_++)F[_]>Q&&(Y[Math.min(63,F[_]/L*64|0)]++,re++);let J=0,ne=63;for(;ne>0&&(J+=Y[ne],!(J>=re*.08));ne--);return this.front=Math.max(L*.15,(ne+1)/64*L),L<.004?(this.clear(),!1):!0}carry(t,n,a){let{cols:i,rows:l}=this;this.spare.length!==t.length&&(this.spare=new Float32Array(t.length));let c=this.spare;for(let o=0,f=0;o<l;o++){let d=Math.min(l-1.001,Math.max(0,o-a)),m=d|0,g=d-m;for(let w=0;w<i;w++,f++){let T=Math.min(i-1.001,Math.max(0,w-n)),M=T|0,x=T-M,F=m*i+M;c[f]=(t[F]*(1-x)+t[F+1]*x)*(1-g)+(t[F+i]*(1-x)+t[F+i+1]*x)*g}}t.set(c)}slope(t,n){let{h:a,cols:i}=this,l=a.length;return n[0]=(a[Math.min(l-1,t+1)]-a[Math.max(0,t-1)])*.5,n[1]=(a[Math.min(l-1,t+i)]-a[Math.max(0,t-i)])*.5,n}};function ii(e,t,n=[-.5,-.8],a=e.cols,i=e.rows){let{cols:l,rows:c,speed:o,damp:f,wall:d}=e,m=Gt;if(t.length!==a*i*m)return n;let g=0,w=0,T=0;for(let M=0,x=0;M<c;M++){let F=Math.min(i-1,M*i/c|0);for(let v=0;v<l;v++,x++){let A=Math.min(a-1,v*a/l|0),r=(F*a+A)*m,E=t[r+3],L=t[r+8],Y=t[r+9],Q=t[r+2],re=t[r+1],J=A<a-1?m:0,ne=A>0?-m:0,_=F<i-1?a*m:0,ee=F>0?-a*m:0,K=Math.hypot(t[r+1+J]-t[r+1+ne],t[r+1+_]-t[r+1+ee]),S=Math.hypot(t[r+4],t[r+5]),D=Math.max(L,Y*.9),Z=1-Zt(.2,.8,E),q=Math.max(.12,Math.max(D,.2+.65*Z)*(1-.45*Zt(.55,.95,re)*(1-L)));o[x]=q*q;let C=Math.max(0,1-D);f[x]=.9*L+1.6*Y*(1-L)+C*(1.4+6.5*Zt(.25,.9,E)),d[x]=Math.min(.4,.35*Zt(.12,.35,K)*(1-L*.6)+.1*Zt(.6,1,S)*(1-D)),g+=(v/(l-1)-.5)*Q,w+=(M/(c-1)-.5)*Q,T+=Q}}if(oi(o,l,c,2),oi(f,l,c,1),T>.5){let M=Math.hypot(g,w);M/T>.02&&(n[0]=g/M,n[1]=w/M)}return n}function oi(e,t,n,a){let i=new Float32Array(e.length);for(let l=0;l<2;l++){let c=l?i:e,o=l?e:i;for(let f=0;f<n;f++)for(let d=0;d<t;d++){let m=0,g=0;for(let w=-a;w<=a;w++){let T=l?d:d+w,M=l?f+w:f;T<0||M<0||T>=t||M>=n||(m+=c[M*t+T],g++)}o[f*t+d]=m/g}}}function li(e,t,n,a,i=1,l=e.cols,c=e.rows){let{cols:o,rows:f,h:d,trace:m}=e,g=Gt,w=i/Math.max(.01,e.front),T=n[0],M=n[1],x=t.length===l*c*g;for(let F=0,v=0;F<f;F++){let A=Math.min(c-1,F*c/f|0);for(let r=0;r<o;r++,v++){let E=d[v]*w,L=(A*l+Math.min(l-1,r*l/o|0))*g,Y=x?t[L+9]:0,Q=x?Math.max(t[L+8],.75*(1-Zt(.1,.45,t[L+3]))*(1-Y)):0,re=Math.max(0,1-Math.max(Q,Y)),J=(d[r<o-1?v+1:v]-d[r>0?v-1:v])*.5*w,ne=(d[F<f-1?v+o:v]-d[F>0?v-o:v])*.5*w,_=-J*6+(x?t[L+4]*.35:0),ee=-ne*6+(x?t[L+5]*.35:0),K=_*T+ee*M,S=Math.max(-1,Math.min(1,K)),D=E>0?E:E*.45,Z=Q*(D*.8+S*.4*Math.min(1,Math.abs(E)*4))+Y*(Math.min(1,m[v]*w)*.3+D*.15)+re*(D*.55+S*.25*Math.min(1,Math.abs(E)*4)),q=Q*Math.max(0,S)**3*Math.min(1,Math.max(0,E)*3)*.9+re*Math.max(0,S)**4*Math.min(1,Math.max(0,E)*3)*.25;Z=Math.max(-1,Math.min(1,Z));let C=Math.round(Z*32767+32768);a[v*4]=C>>>8,a[v*4+1]=C&255,a[v*4+2]=Math.round(Math.min(1,q)*255),a[v*4+3]=255}}return a}var Ml=["none","flow","orb","drift","swell","caustics","contour","aurora","ripple","halo","interference","mesh","cascade","constellation"],It=["glyph","dot","pixel","mosaic","lego","voxel","disco","dither","hex","led","cmyk","stipple","engraving","crosshatch","woodblock","risograph","pointillism","inlay","tick","bayer"],Tl=[{value:"fluid",label:"Fluid",description:"An ink-in-water wake that bends the image and swirls the characters."},{value:"lantern",label:"Lantern",description:"A soft light follows the pointer and lifts the characters it passes, without distortion."},{value:"trail",label:"Trail",description:"The Asciify Trail: in the wake, sparse characters fill in and dense ones open up, then settle. No distortion."},{value:"loupe",label:"Loupe",description:"A glass loupe glides after the pointer and magnifies the characters it covers."},{value:"reveal",label:"Reveal",description:"Under a soft spotlight the characters take the source image's own colours. Best over a photo or video in one ink."},{value:"none",label:"Off",description:"The field stays still under the pointer."}],Fl={radius:.13,strength:.5,trail:.45,follow:12},wl={bloom:0,bloomRadius:2,scanlines:0,grain:0,chroma:0,curvature:0},kl={strength:.55,radius:.45},ft={radius:.075,force:1,dissipation:1.6,refraction:.03,glow:.55,resolution:128,curl:24},Al={charset:" .,:-=+*#%@",cellSize:12,cellAspect:1,cellFit:"pixel",font:'ui-monospace, "SF Mono", Menlo, Consolas, monospace',fontWeight:500,glyphScale:.8,mark:"glyph",dotScale:.9,markAngle:-35,accents:0,shuffle:0,sample:"area",linePitch:.5,lineWeight:1,sparkle:0,textRepeat:"flow",glyphOrder:"tone",color:"ink",ink:"#f3ba32",highlight:"auto",background:"transparent",brightness:0,contrast:1,gamma:1,invert:!1,levels:"auto",blend:"auto",saturation:1.1,ramp:[],shade:.5,backdrop:0,fit:"cover",focus:{x:.5,y:.5},vignette:0,drift:0,scene:"flow",scale:1,clear:!1,speed:1,hover:"fluid",fluid:ft,lantern:Fl,trail:kl,post:wl,scope:"all",tap:"surface",maxPixelRatio:2,respectReducedMotion:!0},z=(e,t,n,a)=>typeof e=="number"&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):a,rn=(e,t)=>typeof e=="string"&&/^#([\\da-f]{3}|[\\da-f]{6})$/i.test(e.trim())?e.trim().toLowerCase():t,si=/^[\\u0020-\\u007e\\u00a0-\\u02ff\\u0370-\\u0482\\u048a-\\u052f\\u2010-\\u20cf\\u2100-\\u2bff]*$/,tn;function Tt(e){return nn(e).slice()}var vr=new Map;function nn(e){let t=vr.get(e);if(t)return t;let n=Rl(e);return vr.size>=32&&vr.delete(vr.keys().next().value),vr.set(e,n),n}function Rl(e){if(!si.test(e)&&tn===void 0){let n=Intl.Segmenter;tn=n?new n(void 0,{granularity:"grapheme"}):null}return(tn&&!si.test(e)?Array.from(tn.segment(e),n=>n.segment):Array.from(e)).filter(n=>n!==\`
\`&&n!=="\\r"&&n!=="	").slice(0,256)}function Sl(e){let t=Tt(e).filter(n=>n.trim());return t.length>0&&t.filter($r).length*2>t.length}var Ll=(e,t,n)=>{let a=It.includes(e)?e:t;return(a==="glyph"||a==="inlay")&&Sl(n)},Cl=(e,t)=>{if(!Array.isArray(e))return t;let n=e.map(a=>rn(a,"")).filter(Boolean).slice(0,6);return n.length>=2?n:[]};function ma(e={},t=Al){let n=typeof e.charset=="string"&&Tt(e.charset).length>=2?e.charset:t.charset,a=t.fluid||ft,i=e.fluid===void 0?t.fluid:e.fluid,l=i===!1?!1:(()=>{let m=i===!0||!i?a:{...a,...i};return{radius:z(m.radius,.005,.5,ft.radius),force:z(m.force,0,8,ft.force),dissipation:z(m.dissipation,.05,20,ft.dissipation),refraction:z(m.refraction,0,.5,ft.refraction),glow:z(m.glow,0,2,ft.glow),resolution:Math.round(z(m.resolution,16,512,ft.resolution)),curl:z(m.curl,0,80,ft.curl)}})(),c=Ml.includes(e.scene)?e.scene:t.scene,o=!!e.clear&&typeof e.clear=="object"&&("element"in e.clear||"nodeType"in e.clear||"rects"in e.clear),f=e.clear===void 0||o?t.clear:e.clear,d=f?{x:z(f.x,-.5,1.5,.25),y:z(f.y,-.5,1.5,.3),width:z(f.width,0,2,.5),height:z(f.height,0,2,.4),feather:z(f.feather,.005,1,.12),shape:f.shape==="rect"?"rect":"ellipse",pointer:z(f.pointer,0,1,0)}:!1;return{charset:n,cellSize:z(e.cellSize,1,96,t.cellSize),cellAspect:Ll(e.mark,t.mark,n)?Math.max(1,z(e.cellAspect,.3,2,t.cellAspect)):z(e.cellAspect,.3,2,t.cellAspect),cellFit:e.cellFit==="fill"||e.cellFit==="pixel"?e.cellFit:t.cellFit,font:typeof e.font=="string"&&e.font.trim()?e.font:t.font,fontWeight:Math.round(z(e.fontWeight,100,900,t.fontWeight)),glyphScale:z(e.glyphScale,.3,1.6,t.glyphScale),mark:It.includes(e.mark)?e.mark:t.mark,dotScale:z(e.dotScale,.1,1.4,t.dotScale),markAngle:z(e.markAngle,-360,360,t.markAngle),accents:z(e.accents,0,.3,t.accents),shuffle:z(e.shuffle,0,4,t.shuffle),sample:e.sample==="point"||e.sample==="area"||e.sample==="shape"?e.sample:t.sample,linePitch:z(e.linePitch,.2,4,t.linePitch),lineWeight:z(e.lineWeight,.2,3,t.lineWeight),sparkle:z(e.sparkle,0,.05,t.sparkle),textRepeat:e.textRepeat==="row"||e.textRepeat==="flow"?e.textRepeat:t.textRepeat,glyphOrder:e.glyphOrder==="text"||e.glyphOrder==="tone"||e.glyphOrder==="scatter"?e.glyphOrder:t.glyphOrder,color:e.color==="source"||e.color==="ink"?e.color:t.color,ink:rn(e.ink,t.ink),highlight:e.highlight==="auto"?"auto":rn(e.highlight,t.highlight),ramp:Cl(e.ramp,t.ramp),background:e.background==="transparent"?"transparent":rn(e.background,t.background),brightness:z(e.brightness,-1,1,t.brightness),contrast:z(e.contrast,0,4,t.contrast),gamma:z(e.gamma,.2,5,t.gamma),invert:typeof e.invert=="boolean"?e.invert:t.invert,levels:e.levels==="none"||e.levels==="auto"?e.levels:t.levels,blend:e.blend==="auto"||e.blend==="coarse"||e.blend==="on"||e.blend==="off"?e.blend:t.blend,saturation:z(e.saturation,0,3,t.saturation),shade:z(e.shade,0,1,t.shade),backdrop:z(e.backdrop,0,1,t.backdrop),fit:e.fit==="contain"||e.fit==="cover"?e.fit:t.fit,focus:{x:z(e.focus?.x,0,1,t.focus.x),y:z(e.focus?.y,0,1,t.focus.y)},vignette:z(e.vignette,0,1,t.vignette),drift:z(e.drift,0,2,t.drift),scene:c,scale:z(e.scale,.2,6,t.scale),clear:d,speed:z(e.speed,0,5,t.speed),hover:Tl.some(m=>m.value===e.hover)?e.hover:t.hover,fluid:l,lantern:{radius:z(e.lantern?.radius,.02,.6,t.lantern.radius),strength:z(e.lantern?.strength,0,1.5,t.lantern.strength),trail:z(e.lantern?.trail,0,3,t.lantern.trail),follow:z(e.lantern?.follow,1,60,t.lantern.follow)},trail:{strength:z(e.trail?.strength,0,1,t.trail.strength),radius:z(e.trail?.radius,.1,1,t.trail.radius)},post:{bloom:z(e.post?.bloom,0,2,t.post.bloom),bloomRadius:z(e.post?.bloomRadius,.5,8,t.post.bloomRadius),scanlines:z(e.post?.scanlines,0,1,t.post.scanlines),grain:z(e.post?.grain,0,1,t.post.grain),chroma:z(e.post?.chroma,0,1,t.post.chroma),curvature:z(e.post?.curvature,0,1,t.post.curvature)},scope:e.scope===void 0?t.scope:ni(e.scope),tap:e.tap==="ring"||e.tap==="none"||e.tap==="surface"?e.tap:t.tap,maxPixelRatio:z(e.maxPixelRatio,.5,4,t.maxPixelRatio),respectReducedMotion:typeof e.respectReducedMotion=="boolean"?e.respectReducedMotion:t.respectReducedMotion}}function pa(e,t,n,a,i,l={x:.5,y:.5}){if(!(e>0&&t>0&&n>0&&a>0))return{scale:[1,1],offset:[0,0]};let c=e/t,o=n/a,f=o>c,d=i==="cover"?f?[c/o,1]:[1,o/c]:f?[1,o/c]:[c/o,1],m=i==="cover"?[(1-d[0])*l.x,(1-d[1])*l.y]:[(1-d[0])*.5,(1-d[1])*.5];return{scale:d,offset:m}}function ci(e,t,n,a,i,l,c=8){if(!(n>=16&&a>=16&&e>0&&t>0&&i>0))return 1;let o=l==="cover"?Math.min(e/n,t/a):Math.max(e/n,t/a),f=c/i/o;return f>.5?1:2**-Math.floor(Math.log2(1/f))}function ui(e,t,n,a,i,l,c){if(e!=="fill"||!(i>0&&l>0))return[c.width,c.height];let o=t*a,f=o*n;return[i/Math.max(1,Math.floor(i/f+1e-6)),l/Math.max(1,Math.floor(l/o+1e-6))]}function an(e,t,n,a){let i=Math.max(2,Math.round(e*n)),l=Math.max(2,Math.round(i*t)),c=Math.min(16,Math.max(1,a)),o=Math.ceil(a/c);return{width:l,height:i,columns:c,rows:o,atlasWidth:c*l,atlasHeight:o*i}}function yr(e){let t=e.replace("#",""),n=t.length===3?t.split("").map(i=>i+i).join(""):t,a=Number.parseInt(n,16);return Number.isFinite(a)&&n.length===6?[(a>>16&255)/255,(a>>8&255)/255,(a&255)/255]:[0,0,0]}function ga(e){let t=new Uint32Array(256),n=0;for(let c=0;c+3<e.length;c+=4)e[c+3]<8||(t[Math.round(.2126*e[c]+.7152*e[c+1]+.0722*e[c+2])]++,n++);if(!n)return[0,1];let a=c=>{let o=0;for(let f=0;f<256;f++)if(o+=t[f],o>=n*c)return f/255;return 1},i=a(.02),l=a(.98);return l-i<.08?[0,1]:[i,l]}var Jt=e=>e.hover==="fluid"&&!e.fluid?"none":e.hover;function fi(e,t,n=24,a=.12,i="ellipse"){return e.width>0&&e.height>0?{x:(t.left-n-e.left)/e.width,y:(t.top-n-e.top)/e.height,width:(t.width+n*2)/e.width,height:(t.height+n*2)/e.height,feather:a,shape:i}:!1}function hi(e){let t=Tt(e),n=[];for(let a=0;a<t.length&&n.length<16;){if(!t[a].trim()){a++;continue}let i=a;for(;a<t.length&&t[a].trim();)a++;n.push(i,a-i)}return n}function di(e,t,n=256){let a=Math.min(.16666666666666666,n/Math.max(1,e,t));return[Math.max(2,Math.round(e*a)),Math.max(2,Math.round(t*a))]}function mi(e,t,n,a,i=8,l=28,c=new Uint8Array(n*a)){let o=n*a;if(c.length!==o&&(c=new Uint8Array(o)),c.fill(0),!(t.width>0&&t.height>0)||!e.length)return c;let f=n/t.width,d=a/t.height,m=Math.max(0,Math.round(l/2.56*f)),g=i+l*.5;for(let x of e){if(!(x.width>0&&x.height>0))continue;let F=Math.max(0,Math.round((x.left-g-t.left)*f)),v=Math.min(n,Math.round((x.left+x.width+g-t.left)*f)),A=Math.max(0,Math.round((x.top-g-t.top)*d)),r=Math.min(a,Math.round((x.top+x.height+g-t.top)*d));for(let E=A;E<r;E++)c.fill(255,(a-1-E)*n+F,(a-1-E)*n+Math.max(F,v))}if(!m)return c;let w=new Float32Array(Math.max(n,a)),T=new Float32Array(Math.max(n,a)+1),M=(x,F,v)=>{for(let A=0;A<3;A++){for(let r=0;r<x;r++)w[r]=c[v+r*F];T[0]=0;for(let r=0;r<x;r++)T[r+1]=T[r]+w[r];for(let r=0;r<x;r++){let E=Math.max(0,r-m),L=Math.min(x,r+m+1);c[v+r*F]=Math.round((T[L]-T[E])/(L-E))}}};for(let x=0;x<a;x++)M(n,1,x*n);for(let x=0;x<n;x++)M(a,n,x);return c}var _l=20,Pl=3,Dl=.15,Gl=/\\.(mp4|webm|mov|m4v|ogv)(\\?|#|$)/i;var Il=()=>{let e=typeof navigator>"u"?void 0:navigator;return 1e3/(!!e&&(e.hardwareConcurrency>0&&e.hardwareConcurrency<=2||!!e.deviceMemory&&e.deviceMemory<=2||!!e.connection?.saveData)?30:60)-2},Ul=3840*2160;var pi=new WeakMap;function wt(e,t){let n=pi.get(e);(!n||n.length!==t.length)&&pi.set(e,n=new Float64Array(t.length).fill(NaN));let a=!1;for(let i=0;i<t.length;i++)n[i]!==t[i]&&(a=!0,n[i]=t[i]);return a}var Ol=[new Float64Array(1),new Float64Array(2),new Float64Array(3),new Float64Array(4)],Mr=(e,t,n,a)=>{let i=a!==void 0?4:n!==void 0?3:t!==void 0?2:1,l=Ol[i-1];return l[0]=e,i>1&&(l[1]=t),i>2&&(l[2]=n),i>3&&(l[3]=a),l},N=(e,t,n)=>{t&&wt(t,Mr(n))&&e.uniform1f(t,n)},Ae=(e,t,n)=>{t&&wt(t,Mr(n))&&e.uniform1i(t,n)},We=(e,t,n,a)=>{t&&wt(t,Mr(n,a))&&e.uniform2f(t,n,a)},Bl=(e,t,n,a,i)=>{t&&wt(t,Mr(n,a,i))&&e.uniform3f(t,n,a,i)},Ft=(e,t,n,a,i,l)=>{t&&wt(t,Mr(n,a,i,l))&&e.uniform4f(t,n,a,i,l)},Wl=(e,t,n)=>{t&&wt(t,n)&&e.uniform2fv(t,n)},Er=(e,t,n)=>{t&&wt(t,n)&&e.uniform3fv(t,n)},xa=(e,t,n)=>{t&&wt(t,n)&&e.uniform4fv(t,n)},va=0,Nl=2,Hl=1280*720,on={alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance"},ya=(e,t)=>\`\${e.fontWeight} \${Math.max(1,t.height*e.glyphScale)}px \${e.font}\`,gi=(e,t)=>\`\${nn(e.charset).join("")}\\0\${ya(e,t)}\\0\${t.width}x\${t.height}x\${t.columns}\`;function Xl(e,t,n,a){let i=Math.min(globalThis.devicePixelRatio||1,e.maxPixelRatio,Math.sqrt(Ul/Math.max(1,t*n)));return a<1&&i>1?Math.max(1,i*a):i}var Ut={atlas:(e,t,n)=>xi(e,t,n),shapes:e=>zl(e)},bi=(e,t)=>gi(e,t);function xi(e,t,n){let a=Tt(e.charset),i=document.createElement("canvas");i.width=t.atlasWidth,i.height=t.atlasHeight;let l=i.getContext("2d");l.fillStyle="#fff",l.textAlign="center",l.textBaseline="alphabetic";let c=ya(e,t),o=Math.max(1,t.height*e.glyphScale),f=\`\${e.fontWeight} \${o}px \${ri}, \${e.font}\`;l.font=c;let d=l.measureText("M"),m=d.actualBoundingBoxAscent||t.height*e.glyphScale*.7,g=d.actualBoundingBoxDescent||0,w=(t.height+m-g)/2;a.forEach((x,F)=>{let v=F%t.columns*t.width+t.width/2,A=Math.floor(F/t.columns)*t.height+w,r=$r(x);if(l.save(),l.beginPath(),l.rect(v-t.width/2,A-w,t.width,t.height),l.clip(),r){l.font=f;let E=l.measureText(x),L=Math.max(E.width,(E.actualBoundingBoxLeft||0)+(E.actualBoundingBoxRight||0)),Y=(E.actualBoundingBoxAscent||o*.88)+(E.actualBoundingBoxDescent||o*.12),Q=Math.min(1,t.width*.94/Math.max(1,L),t.height*.94/Math.max(1,Y));l.translate(v,Math.floor(F/t.columns)*t.height+t.height/2),l.scale(Q,Q),l.translate(((E.actualBoundingBoxLeft||0)-(E.actualBoundingBoxRight||0))/2,((E.actualBoundingBoxAscent||o*.88)-(E.actualBoundingBoxDescent||o*.12))/2),l.fillText(x,0,0),l.font=c}else{let E=l.measureText(x).width;l.translate(v,A),E>t.width*.96&&l.scale(t.width*.96/E,1),l.fillText(x,0,0)}l.restore()});let T=!0,M=document.fonts;try{T=M?.check?M.check(c,a.join("")):!0}catch{}return n&&queueMicrotask(()=>{i.width=i.height=1}),{image:i,final:T}}function zl(e){let t=Tt(e.charset),n=new Uint8Array(t.length*16),a=an(60,e.cellAspect,1,t.length);try{let{image:i}=xi(e,a,!1),l=i,c=l.width,o=l.getContext("2d",{willReadFrequently:!0}).getImageData(0,0,l.width,l.height).data;l.width=l.height=1,t.forEach((f,d)=>{let m=d%a.columns*a.width,g=Math.floor(d/a.columns)*a.height,w=new Float64Array(15),T=new Float64Array(15),M=0;for(let x=0;x<a.height;x++)for(let F=0;F<a.width;F++){let v=o[((g+x)*c+m+F)*4+3]/255,A=Math.min(4,Math.floor(x*5/a.height))*3+Math.min(2,Math.floor(F*3/a.width));w[A]+=v,T[A]++,M+=v}for(let x=0;x<15;x++)n[d*16+x]=Math.round(255*w[x]/Math.max(1,T[x]));n[d*16+15]=Math.round(255*M/(a.width*a.height))})}catch{}return n}var ql=(e,t)=>e.length===t.length&&e.every((n,a)=>n===t[a]);function vi(e,t={}){let n=s=>typeof HTMLElement<"u"&&s instanceof HTMLElement,a=s=>{let u=s.clear;return i(u)?{element:null,rest:{...s,clear:!1}}:n(u)?{element:{element:u},rest:{...s,clear:void 0}}:u&&typeof u=="object"&&n(u.element)?{element:u,rest:{...s,clear:void 0}}:{element:null,rest:s}},i=s=>!!s&&typeof s=="object"&&"rects"in s,l=a(t).element,c=i(t.clear)?t.clear:null,o=ma(a(t).rest),f=t.onError,d=e.ownerDocument,m=!d||typeof document>"u"||d===document,g=t.context??"auto",w=()=>{let s=e.clientWidth||0,u=e.clientHeight||0,b=Math.min(globalThis.devicePixelRatio||1,o.maxPixelRatio);return s*u*b*b},M=!m||g==="own"||g==="auto"&&va<Nl&&w()>=Hl?e.getContext("webgl2",on):null,x=!M&&m?ei():null,F=x?e.getContext("2d",{alpha:!0}):null,v=!!(x&&F),A=v?x.gl:M??e.getContext("webgl2",on);if(!A)throw new Error("WebGL2 is not available for the glyph field.");let r=A;v||va++;let E=ca(r),L=v?null:r.getContextAttributes(),Y=!!L&&Object.keys(on).every(s=>L[s]===on[s]),Q=v?null:new xr(r,()=>{Lt()&&he()}),re=()=>v?x.frames:Q;v&&ti(e,!0),e.setAttribute("role","img"),e.setAttribute("aria-label",t.label??"ASCII artwork"),e.dataset.renderer="glyph-field";let J=!1,ne=v?null:r.getExtension("KHR_parallel_shader_compile"),_=null,ee=null,K=null,S,D,Z=null,q=null,C=[],U=[],H=null,te=!1,le=null,pe=null,De=[],V=0,ae=0,Re=1,Me=0,xe=an(o.cellSize,o.cellAspect,1,2),Le=2,Te=0,$e=0,tt=0,O=null,ve=!1,He=null,Ke=0,de=0,Ye=0,Xe=null,Fe=0,rt=0,ht=0,nt=!0,dt=0,at=[0,1],ot=-1/0,Tr=-1/0,Fr=!1,Bt=Il(),it=new Float32Array(16),Qe=!1,tr=0,mt=0,se=!0,Ve=!1,ke=!1,At=!1,h=!1,P=!0,R=(t.effects??[]).slice(0,4),ge=!!t.live,ce=[],j={target:null,at:[-1,-1],presence:0,data:new Float32Array(32)},ue=null,me=null,I=1/60,B=0,X=0,ie=[],fe=new Float32Array(16),Ce=()=>{if(!l)return;let{element:s,padding:u=32,feather:b=.16,shape:y="rect",pointer:p=0}=l,k=fi(e.getBoundingClientRect(),s.getBoundingClientRect(),u,b,y),$=k&&p>0?{...k,pointer:Math.min(1,Math.max(0,p))}:k,W=o.clear;JSON.stringify(W)!==JSON.stringify($)&&(o={...o,clear:$},se=!0)},Se=null,Ge=new Uint8Array(0),Ie=0,ze=0,_e=!1,lt=null,Ze=new Float64Array(0),st=!0,Ti=()=>{if(!c){_e&&(_e=!1,se=!0);return}let s=c.rects,u=typeof s=="function"?s():s;if(u===lt&&!st)return;lt=u;let b=e.getBoundingClientRect(),[y,p]=di(b.width,b.height),k=new Float64Array(u.length*4+6);k[0]=b.left,k[1]=b.top,k[2]=b.width,k[3]=b.height,k[4]=c.padding??8,k[5]=c.softness??28,u.forEach((W,oe)=>{k[6+oe*4]=W.left,k[7+oe*4]=W.top,k[8+oe*4]=W.width,k[9+oe*4]=W.height});let $=!st&&k.length===Ze.length&&k.every((W,oe)=>W===Ze[oe]);st=!1,!($&&_e)&&(Ze=k,Ge=mi(u,b,y,p,k[4],k[5],Ge),!ke&&(Se??(Se=Je(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,Se),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),y!==Ie||p!==ze?r.texImage2D(r.TEXTURE_2D,0,r.R8,y,p,0,r.RED,r.UNSIGNED_BYTE,Ge):r.texSubImage2D(r.TEXTURE_2D,0,0,0,y,p,r.RED,r.UNSIGNED_BYTE,Ge),r.pixelStorei(r.UNPACK_ALIGNMENT,4),Ie=y,ze=p,_e=!0,se=!0))},Ta=()=>{se=!0,he()},Fa=!1,cn=()=>{let s=!!c&&typeof c.rects=="function"&&typeof window<"u"&&typeof window.addEventListener=="function";s!==Fa&&(Fa=s,s?window.addEventListener("scroll",Ta,{passive:!0,capture:!0}):window.removeEventListener("scroll",Ta,{capture:!0}))},un=s=>s==="lantern"||s==="loupe"||s==="reveal",we={target:null,at:null,strength:0,trail:[]},rr=new Float32Array(36),Ue=null,pt=null,wr=!1,wa=()=>{if(!V||!ae)return null;let s=V/ae,u=Math.round(s>=1?128:128*s),b=Math.round(s>=1?128/s:128);return(!Ue||Ue.width!==u||Ue.height!==b)&&(Ue=new Kr(u,b),pt||(pt=Je(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,pt),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,u,b,0,r.RGBA,r.UNSIGNED_BYTE,Ue.pixels),wr=!0),Ue},Fi=s=>{let u=wa();return!u||!u.active?!1:(u.step(s),r.bindTexture(r.TEXTURE_2D,pt),r.texSubImage2D(r.TEXTURE_2D,0,0,0,u.width,u.height,r.RGBA,r.UNSIGNED_BYTE,u.pixels),wr=!0,!0)},be=null,Wt=null,fn=new Uint8Array(0),gt=!1,nr=null,Nt=null,hn=-1,ka=[-.5,-.8],kr=[0,0],Aa=()=>{if(!(!be||!O))try{if(Nt??(Nt=document.createElement("canvas").getContext("2d",{willReadFrequently:!0})),!Nt)return;let s=O instanceof HTMLVideoElement,u=s?be.cols>>1:be.cols,b=s?be.rows>>1:be.rows,y=Nt.canvas;y.width!==u||y.height!==b?(y.width=u,y.height=b):Nt.clearRect(0,0,u,b);let p=Ke||1,k=de||1;Nt.drawImage(O,et.offset[0]*p,et.offset[1]*k,et.scale[0]*p,et.scale[1]*k,0,0,u,b),nr=ai(Nt.getImageData(0,0,u,b).data,u,b,nr),kr[0]=u,kr[1]=b,ii(be,nr,ka,u,b)}catch{}},Ra=(s,u,b)=>{if(!V||!ae)return;let y=V/ae,p=Math.round(y>=1?128:128*y),k=Math.round(y>=1?128/y:128);(!be||be.cols!==p||be.rows!==k)&&(be=new en(p,k),nr=null,fn=new Uint8Array(p*k*4),Wt??(Wt=Je(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,Wt),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,p,k,0,r.RGBA,r.UNSIGNED_BYTE,null)),be.base=Math.min(p,k)*1.1,be.mass=0,be.calm=7,be.fade=1.6,Aa(),hn=ht,be.drop(s*(p-1),u*(k-1),b,2.2),he()},wi=s=>{if(!be?.live||!Wt)return gt?(gt=!1,!0):!1;O instanceof HTMLVideoElement&&hn!==ht&&(Aa(),hn=ht),be.step(s,.45+.55*Math.exp(-be.age/.7));let u=Math.min(1,Math.exp(-(be.age-.9)/.5));return u<.02?(be.clear(),gt=!1,!0):(li(be,nr??new Float32Array(0),ka,fn,u,kr[0],kr[1]),r.bindTexture(r.TEXTURE_2D,Wt),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.texSubImage2D(r.TEXTURE_2D,0,0,0,be.cols,be.rows,r.RGBA,r.UNSIGNED_BYTE,fn),gt=!0,!0)},ki=(s,u)=>{let b=o.lantern,y=we.target;if(y){let k=we.at;if(!k)we.at=[y[0],y[1]];else if(bt())k[0]=y[0],k[1]=y[1];else{let oe=1-Math.exp(-b.follow*s);k[0]+=(y[0]-k[0])*oe,k[1]+=(y[1]-k[1])*oe}let $=we.at,W=we.trail[we.trail.length-1];b.trail>0&&(!W||u-W.born>28&&Math.hypot($[0]-W.x,$[1]-W.y)>.004)&&(we.trail.push({x:$[0],y:$[1],born:u}),we.trail.length>12&&we.trail.shift())}we.strength+=((y?1:0)-we.strength)*(1-Math.exp(-s*(y?9:5)));let p=we.trail;for(let k=p.length-1;k>=0;k--)b.trail>0&&u-p[k].born<b.trail*4e3||p.splice(k,1);rr.fill(0);for(let k=0;k<p.length;k++){let $=p[k];rr[k*3]=$.x,rr[k*3+1]=$.y,rr[k*3+2]=.55*Math.exp(-(u-$.born)/1e3/Math.max(.01,b.trail))}return we.strength>.003||p.length>0},dn=0,Sa=typeof matchMedia=="function"?matchMedia("(prefers-reduced-motion: reduce)"):null,La=!!Sa?.matches,bt=()=>o.respectReducedMotion&&La,mn,Ai=new Promise(s=>{mn=s}),Rt=!0,Ht=s=>f?.(s instanceof Error?s:new Error(String(s))),Ca=(s,u)=>{let b=r.createShader(s);return De.push(b),r.shaderSource(b,u),r.compileShader(b),b},ar=s=>{if(v)return x.program(s);pe??(pe=Ca(r.VERTEX_SHADER,yo));let u=r.createProgram(),b=Ca(r.FRAGMENT_SHADER,s);return r.attachShader(u,pe),r.attachShader(u,b),r.linkProgram(u),{program:u,locations:null,fragment:b}},Ar=(s,u=!1)=>{if(s.locations)return!0;if(v)return x.linked(s,u);let{program:b,fragment:y}=s;if(!u&&ne&&!r.getProgramParameter(b,ne.COMPLETION_STATUS_KHR))return!1;if(!r.getProgramParameter(b,r.LINK_STATUS)){if(r.isContextLost())return!1;throw new Error(r.getShaderInfoLog(y)||r.getProgramInfoLog(b)||"Glyph field program failed to link.")}let p={};for(let k=r.getProgramParameter(b,r.ACTIVE_UNIFORMS)-1;k>=0;k--){let $=r.getActiveUniform(b,k).name.replace(/\\[0\\]$/,"");p[$]=r.getUniformLocation(b,$)}return s.locations=p,!0},pn=(s=!1)=>{if(!_||!ee)return!1;try{if(!Ar(_,s))return!1}catch(u){if(!R.length)throw u;let b=R.map(y=>y.name).join(", ");return Ln([]),Sr(),Ht(new Error(\`Field effects (\${b}) did not compile, so the field draws without them. \${u instanceof Error?u.message:String(u)}\`)),!1}return Ar(ee,s)},Je=s=>{let u=r.createTexture();return r.bindTexture(r.TEXTURE_2D,u),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,s),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,s===r.LINEAR_MIPMAP_LINEAR?r.LINEAR:s),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),u},gn=()=>{q&&(r.deleteTexture(q.ink),r.deleteTexture(q.under),r.deleteFramebuffer(q.buffer),q.glow&&r.deleteTexture(q.glow),q=null)},_a=()=>ui(o.cellFit,o.cellSize,o.cellAspect,Re,V,ae,xe),Ri=()=>{let[s,u]=_a(),b=Math.ceil(V/s-1e-4),y=Math.ceil(ae/u-1e-4),p=o.post.bloom>0;if(q&&q.columns===b&&q.rows===y&&!!q.glow===p)return q;gn();let k=()=>{let ut=Je(r.NEAREST);return r.texStorage2D(r.TEXTURE_2D,1,J?r.RGBA8:r.RGBA16F,b,y),ut},$=k(),W=k(),oe=r.createFramebuffer();r.bindFramebuffer(r.FRAMEBUFFER,oe),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,$,0),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT1,r.TEXTURE_2D,W,0);let qe=null;return p&&(qe=Je(r.LINEAR_MIPMAP_LINEAR),r.texStorage2D(r.TEXTURE_2D,Math.floor(Math.log2(Math.max(b,y)))+1,r.RGBA8,b,y),r.bindFramebuffer(r.FRAMEBUFFER,oe),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT2,r.TEXTURE_2D,qe,0)),r.drawBuffers(qe?[r.COLOR_ATTACHMENT0,r.COLOR_ATTACHMENT1,r.COLOR_ATTACHMENT2]:[r.COLOR_ATTACHMENT0,r.COLOR_ATTACHMENT1]),q={ink:$,under:W,glow:qe,buffer:oe,columns:b,rows:y}},bn=()=>!!o.fluid&&Jt(o)==="fluid",xn=()=>{H?.release(),te=!1,C.forEach(s=>r.deleteTexture(s)),U.forEach(s=>r.deleteFramebuffer(s)),C=[],U=[]};function Pa(){K&&!v&&r.deleteProgram(K.program),K=ar(Mo(J)),v?H?.release():H?.dispose(),H=J?null:To(r,ar,s=>Ar(s))}let Da=()=>{xn();let s=o.fluid;if(!s||!bn()||!V||!ae)return;K||Pa();let u=s.resolution,b=V/ae;if(Te=b>=1?u:Math.max(8,Math.round(u*b)),$e=b>=1?Math.max(8,Math.round(u/b)):u,te=!!H&&H.resize(Te,$e),te){tt=0;return}let y=()=>{xn();for(let p=0;p<2;p++){let k=Je(r.LINEAR);r.texImage2D(r.TEXTURE_2D,0,J?r.RGBA8:r.RGBA16F,Te,$e,0,r.RGBA,J?r.UNSIGNED_BYTE:r.HALF_FLOAT,null);let $=r.createFramebuffer();r.bindFramebuffer(r.FRAMEBUFFER,$),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,k,0),C.push(k),U.push($)}return r.checkFramebufferStatus(r.FRAMEBUFFER)===r.FRAMEBUFFER_COMPLETE};if(!y()){if(J)throw new Error("The glyph field could not allocate its fluid buffers.");J=!0,Sr(),Pa(),y()}for(let p of U)r.bindFramebuffer(r.FRAMEBUFFER,p),r.viewport(0,0,Te,$e),r.clearColor(J?.5:0,J?.5:0,0,1),r.clear(r.COLOR_BUFFER_BIT);r.bindFramebuffer(r.FRAMEBUFFER,null),tt=0},Rr=-1,or=!1,vn=s=>s.post.bloom>0||s.post.scanlines>0||s.post.grain>0||s.post.chroma>0||s.post.curvature>0;function Sr(){_&&!v&&r.deleteProgram(_.program),ee&&!v&&r.deleteProgram(ee.program),gn(),_=ar(Nr(J,R)),Rr=It.indexOf(o.mark),or=vn(o),ee=ar(fr(Rr,or)),(v?!x.canCompileInParallel:!ne)&&pn(!0)}let Ga=()=>ya(o,xe),yn=()=>{se=!0,he()},En=()=>gi(o,xe),Mn=()=>{if(Le=Tt(o.charset).length,xe=an(o.cellSize,o.cellAspect,Re,Le),Me=Re,v){let b=En();if(Z?.key!==b){let y=Z;Z=x.atlas(b,Tn,yn),x.releaseAtlas(y,yn),S=Z.texture}se=!0;return}let{image:u}=Tn();r.bindTexture(r.TEXTURE_2D,S),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,r.RGBA,r.UNSIGNED_BYTE,u),typeof u.getContext=="function"&&(u.width=u.height=1),se=!0};function Tn(){return Ut.atlas(o,xe,v)}let Ia=typeof document>"u"?void 0:document.fonts,Fn=()=>{if(!Ia?.load)return;let s=Ga();Ia.load(s,Tt(o.charset).join("")).then(()=>{if(!(Ve||ke||Ga()!==s)){if(_r++,!v){Mn(),he();return}Z&&!Z.final&&Z.key===En()&&x.paintAtlas(Z,Tn)}},()=>{})},Ua=s=>s.trim().replace(/^["']|["']$/g,"").toLowerCase(),Si=s=>{let u=s.fontfaces??[],b=o.font.split(",").map(Ua);u.some(y=>b.includes(Ua(y.family)))&&Fn()},wn=()=>{if(at=[0,1],Dr=!1,!(!O||o.levels==="none"))try{let s=document.createElement("canvas");s.width=s.height=64;let u=s.getContext("2d",{willReadFrequently:!0});O===Xe&&(u.imageSmoothingQuality="medium"),u.drawImage(O,0,0,64,64),at=ga(u.getImageData(0,0,64,64).data)}catch{at=[0,1]}},Xt=null,Lr=null,zt=!1,xt=-1/0,Cr=new Uint8Array(0),qt=null,kn=()=>{if(zt=!1,lr=!1,!O||o.scope==="all")return;let s=Ke||1,u=de||1,b=Math.max(8,Math.round(s>=u?96:96*s/u)),y=Math.max(8,Math.round(u>=s?96:96*u/s));try{if(qt??(qt=document.createElement("canvas").getContext("2d",{willReadFrequently:!0})),!qt)return;let p=qt.canvas;p.width!==b||p.height!==y?(p.width=b,p.height=y):qt.clearRect(0,0,b,y),qt.drawImage(O,0,0,b,y),Oa(qt.getImageData(0,0,b,y).data,b,y)}catch{return}},Oa=(s,u,b)=>{if(zt=!1,lr=!1,!(!O||o.scope==="all")&&(Lr=Yr(s,u,b,null,Lr),Lr.key!=="none")){Cr.length!==u*b*4&&(Cr=new Uint8Array(u*b*4));for(let y=0;y<u*b;y++)Cr[y*4+3]=Math.round(Lr.subject[y]*255);Xt??(Xt=Je(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,Xt),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,u,b,0,r.RGBA,r.UNSIGNED_BYTE,Cr),zt=!0}},St=null,An="",_r=0,Ba="",Wa=null,Na=null,Ha=-1,vt=!1,Vt=null,ir={levels:!1,scope:!1},Pr=0,Rn=-1/0,ct,Dr=!1,lr=!1,Li=()=>{let s=Vt?.poll();s&&(ir.levels&&o.levels!=="none"&&(at=ga(s.data)),ir.scope&&Oa(s.data,s.width,s.height),(ir.levels||ir.scope)&&(se=!0))},Xa=null,za=0,qa=0,sr=()=>{if(!O)return;let s=performance.now(),u=O instanceof HTMLVideoElement||ge;u&&ct===void 0&&(ct=Ao(r));let b=u&&!!ct;u&&!b&&Li(),Pr++;let y=Pr-Rn>=8,p=!u||ot===-1/0?"now":s-ot>1500&&y&&o.levels!=="none"?"later":null,k=!u||xt===-1/0?"now":s-xt>160&&y&&o.scope!=="all"&&o.hover!=="none"?"later":null;!b&&p==="now"&&(wn(),ot=s),!b&&k==="now"&&(kn(),xt=s),r.bindTexture(r.TEXTURE_2D,D),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1);try{let $=O,W=$.videoWidth||$.naturalWidth||$.width,oe=$.videoHeight||$.naturalHeight||$.height;if(Xa===D&&za===W&&qa===oe&&W&&oe?r.texSubImage2D(r.TEXTURE_2D,0,0,0,r.RGBA,r.UNSIGNED_BYTE,O):(r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,r.RGBA,r.UNSIGNED_BYTE,O),Xa=D,za=W,qa=oe),u?vt=!0:(r.generateMipmap(r.TEXTURE_2D),vt=!1),rt=W*oe*4*4/3,b){let jt=!!p&&o.levels!=="none",ur=!!k&&o.scope!=="all"&&o.hover!=="none";(jt||ur)&&(vt&&(r.generateMipmap(r.TEXTURE_2D),vt=!1),jt&&(ct.measureLevels(D,W,oe),Dr=!0),ur&&(ct.measureScope(D,W,oe),lr=!0,zt=!0),Rn=Pr,se=!0),p&&(ot=s),k&&(xt=s);return}let qe=p==="later",ut=k==="later";(qe||ut)&&!Vt?.pending&&(Vt??(Vt=Fo(r)),vt&&(r.generateMipmap(r.TEXTURE_2D),vt=!1),Vt.request(D,W,oe,128)?(ir={levels:qe,scope:ut},Rn=Pr,qe&&(ot=s),ut&&(xt=s)):(qe&&(wn(),ot=s),ut&&(kn(),xt=s)))}catch($){Ht($)}},Va=()=>{Vt=null,St=null,An="",J=!r.getExtension("EXT_color_buffer_float")&&!r.getExtension("EXT_color_buffer_half_float"),Sr(),le=v?x.vertexArray():r.createVertexArray(),v||(S=Je(r.NEAREST)),D=Je(r.LINEAR_MIPMAP_LINEAR),r.bindTexture(r.TEXTURE_2D,D),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,1,1,0,r.RGBA,r.UNSIGNED_BYTE,new Uint8Array([0,0,0,255])),r.generateMipmap(r.TEXTURE_2D),V=ae=0,Me=0,Lt(),Fn(),O&&sr()};function Lt(){let s=e.clientWidth||e.clientHeight?{width:e.clientWidth,height:e.clientHeight}:e.getBoundingClientRect();Fr=!s.width||!s.height;let u=Xl(o,s.width,s.height,re().scale),b=Math.max(1,Math.round(s.width*u)),y=Math.max(1,Math.round(s.height*u));if(b===V&&y===ae&&u===Re)return!1;let p=!V||Math.abs(b/y-V/ae)>.01;return Re=u,V=b,ae=y,e.width=V,e.height=ae,Me!==Re&&Mn(),(p||bn()&&!C.length&&!te)&&Da(),se=!0,!0}let Ci=()=>h||X>=2&&!(O instanceof HTMLVideoElement)?!1:O instanceof HTMLVideoElement&&!O.paused&&!O.ended?!0:bt()?!1:!O&&o.scene!=="none"||o.drift>0||o.post.grain>0||R.some(u=>u.animate),_i=(s,u)=>{let b=o.fluid;if(!b||!U.length&&!te||(te?!H?.ready():!K||!Ar(K)))return;let y=V/ae,p=me;if(me=null,te&&H){let oe=5200*b.force*(bt()?.35:1);p&&(dn=u+Math.min(9,6/Math.max(.3,b.dissipation))*1e3),H.step(p?{from:p.from,to:p.to,force:[(p.to[0]-p.from[0])*oe,(p.to[1]-p.from[1])*oe]}:null,{dt:Math.min(s,1/60),radius:b.radius*1.1,curl:b.curl,dissipation:b.dissipation,aspect:y});return}let k=0,$=0;if(p){let oe=(bt()?1:3)*b.force;k=(p.to[0]-p.from[0])*y*oe*4,$=(p.to[1]-p.from[1])*oe*4,dn=u+7/Math.min(b.dissipation,b.dissipation*1.1)*1e3}let W=K.locations;r.bindFramebuffer(r.FRAMEBUFFER,U[1-tt]),r.viewport(0,0,Te,$e),r.useProgram(K.program),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,C[tt]),Ae(r,W.uPrevious,0),We(r,W.uSize,Te,$e),N(r,W.uAspect,y),N(r,W.uDt,s),N(r,W.uDecay,b.dissipation),N(r,W.uEnergyDecay,b.dissipation*1.1),N(r,W.uRadius,b.radius),N(r,W.uSplat,p?1:0),We(r,W.uFrom,p?.from[0]??0,p?.from[1]??0),We(r,W.uTo,p?.to[0]??0,p?.to[1]??0),We(r,W.uForce,k,$),r.drawArrays(r.TRIANGLES,0,3),tt=1-tt},ja=null,Gr=new Float32Array(18),cr=[0,0,0],$a=[1,1,1],Ka=[0,0,0,0],et=pa(1,1,1,1,"cover"),Ya=null,Qa=0,Za=0,Ja=0,eo=0,Pi=()=>{ja!==o&&(ja=o,cr=yr(o.ink),$a=yr(o.highlight==="auto"?"#ffffff":o.highlight),Ka=o.background==="transparent"?[0,0,0,0]:[...yr(o.background),1],Gr.fill(0),o.ramp.forEach((s,u)=>Gr.set(yr(s),u*3))),(Ya!==o||Qa!==V||Za!==ae||Ja!==Ke||eo!==de)&&(Ya=o,Qa=V,Za=ae,Ja=Ke,eo=de,et=pa(V,ae,Ke||1,de||1,o.fit,o.focus))},to=()=>{Pi(),v?x.begin(V,ae):Q.begin();let s=o.fluid,u=O&&Fe?xe.height/ae*Fe*et.scale[1]:1,b=o.sample==="point"?0:Math.max(0,Math.log2(Math.max(1,u))-.5);vt&&O&&(b>0||o.backdrop>0)&&(r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,D),r.generateMipmap(r.TEXTURE_2D),vt=!1);let y=Ri(),p=_.locations,k=ee.locations,$=Jt(o),W=!bt();r.bindFramebuffer(r.FRAMEBUFFER,y.buffer),r.viewport(0,0,y.columns,y.rows),r.useProgram(_.program),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,D),Ae(r,p.uSource,0),r.activeTexture(r.TEXTURE2),r.bindTexture(r.TEXTURE_2D,(te?H?.velocity:C[tt])??D),Ae(r,p.uFluid,2),r.activeTexture(r.TEXTURE3),r.bindTexture(r.TEXTURE_2D,pt??D),Ae(r,p.uTrailMap,3),r.activeTexture(r.TEXTURE6),r.bindTexture(r.TEXTURE_2D,(lr?ct?.scope:Xt)??D),Ae(r,p.uScope,6);let oe=Dr&&O&&o.levels==="auto"?ct?.levels??null:null;r.activeTexture(r.TEXTURE11),r.bindTexture(r.TEXTURE_2D,oe??D),Ae(r,p.uLevelMap,11),N(r,p.uLevelsFromMap,oe?1:0),r.activeTexture(r.TEXTURE7),r.bindTexture(r.TEXTURE_2D,Wt??D),Ae(r,p.uTapMap,7),N(r,p.uTapOn,gt&&O&&ve?1:0),N(r,p.uScopeMode,zt&&o.scope!=="all"?o.scope==="subject"?1:2:0),N(r,p.uFluidMode,te?1:0),Ae(r,p.uHoverMode,$==="fluid"?1:$==="lantern"?2:$==="trail"&&wr?3:$==="loupe"?4:$==="reveal"?5:0),N(r,p.uTrailAmount,o.trail.strength),Bl(r,p.uLight,we.at?.[0]??-1,we.at?.[1]??-1,un($)?we.strength:0),Er(r,p.uTrail,rr),N(r,p.uLightRadius,o.lantern.radius),N(r,p.uLightGain,o.lantern.strength),N(r,p.uClock,performance.now()/1e3),N(r,p.uFlicker,W?1:0),We(r,p.uFluidTexel,1/Math.max(1,Te),1/Math.max(1,$e)),We(r,p.uResolution,V,ae);let[qe,ut]=_a();We(r,p.uCell,qe,ut),N(r,p.uCount,Le),N(r,p.uBlend,o.blend==="on"||Le<=9&&(o.blend==="coarse"||o.blend==="auto"&&ve)?1:0),Ft(r,p.uSourceMap,et.scale[0],et.scale[1],et.offset[0],et.offset[1]),Ae(r,p.uScene,O?0:vo(o.scene)),Ae(r,p.uMark,It.indexOf(o.mark)),N(r,p.uOrder,o.glyphOrder==="text"?1:o.glyphOrder==="scatter"&&o.mark==="glyph"?2:0);let jt=o.sample==="shape"&&!!O&&o.mark==="glyph"&&o.glyphOrder!=="text"&&o.glyphOrder!=="scatter"&&xe.height>=8;if(jt){(Wa!==o||Na!==xe||Ha!==_r)&&(Wa=o,Na=xe,Ha=_r,Ba=\`\${En()}|\${_r}\`);let _t=Ba;if(An!==_t||!St){An=_t;let Pt=Ut.shapes(o);r.activeTexture(r.TEXTURE9),St??(St=Je(r.NEAREST)),r.bindTexture(r.TEXTURE_2D,St),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texImage2D(r.TEXTURE_2D,0,r.R8,16,Math.max(1,Pt.length/16),0,r.RED,r.UNSIGNED_BYTE,Pt),r.pixelStorei(r.UNPACK_ALIGNMENT,4)}}r.activeTexture(r.TEXTURE9),r.bindTexture(r.TEXTURE_2D,jt&&St||D),Ae(r,p.uShapes,9),N(r,p.uShapeOn,jt?1:0),N(r,p.uShapeLod,Math.max(0,Math.log2(Math.max(1,u/5))-.5)),N(r,p.uShapeTone,_l),N(r,p.uShapeWindow,Pl),N(r,p.uShapeGate,Dl);let ur=o.glyphOrder==="text"&&o.textRepeat==="row"?hi(o.charset):[];it.fill(0),it.set(ur),Wl(r,p.uWords,it),N(r,p.uWordCount,ur.length/2),N(r,p.uScale,o.scale);let Pe=o.clear;Ft(r,p.uClear,Pe?Pe.x:0,Pe?Pe.y:0,Pe?Pe.width:0,Pe?Pe.height:0),N(r,p.uClearFeather,Pe?Pe.feather:.1),N(r,p.uClearShape,Pe&&Pe.shape==="rect"?1:0),N(r,p.uClearPointer,Pe?Pe.pointer??0:0),r.activeTexture(r.TEXTURE8),r.bindTexture(r.TEXTURE_2D,Se??D),Ae(r,p.uClearMap,8);let co=_e&&!!c&&!!Se;N(r,p.uClearMapOn,co?Math.min(1,Math.max(0,c.strength??.85)):0),N(r,p.uClearBend,co?Math.min(1,Math.max(0,c.bend??.5))*.035:0),We(r,p.uClearTexel,1/Math.max(1,Ie),1/Math.max(1,ze));let Xi=performance.now();fe.fill(0);for(let _t=0;_t<ie.length;_t++){let Pt=ie[_t],Ur=_t*4;fe[Ur]=Pt.x,fe[Ur+1]=Pt.y,fe[Ur+2]=(Xi-Pt.born)/1e3,fe[Ur+3]=Pt.strength}xa(r,p.uPulse,fe),Er(r,p.uInk,cr),Er(r,p.uRamp,Gr),N(r,p.uRampCount,o.color==="source"?0:o.ramp.length),Er(r,p.uHighlight,$a),N(r,p.uHighlightAuto,o.highlight==="auto"?1:0),xa(r,p.uBackground,Ka),N(r,p.uBrightness,o.brightness),N(r,p.uContrast,o.contrast),N(r,p.uGamma,o.gamma),N(r,p.uInvert,o.invert?1:0),N(r,p.uVignette,o.vignette),N(r,p.uSourceColor,o.color==="source"?1:0),N(r,p.uRefraction,s?s.refraction*(W?1:.25):0),N(r,p.uGlow,s?s.glow:0),N(r,p.uTime,mt),N(r,p.uDrift,W?o.drift:0),N(r,p.uFluidOn,s&&$==="fluid"&&(C.length||te)?1:0),N(r,p.uLod,b),N(r,p.uSaturation,o.saturation),N(r,p.uShade,o.shade),N(r,p.uBackdrop,O?o.backdrop:0),We(r,p.uLevels,O&&o.levels==="auto"?at[0]:0,O&&o.levels==="auto"?at[1]:1),R.length&&Gi(_.locations),r.bindVertexArray(le),r.drawArrays(r.TRIANGLES,0,3),y.glow&&(r.activeTexture(r.TEXTURE10),r.bindTexture(r.TEXTURE_2D,y.glow),r.generateMipmap(r.TEXTURE_2D)),r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,V,ae),r.useProgram(ee.program),r.activeTexture(r.TEXTURE1),r.bindTexture(r.TEXTURE_2D,S),Ae(r,k.uAtlas,1),r.activeTexture(r.TEXTURE4),r.bindTexture(r.TEXTURE_2D,y.ink),Ae(r,k.uCells,4),r.activeTexture(r.TEXTURE5),r.bindTexture(r.TEXTURE_2D,y.under),Ae(r,k.uUnder,5),We(r,k.uResolution,V,ae),We(r,k.uCell,xe.width,xe.height),We(r,k.uPitch,qe,ut),N(r,k.uColumns,xe.columns),N(r,k.uDotScale,o.dotScale),We(r,k.uDir,Math.cos(o.markAngle*Math.PI/180),Math.sin(o.markAngle*Math.PI/180)),Ae(r,k.uMark,It.indexOf(o.mark)),Ft(r,k.uLine,o.linePitch,o.lineWeight,o.sparkle,0),Ft(r,k.uInlay,o.accents,o.shuffle,Math.floor(mt*7),nn(o.charset).length),N(r,k.uSourceColor,o.color==="source"?1:0),Er(r,k.uRamp,Gr),N(r,k.uRampCount,o.color==="source"?0:o.ramp.length),Ft(r,k.uFade,cr[0],cr[1],cr[2],o.mark==="inlay"||o.glyphOrder!=="tone"&&o.mark==="glyph"?1:0);let $t=o.post;r.activeTexture(r.TEXTURE10),r.bindTexture(r.TEXTURE_2D,y.glow??D),Ae(r,k.uGlow,10),Ft(r,k.uPost,y.glow?$t.bloom:0,$t.bloomRadius,$t.scanlines,$t.grain),Ft(r,k.uPost2,$t.chroma,$t.curvature,mt,2),r.drawArrays(r.TRIANGLES,0,3),v&&x.present(F,V,ae)},Sn=typeof document<"u"&&document.hidden,ro=()=>!Ve&&!ke&&!At&&!Fr&&(P||Rt)&&!Sn;function Ln(s){ce.forEach(b=>b()),R=s.slice(0,4);let u=()=>{se=!0,he()};ce=R.map(b=>b.subscribe(u)),R.length||(j.target=null,j.presence=0)}function Di(s){let u=j.target&&!h?1:0,b=!1;if(j.target){j.presence===0&&(j.at=[...j.target]);let y=1-Math.exp(-s/.035),p=j.target[0]-j.at[0],k=j.target[1]-j.at[1];Math.abs(p)+Math.abs(k)>1e-4&&(j.at=[j.at[0]+p*y,j.at[1]+k*y],b=!0)}if(j.presence!==u){let y=s/.15;j.presence=u>j.presence?Math.min(u,j.presence+y):Math.max(u,j.presence-y),b=!0}return b}function Gi(s){xa(r,s.uFx,bo(R,j.data)),Ft(r,s.uFxPointer,j.at[0],j.at[1],j.presence,bt()?0:1),N(r,s.uFxTime,mt)}Ln(R);let Ir=s=>{if(Qe=!1,!ro())return;let u=performance.now(),b=(s-tr)/1e3,y=Math.min(1/30,Math.max(1/480,b));tr=s,I=I*.9+Math.min(b,.25)*.1,B=I>1/24?B+1:0;try{re().overloaded&&X<2&&B>10&&(X=2),B>45&&X<2&&re().atMinimum&&(B=0,X++,X===1&&Re>1?(o={...o,maxPixelRatio:1},Lt()):X=2);let p=pn(),k=Ci();k&&(mt+=y*o.speed),ge&&O&&!(O instanceof HTMLVideoElement)&&!h&&(sr(),se=!0),O instanceof HTMLVideoElement&&O.readyState>=2&&nt&&("requestVideoFrameCallback"in O?nt=!1:nt=!0,sr(),ht++,se=!0);let $=Jt(o),W=$==="fluid"&&(me!==null||s<dn);if(W?_i(y,s):me=null,un($)&&(W=ki(y,s)||W),$==="trail"){let oe=!!Ue?.active;W=Fi(y)||W,oe&&!Ue?.active&&(se=!0)}if((be?.live||gt)&&(W=wi(y)||W,gt||(se=!0)),R.length&&Di(y)&&(W=!0),ie.length){for(let oe=ie.length-1;oe>=0;oe--)s-ie[oe].born>=2400&&ie.splice(oe,1);W=!0,ie.length||(se=!0)}c&&Ti(),p&&(W||se||k&&s-Tr>=Bt*Xo())&&(to(),Tr=s,se=!1,Rt&&(!Ye||O)&&(Rt=!1,mn())),(k||W||me||!p||ge&&O&&!h)&&(Qe=!0,aa(Ir)),Q&&!ke&&Q.end(s,performance.now()-u)}catch(p){At=!0,Ht(p)}};function he(){Qe||!ro()||(tr=performance.now(),Qe=!0,aa(Ir))}let Cn=(s,u)=>{let b=e.getBoundingClientRect();if(!b.width||!b.height)return null;let y=(s-b.left)/b.width,p=(u-b.top)/b.height;return y<-.05||y>1.05||p<-.05||p>1.05?null:[y,1-p]},_n=s=>{R.length&&!h&&(j.target=s?[s[0],1-s[1]]:null,he());let u=Jt(o);if(u==="none"||h){ue=null,we.target=null;return}if(un(u)){we.target=s?[s[0],1-s[1]]:null,ue=null,he();return}if(u==="trail"){let b=wa();if(!b)return;s?b.move(s[0],1-s[1],o.trail.radius,performance.now()):b.leave(),ue=null,he();return}if(!s){ue=null;return}ue&&(me=me?{from:me.from,to:s}:{from:ue,to:s}),ue=s,he()},Ii=s=>{s.type==="pointerdown"&&Oi(s);let u=Cn(s.clientX,s.clientY);no===window&&(ao.inside=!!u),_n(u)},Ui=()=>{ue=null,Ue?.leave(),j.target&&(j.target=null,he()),we.target&&(we.target=null,he())},no=t.interactionTarget??window,ao={target:no,move:Ii,leave:Ui,near:()=>P},Ct=[Vo(ao)];function Oi(s){if(o.tap==="none"||!O||!ve||h||Ve||bt()||s.button!==0||typeof Element<"u"&&s.target instanceof Element&&s.target.closest("button, a, input, select, summary, textarea, label"))return;let u=Cn(s.clientX,s.clientY);!u||u[0]<0||u[0]>1||u[1]<0||u[1]>1||(o.tap==="surface"?Ra(u[0],1-u[1],1):(ie=[...ie,{x:u[0],y:1-u[1],born:performance.now(),strength:1}].slice(-4),he()))}let Pn=()=>{let s=Lt();Ce(),c&&(st=!0,se=!0),(s||se)&&he()},Dn=l?jr(l.element,Pn):()=>{};Ct.push(jr(e,Pn),()=>Dn()),Ct.push(Jo(e,"25% 0px",s=>{P=s.isIntersecting,P&&(se=!0,he())})),Ct.push(jo(()=>{Sn=document.hidden,Sn||(se=!0,he())})),Ct.push($o(()=>{La=!!Sa?.matches,se=!0,he()})),Ct.push(Ko(Si)),cn(),Ct.push(()=>{c=null,cn()});let Gn=s=>{s?.preventDefault(),ke=!0,v||E(),Qe&&oa(Ir),Qe=!1},In=()=>{ke=!1,v?r=x.gl:E(),Q?.reset(),De.length=0,pe=null,Z=null,_=ee=K=null,q=null,C=[],U=[],H=null,te=!1,pt=null,Ue=null,wr=!1,Xt=null,zt=!1,Wt=null,be=null,gt=!1,ko(r),ct=void 0,Dr=lr=!1,Se=null,_e=!1,Ie=ze=0,st=!0;try{Va(),se=!0,he()}catch(s){Ht(s)}},oo={lost:()=>Gn(),restored:In,rescale:()=>{Lt()&&he()},size:()=>[V,ae],bytes:()=>{let s=J?4:8;return V*ae*4+rt+(q?q.columns*q.rows*(s*2+(q.glow?16/3:0)):0)+Te*$e*s*(te?6:C.length)+(Ue?Ue.width*Ue.height*4:0)}};v?x.join(oo):(e.addEventListener("webglcontextlost",Gn),e.addEventListener("webglcontextrestored",In));let Un=()=>{He&&(He.pause(),He.removeAttribute("src"),He.load(),He=null),dt&&O instanceof HTMLVideoElement&&"cancelVideoFrameCallback"in O&&O.cancelVideoFrameCallback(dt),dt=0},On=()=>{Xe?.close(),Xe=null},Bi=s=>{let u=s;if(!u.requestVideoFrameCallback)return;let b=()=>{Ve||O!==s||(nt=!0,he(),dt=u.requestVideoFrameCallback(b))};dt=u.requestVideoFrameCallback(b)},Wi=async s=>{let u=await createImageBitmap(s,{premultiplyAlpha:"none"}),b=[u.width,u.height],y=ci(u.width,u.height,V,ae,xe.height,o.fit);if(y===1)return{element:u,owned:!0,natural:b};try{return{element:await createImageBitmap(u,{resizeWidth:Math.max(1,Math.round(u.width*y)),resizeHeight:Math.max(1,Math.round(u.height*y)),resizeQuality:"medium",premultiplyAlpha:"none"}),owned:!0,natural:b}}finally{u.close()}},Bn=s=>new Promise((u,b)=>{let y=new Image;y.crossOrigin="anonymous",y.decoding="async",y.onload=()=>u({element:y,owned:!1}),y.onerror=()=>b(new Error("The glyph field could not load this image.")),y.src=s}),Ni=async s=>{if(typeof s!="string")return s instanceof HTMLImageElement&&!s.complete?s.decode().then(()=>({element:s,owned:!1})):s instanceof HTMLVideoElement&&s.readyState<2?new Promise((y,p)=>{s.addEventListener("loadeddata",()=>y({element:s,owned:!1}),{once:!0}),s.addEventListener("error",()=>p(new Error("The glyph field could not load this video.")),{once:!0})}):{element:s,owned:!1};if(Gl.test(s))return new Promise((y,p)=>{let k=document.createElement("video");k.crossOrigin="anonymous",k.muted=!0,k.loop=!0,k.playsInline=!0,k.preload="auto",k.addEventListener("loadeddata",()=>{k.play().catch(()=>{}),y({element:k,owned:!0})},{once:!0}),k.addEventListener("error",()=>p(new Error("The glyph field could not load this video.")),{once:!0}),k.src=s});if(typeof createImageBitmap!="function"||typeof fetch!="function")return Bn(s);let u;try{u=await(await fetch(s).then(y=>{if(!y.ok)throw new Error("The glyph field could not load this image.");return y})).blob()}catch(y){if(y instanceof Error&&y.message.startsWith("The glyph field"))throw y;return Bn(s)}if(!/svg/i.test(u.type))try{return await Wi(u)}catch{}let b=URL.createObjectURL(u);try{return await Bn(b)}finally{URL.revokeObjectURL(b)}},io=(s,u,b)=>{let{element:y,owned:p}=s;if(Ve||b!==Ye){p&&y instanceof HTMLVideoElement?(y.pause(),y.removeAttribute("src"),y.load()):p&&y.close();return}y!==O&&(Un(),On()),He=p&&y instanceof HTMLVideoElement?y:null,p&&!(y instanceof HTMLVideoElement)&&(Xe=y);let k=y!==O;O=y,ve=typeof u=="string"||u instanceof HTMLImageElement||u instanceof HTMLVideoElement,Fe=y instanceof HTMLVideoElement?y.videoHeight:y instanceof HTMLImageElement?y.naturalHeight:y.height,Ke=s.natural?.[0]??(y instanceof HTMLVideoElement?y.videoWidth:y instanceof HTMLImageElement?y.naturalWidth:y.width),de=s.natural?.[1]??Fe,nt=!0,k&&(ot=xt=-1/0),y instanceof HTMLVideoElement&&k&&Bi(y),ke||sr(),se=!0,he()},lo=(s,u)=>{Rt&&s===Ye&&(Rt=!1,mn()),Ht(u)},Hi=s=>typeof s!="string"&&!(s instanceof HTMLImageElement&&!s.complete)&&!(s instanceof HTMLVideoElement&&s.readyState<2),Wn=s=>{let u=++Ye;if(!s)return Un(),On(),O=null,Ke=de=Fe=rt=0,ve=!1,se=!0,he(),Promise.resolve();if(Hi(s)){try{io({element:s,owned:!1},s,u)}catch(b){lo(u,b)}return Promise.resolve()}return Ni(s).then(b=>io(b,s,u),b=>lo(u,b))};Va(),Ce();let so=t.source??null;return so?(Ye=1,Wn(so)):he(),{canvas:e,ready:Ai,get settings(){return o},update(s){let u=o,{element:b,rest:y}=a(s);if("clear"in s&&l?.element!==b?.element?(Dn(),l=b,Dn=b?jr(b.element,Pn):()=>{}):"clear"in s&&(l=b),"clear"in s){let $=i(s.clear)?s.clear:null;$!==c&&(c=$,st=!0,se=!0,cn(),he())}o=ma(b?{...y,clear:o.clear}:y,o),Ce(),s.label&&e.setAttribute("aria-label",s.label),o.maxPixelRatio!==u.maxPixelRatio&&Lt(),(o.charset!==u.charset||o.cellSize!==u.cellSize||o.cellAspect!==u.cellAspect||o.font!==u.font||o.fontWeight!==u.fontWeight||o.glyphScale!==u.glyphScale)&&(Mn(),Fn()),o.levels!==u.levels&&wn(),o.scope!==u.scope&&!ke&&(kn(),xt=performance.now()),((!!u.fluid&&Jt(u)==="fluid")!==bn()||o.fluid&&u.fluid&&o.fluid.resolution!==u.fluid.resolution)&&Da(),"source"in s&&Wn(s.source??null),"live"in s&&(ge=!!s.live),"effects"in s&&!ql(s.effects??[],R)?(Ln(s.effects??[]),ke||Sr()):(o.mark!==u.mark||vn(o)!==or)&&!ke&&(ee&&!v&&r.deleteProgram(ee.program),Rr=It.indexOf(o.mark),or=vn(o),ee=ar(fr(Rr,or))),se=!0,he()},setSource:Wn,pointer(s,u=0){if(s===null){_n(null);return}let b=e.getBoundingClientRect();_n(Cn(b.left+s,b.top+u))},redraw(){if(!(Ve||ke||At||!V))try{pn(!(Rt&&(v?x.canCompileInParallel:ne)))&&(ge&&O&&!(O instanceof HTMLVideoElement)&&sr(),to(),Rt||(se=!1))}catch(s){At=!0,Ht(s)}},pulse(s={}){if(Ve||bt())return;let u=e.getBoundingClientRect();if(!u.width||!u.height)return;let b=s.x??u.width/2,y=s.y??u.height/2;if(s.element){let k=s.element.getBoundingClientRect();b=k.left+k.width/2-u.left,y=k.top+k.height/2-u.top}let p=Math.max(0,Math.min(2,s.strength??1));if(o.tap==="surface"&&O&&ve){Ra(b/u.width,y/u.height,p);return}ie=[...ie,{x:b/u.width,y:y/u.height,born:performance.now(),strength:p}].slice(-4),he()},play(){h=!1,O instanceof HTMLVideoElement&&O.play().catch(()=>{}),se=!0,he()},pause(){h=!0,O instanceof HTMLVideoElement&&O.pause()},resize(){Lt()&&he()},destroy(){if(!Ve){if(Ve=!0,v||va--,Qe&&oa(Ir),Qe=!1,Ct.forEach(s=>s()),ce.forEach(s=>s()),v?x.leave(oo):(e.removeEventListener("webglcontextlost",Gn),e.removeEventListener("webglcontextrestored",In)),Un(),On(),O=null,!ke)if(xn(),gn(),r.deleteTexture(D),pt&&r.deleteTexture(pt),Xt&&r.deleteTexture(Xt),Vt?.dispose(),ct?.dispose(),St&&r.deleteTexture(St),Se&&r.deleteTexture(Se),v)x.releaseAtlas(Z,yn),H?.release();else{r.deleteTexture(S);for(let s of[_,ee,K])s&&r.deleteProgram(s.program);H?.dispose(),De.forEach(s=>r.deleteShader(s)),le&&r.deleteVertexArray(le),Y&&r.getExtension("WEBGL_lose_context")?.loseContext()}Z=null}}}}var kt=(e,t=[])=>self.postMessage(e,t),Ne=null,Ot=null,yi=null,er=!1,ln=new Map,Mi=new Map,sn=new Set,Vl=e=>\`\${e.charset}\\0\${e.fontWeight} \${e.font}\\0\${e.glyphScale}\`,jl=Ut.atlas,$l=Ut.shapes;Ut.atlas=(e,t,n)=>{let a=bi(e,t),i=ln.get(a);return i?{image:i,final:!0}:(sn.has(a)||(sn.add(a),kt({type:"atlas",key:a,settings:e,layout:t})),{...jl(e,t,n),final:!1})};Ut.shapes=e=>{let t=Vl(e),n=Mi.get(t);return n||(sn.has(\`shapes:\${t}\`)||(sn.add(\`shapes:\${t}\`),kt({type:"shapes",key:t,settings:e})),$l(e))};var Ei=()=>{let e=Ne?.settings.font.split(",")[0]?.trim().replace(/^["']|["']$/g,"");e&&Xn.announce(e)},Kl=e=>{let t="displayWidth"in e?e.displayWidth:e.width,n="displayHeight"in e?e.displayHeight:e.height;Ot??(Ot=new OffscreenCanvas(t,n)),(Ot.width!==t||Ot.height!==n)&&(Ot.width=t,Ot.height=n),yi??(yi=Ot.getContext("2d")),yi?.drawImage(e,0,0),e.close()};self.onmessage=({data:e})=>{try{switch(e.type){case"init":{self.devicePixelRatio=e.ratio,$n(...e.box),qn(e.hidden),Vn(e.reducedMotion,e.darkScheme),Kn(e.visible),er=e.streaming;let t=po(e.canvas);Ne=vi(t,{...e.options,context:"own",live:er,source:e.url??null,onError:n=>kt({type:"error",message:n.message})}),Ne.ready.then(()=>kt({type:"ready"}),n=>kt({type:"error",message:String(n?.message??n)}));break}case"box":$n(...e.box);break;case"visible":Kn(e.value);break;case"hidden":qn(e.value);break;case"media":Vn(e.reducedMotion,e.darkScheme);break;case"ratio":self.devicePixelRatio=e.value,Ne?.resize();break;case"pointer":mo(e.event,{clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType,buttons:e.buttons});break;case"frame":{if(Kl(e.frame),Ma||(Ma=!0,requestAnimationFrame(()=>requestAnimationFrame(()=>{Ma=!1,kt({type:"took"})}))),!Ne)break;e.streaming!==er&&(er=e.streaming,Ne.update({live:er})),(!er||!Ea)&&(Ne.setSource(Ot),Ea=!0);break}case"url":Ea=!1,Ne?.setSource(e.url);break;case"update":Ne?.update(e.options);break;case"call":{Ne?.[e.method]?.apply(Ne,e.args);break}case"atlas":ln.set(e.key,e.image),Ei();break;case"shapes":Mi.set(e.key,e.data),Ei();break;case"destroy":Ne?.destroy(),Ne=null;for(let t of ln.values())t.close();ln.clear(),self.close();break}}catch(t){kt({type:"error",message:String(t?.message??t)})}};var Ea=!1,Ma=!1;kt({type:"loaded"});})();
`});function ha(e){let n=String(e.name??"").trim();if(!/^[\w-]+$/.test(n))throw new Error(`A field effect needs a name of letters, digits and dashes (got "${e.name}").`);let t={...e.params??{}},a=Object.keys(t);if(a.length>8)throw new Error(`Field effect "${n}" has ${a.length} params; the limit is 8.`);for(let i of a){if(!rs.test(i)||as.has(i))throw new Error(`Field effect "${n}": "${i}" cannot be a param name; use a plain identifier.`);if(typeof t[i]!="number"||!Number.isFinite(t[i]))throw new Error(`Field effect "${n}": param "${i}" must be a finite number.`)}let o=e.displace?.trim()??"",l=e.shade?.trim()??"";if(!o&&!l)throw new Error(`Field effect "${n}" needs a displace or a shade snippet.`);for(let i of[o,l]){let u=0;for(let m of i)if(m==="{")u++;else if(m==="}"&&--u<0)break;if(u!==0)throw new Error(`Field effect "${n}" has unbalanced braces.`);if(/#\s*version|\bvoid\s+main\b/.test(i))throw new Error(`Field effect "${n}": a snippet is statements, not a whole shader.`)}let c=new Set;return{name:n,params:new Proxy(t,{set(i,u,m){if(typeof u!="string"||!a.includes(u))return Reflect.set(i,u,m);let h=Number(m);return!Number.isFinite(h)||(i[u]!==h&&(i[u]=h,c.forEach(w=>w())),!0)},deleteProperty:()=>!1}),displace:o,shade:l,animate:!!e.animate,subscribe:i=>(c.add(i),()=>{c.delete(i)})}}function os(e){if(!e.length)return null;let n=e.map((o,l)=>{let c=go(o);return`struct Fx${l}Params{${c.length?c.map(i=>`float ${i};`).join(""):"float unused;"}};`}).join(`
`),t={displace:["vec2 at=sampleAt;","sampleAt=at;"],shade:["vec3 color=rgb;vec3 ink=fxInk;float inkAmount=fxInkAmount;float glyph=fxGlyph;","fxInk=ink;fxInkAmount=inkAmount;fxGlyph=glyph;"]},a=o=>e.map((l,c)=>l[o]?`{// effect "${l.name}"
${((i,u)=>{let m=go(i),h=m.length?m.map((w,E)=>`uFx[${2*u+(E>>2)}].${"xyzw"[3&E]}`).join(","):"0.";return`Fx${u}Params params=Fx${u}Params(${h});`})(l,c)}${t[o][0]}
${l[o]}
${t[o][1]}}`:"").filter(Boolean).join(`
`);return{declarations:`uniform vec4 uFx[8];
uniform vec4 uFxPointer;
uniform float uFxTime;
${n}`,displace:a("displace"),shade:a("shade")}}function vo(e,n=!1){let t=`${e}${n?"p":""}`,a=_i.get(t);return a||(a=ls.replace("uniform int uMark;",`const int uMark=${e};`),n||(a=a.replace("uniform vec4 uPost, uPost2;","const vec4 uPost=vec4(0.), uPost2=vec4(0.,0.,0.,2.);")),_i.set(t,a)),a}function io(e,n,t){let a=0;for(;Math.max(e>>a,n>>a)>t&&e>>a+1>=1&&n>>a+1>=1;)a++;return{level:a,width:Math.max(1,e>>a),height:Math.max(1,n>>a)}}function xs(e){Tn=0,Yn&&e>Yn&&(tl[kr%ca]=e-Yn,kr++,Jn<ca&&Jn++),Yn=e,xo=performance.now();let n=Qn;Qn=Ci,Ci=n;for(let a of n)try{a(e)}catch(o){typeof console<"u"&&console.error(o)}n.clear(),mn?.endFrame(e);let t=performance.now()-xo;if(Kr=.9*Kr+.1*t,e-Di>500){Di=e;let a=al(),o=!!mn?.overloaded;(Kr>.5*a||o)&&Tr<3?Tr++:Kr<.2*a&&!o&&Tr>1&&Tr--}Qn.size||(Yn=0)}function Rr(e){Qn.add(e),Tn&&Pi!==requestAnimationFrame&&(Tn=0),Tn||(Pi=requestAnimationFrame,Tn=requestAnimationFrame(xs))}function Ar(e){Qn.delete(e),!Qn.size&&Tn&&(cancelAnimationFrame(Tn),Tn=0,Yn=0)}function al(){if(Jn<20)return 1e3/60;if(kr-Ii<15)return Ui;Ii=kr;let e=nl().sort((n,t)=>n-t);return Ui=Math.min(1e3/60,Math.max(1e3/360,e[Math.floor(.2*e.length)]))}function Gi(){let e=Fr.size+yo.size+Mo.size+bo.size+wo.size>0;if(typeof document>"u"||(Bi!==document&&(so=!1,Bi=document,Qr=Jr=null,vr=null),e===so))return;so=e;let n=e?"addEventListener":"removeEventListener";if(typeof window<"u"&&(window[n]?.("pointermove",Oi,{capture:!0,passive:!0}),window[n]?.("pointerdown",Oi,{capture:!0,passive:!0})),document[n]?.("pointerleave",ys),document[n]?.("visibilitychange",Ms),(typeof document>"u"?void 0:document.fonts)?.[n]?.("loadingdone",ws),Qr??(Qr=typeof matchMedia=="function"?matchMedia("(prefers-reduced-motion: reduce)"):null),Jr??(Jr=typeof matchMedia=="function"?matchMedia("(prefers-color-scheme: dark)"):null),Qr?.[n]?.("change",bs),Jr?.[n]?.("change",Ni),e){vr??(vr=typeof MutationObserver=="function"?new MutationObserver(Ni):null);for(let t of[document.documentElement,document.body])t&&vr?.observe(t,{attributes:!0,attributeFilter:["class","data-theme","data-mode","style"]})}else vr?.disconnect()}function ol(e){let n=e.target;if(typeof window>"u"||n===window||typeof document>"u")return Zn(Fr,e);let t=n,a=t.getRootNode?.();if(t.ownerDocument===document&&(!a||a===document))return Zn(Fr,e);let o=e.move,l=()=>e.leave();return t.addEventListener("pointermove",o,{passive:!0}),t.addEventListener("pointerdown",o,{passive:!0}),t.addEventListener("pointerleave",l),()=>{t.removeEventListener("pointermove",o),t.removeEventListener("pointerdown",o),t.removeEventListener("pointerleave",l)}}function la(e,n){return typeof ResizeObserver!="function"?()=>{}:(jn??(jn=new ResizeObserver(il(xr))),ll(xr,e,n)?jn.observe(e):queueMicrotask(()=>{xr.get(e)?.has(n)&&n({target:e})}),()=>{sl(xr,e,n)&&jn?.unobserve(e),xr.size||(jn?.disconnect(),jn=null)})}function cl(e,n,t){if(typeof IntersectionObserver!="function")return()=>{};let a=co.get(n);if(!a){let c=new Map;a={observer:new IntersectionObserver(il(c),{rootMargin:n}),watch:c},co.set(n,a)}let{observer:o,watch:l}=a;return ll(l,e,t)||o.unobserve(e),o.observe(e),()=>{sl(l,e,t)&&o.unobserve(e),l.size||(o.disconnect(),co.delete(n))}}function ul(e){let n=Xi.get(e);if(n)return n;let t={activeTexture:e.activeTexture.bind(e),bindTexture:e.bindTexture.bind(e),deleteTexture:e.deleteTexture.bind(e),useProgram:e.useProgram.bind(e),deleteProgram:e.deleteProgram.bind(e),bindFramebuffer:e.bindFramebuffer.bind(e),deleteFramebuffer:e.deleteFramebuffer.bind(e),viewport:e.viewport.bind(e),pixelStorei:e.pixelStorei.bind(e)},a=e.TEXTURE0,o=e.TEXTURE_2D,l=e.FRAMEBUFFER,c=[],i,u,m=-1,h="",w=new Map,E=()=>{c.length=0,m=-1,i=void 0,u=void 0,h="",w.clear()},x=e;return x.activeTexture=d=>{let g=d-a;g!==m&&(m=g,t.activeTexture(d))},x.bindTexture=(d,g)=>{if(d===o&&m>=0){if(c[m]===g)return;c[m]=g}else d===o&&(c.length=0);t.bindTexture(d,g)},x.deleteTexture=d=>{for(let g=0;g<c.length;g++)c[g]===d&&(c[g]=void 0);t.deleteTexture(d)},x.useProgram=d=>{d!==i&&(i=d,t.useProgram(d))},x.deleteProgram=d=>{d===i&&(i=void 0),t.deleteProgram(d)},x.bindFramebuffer=(d,g)=>{if(d===l){if(g===u)return;u=g}else u=void 0;t.bindFramebuffer(d,g)},x.deleteFramebuffer=d=>{d===u&&(u=void 0),t.deleteFramebuffer(d)},x.pixelStorei=(d,g)=>{w.get(d)!==g&&(w.set(d,g),t.pixelStorei(d,g))},x.viewport=(d,g,O,r)=>{let H=`${d},${g},${O},${r}`;H!==h&&(h=H,t.viewport(d,g,O,r))},Xi.set(e,E),E}function ko(){if(mn||qi)return mn;try{mn=new Ts}catch{qi=!0}return mn}function wt(e,n,t,a,o){if(!(o<1))for(let l=0;l<2;l++){for(let c=0;c<a;c++){let i=0,u=c*t;for(let m=-o;m<=o;m++)i+=e[u+Math.max(0,Math.min(t-1,m))];for(let m=0;m<t;m++)n[u+m]=i/(2*o+1),i+=e[u+Math.min(t-1,m+o+1)]-e[u+Math.max(0,m-o)]}for(let c=0;c<t;c++){let i=0;for(let u=-o;u<=o;u++)i+=n[Math.max(0,Math.min(a-1,u))*t+c];for(let u=0;u<a;u++)e[u*t+c]=i/(2*o+1),i+=n[Math.min(a-1,u+o+1)*t+c]-n[Math.max(0,u-o)*t+c]}}}function gl(e,n,t,a,o){let l=n*t,c=o&&o.width===n&&o.height===t?o:{width:n,height:t,subject:new Float32Array(l),depth:new Float32Array(l),key:"none"},{subject:i,depth:u}=c,m=0;for(let d=0;d<l;d++)e[4*d+3]<250&&m++;let h=d=>(.2126*e[4*d]+.7152*e[4*d+1]+.0722*e[4*d+2])/255,w="none",E=0;if(m>.01*l)w="alpha";else if(a)w="mask";else{let d=0,g=0,O=0,r=Math.max(1,Math.round(.03*Math.min(n,t)));for(let H=0;H<t;H++)for(let fe=0;fe<n;fe++){if(fe>=r&&H>=r&&fe<n-r&&H<t-r)continue;let A=h(H*n+fe);d+=A,g+=A*A,O++}E=d/Math.max(1,O),Math.sqrt(Math.max(0,g/Math.max(1,O)-E*E))<.07&&(w="ground")}for(let d=0;d<l;d++){let g=e[4*d+3]/255,O=h(d),r=1;if(w==="alpha")r=g;else if(w==="ground"){let H=Math.max(0,Math.min(1,(Math.abs(O-E)-.035)/.12));r=H*H*(3-2*H)}i[d]=r*(a?Math.max(0,Math.min(1,a[d])):1),u[d]=O*g}c.key=w,uo.length<l&&(uo=new Float32Array(l));let x=uo;return wt(i,x,n,t,Math.max(1,Math.round(.02*Math.min(n,t)))),wt(u,x,n,t,Math.max(1,Math.round(.035*Math.min(n,t)))),c}function tn(e,n,t=256){let a=0;for(let i=0;i<e.length;i++)e[i]>a&&(a=e[i]);if(a<=0)return 0;let o=new Uint32Array(t);for(let i=0;i<e.length;i++)o[Math.min(t-1,Math.floor(Math.max(0,e[i])/a*t))]++;let l=0,c=e.length*n;for(let i=0;i<t;i++)if(l+=o[i],l>=c)return(i+1)/t*a;return a}function In(e,n,t,a,o){let l=2*o+1;for(let c=0;c<a;c++){let i=c*t,u=0;for(let m=-o;m<=o;m++)u+=e[i+Math.max(0,Math.min(t-1,m))];for(let m=0;m<t;m++)n[i+m]=u/l,u+=e[i+Math.min(t-1,m+o+1)]-e[i+Math.max(0,m-o)]}for(let c=0;c<t;c++){let i=0;for(let u=-o;u<=o;u++)i+=n[Math.max(0,Math.min(a-1,u))*t+c];for(let u=0;u<a;u++)e[u*t+c]=i/l,i+=n[Math.min(a-1,u+o+1)*t+c]-n[Math.max(0,u-o)*t+c]}}function ho(e,n,t,a,o,l,c){let i=t*a,u=c.take(),m=c.take(n),h=c.take(e),w=c.take(),E=c.take();for(let x=0;x<i;x++)w[x]=n[x]*n[x],E[x]=n[x]*e[x];In(m,u,t,a,o),In(h,u,t,a,o),In(w,u,t,a,o),In(E,u,t,a,o);for(let x=0;x<i;x++){let d=(E[x]-m[x]*h[x])/(w[x]-m[x]*m[x]+l);w[x]=d,E[x]=h[x]-d*m[x]}In(w,u,t,a,o),In(E,u,t,a,o);for(let x=0;x<i;x++)e[x]=w[x]*n[x]+E[x]}function fo(e,n,t,a,o,l=2){for(let c=0;c<l;c++){for(let i=0;i<a;i++)for(let u=0;u<t;u++){let m=i*t+u,h=e[m];u>0&&(h=Math.max(h,Math.min(n[m],e[m-1]*o))),i>0&&(h=Math.max(h,Math.min(n[m],e[m-t]*o),u>0?Math.min(n[m],e[m-t-1]*o):0,u<t-1?Math.min(n[m],e[m-t+1]*o):0)),e[m]=h}for(let i=a-1;i>=0;i--)for(let u=t-1;u>=0;u--){let m=i*t+u,h=e[m];u<t-1&&(h=Math.max(h,Math.min(n[m],e[m+1]*o))),i<a-1&&(h=Math.max(h,Math.min(n[m],e[m+t]*o),u>0?Math.min(n[m],e[m+t-1]*o):0,u<t-1?Math.min(n[m],e[m+t+1]*o):0)),e[m]=h}}}function ta(e,n,t,a,o){for(let l=0;l<a;l++)for(let c=0;c<t;c++){let i=1;for(let u=Math.max(0,c-o);u<=Math.min(t-1,c+o);u++)i=Math.min(i,e[l*t+u]);n[l*t+c]=i}for(let l=0;l<a;l++)for(let c=0;c<t;c++){let i=1;for(let u=Math.max(0,l-o);u<=Math.min(a-1,l+o);u++)i=Math.min(i,n[u*t+c]);e[l*t+c]=i}}function Fs(e,n,t,a,o){let l=t*a,c=Math.min(t,a),i=o.take(),u=o.take(),m=o.take(),h=o.take(),w=o.take();for(let f=0;f<l;f++){let X=e[4*f+3]/255;w[f]=X,i[f]=n[4*f]/255*X,u[f]=n[4*f+1]/255*X,m[f]=n[4*f+2]/255*X,h[f]=(.299*e[4*f]+.587*e[4*f+1]+.114*e[4*f+2])/255*X}let E=o.take(),x=(f,X)=>{let L=o.take(f);return wt(L,E,t,a,X),L},d=Math.max(2,Math.round(.04*c)),g=Math.max(d+2,Math.round(.12*c)),O=Math.max(2,Math.round(.05*c)),r=x(h,1),H=x(h,d),fe=x(h,g),A=o.take(),j=o.take(),Ae=o.take(),Ue=o.take(),Je=o.take();for(let f=0;f<a;f++)for(let X=0;X<t;X++){let L=f*t+X;A[L]=Math.abs(h[L]-r[L]),j[L]=Math.abs(r[L]-H[L]),Ae[L]=Math.abs(H[L]-fe[L]),Ue[L]=Math.abs(h[f*t+Math.min(t-1,X+1)]-h[f*t+Math.max(0,X-1)]),Je[L]=Math.abs(h[Math.min(a-1,f+1)*t+X]-h[Math.max(0,f-1)*t+X])}wt(A,E,t,a,O),wt(j,E,t,a,O),wt(Ae,E,t,a,O),wt(Ue,E,t,a,2),wt(Je,E,t,a,2);let Ie=Math.max(.01,tn(A,.9)+tn(j,.9)),z=x(i,1),He=x(u,1),Se=x(m,1),U=o.take(),I=o.take(),me=o.take(),Ze=0;for(let f=0;f<l;f++){let X=z[f],L=He[f],C=Se[f],te=Math.max(X,L,C),ie=te-Math.min(X,L,C);me[f]=te,I[f]=te>.001?ie/te:0,Ze+=ie;let ee=0;ie>1e-4&&(ee=te===X?((L-C)/ie+6)%6:te===L?(C-X)/ie+2:(X-L)/ie+4),U[f]=60*ee}let Ce=ve(.02,.07,Ze/l),ze=Math.max(2,Math.round(.06*a)),Ye=new Float32Array(a);for(let f=0;f<a;f++){let X=0;for(let L=0;L<t;L++)X+=A[f*t+L]+j[f*t+L];Ye[f]=X/t}let Ee=.5,it=0;for(let f=Math.max(ze,Math.round(.12*a));f<=Math.min(a-ze,Math.round(.88*a));f++){let X=0,L=0,C=0,te=0;for(let ne=0;ne<t;ne++){let xe=0,he=0,ke=0,D=0,G=0,N=0;for(let ge=1;ge<=ze;ge++){let ae=(f-ge)*t+ne,be=(f+ge-1)*t+ne;xe+=z[ae],he+=He[ae],ke+=Se[ae],D+=z[be],G+=He[be],N+=Se[be]}let Y=(Math.abs(xe-D)+Math.abs(he-G)+Math.abs(ke-N))/ze;X+=Y,L+=Y>.12?1:0}let ie=Math.max(2,Math.round(.15*a)),ee=Math.max(0,f-ie),Q=Math.min(a,f+ie);for(let ne=ee;ne<f;ne++)C+=Ye[ne];for(let ne=f;ne<Q;ne++)te+=Ye[ne];C/=f-ee,te/=Q-f;let F=ve(-.05,.3,(te-C)/(te+C+1e-4)),B=ve(.08,.35,X/t)*(L/t)*F;B>it&&(it=B,Ee=f/a)}let st=ve(.15,.45,it),Pe=o.take(),k=o.take(),se=o.take();for(let f=0;f<l;f++)Pe[f]=Math.min(i[f],u[f],m[f]);ta(Pe,E,t,a,1),wt(Pe,E,t,a,d);for(let f=0;f<l;f++)k[f]=j[f]+Ae[f];let Ve=0,Fe=0,et=0;for(let f=0;f<l;f++)Ve+=z[f],Fe+=He[f],et+=Se[f];Ve/=l,Fe/=l,et/=l;let nt=x(z,d),rt=x(He,d),ht=x(Se,d),ue=x(z,g),Yt=x(He,g),Xt=x(Se,g);for(let f=0;f<l;f++){let X=Math.hypot(nt[f]-Ve,rt[f]-Fe,ht[f]-et),L=Math.hypot(nt[f]-ue[f],rt[f]-Yt[f],ht[f]-Xt[f]);se[f]=(X+1.5*L)*(.4+.6*I[f]*Ce+.4*(1-Ce))}let ct=o.take(),Lt=o.take(),Kt=o.take(),ut=o.take(),qt=o.take(),Ot=o.take(),xt=o.take(),Qe=o.take(),mt=o.take(),tt=o.take();for(let f=0;f<a;f++)for(let X=0;X<t;X++)tt[f*t+X]=Math.abs(h[Math.min(a-1,f+1)*t+X]-h[Math.max(0,f-1)*t+X]);wt(tt,E,t,a,1);for(let f=0;f<a;f++)for(let X=0;X<t;X++){let L=f*t+X,C=(f+.5)/a,te=U[L],ie=I[L]*Ce,ee=me[L],Q=A[L]+j[L],F=ve(175,200,te)*(1-ve(250,275,te))*ve(.08,.25,ie),B=(1-ve(45,65,te)+ve(290,330,te))*ve(.2,.45,ie)*ve(.3,.55,ee),ne=(1-ve(.15,.35,ie))*ve(.45,.7,ee)*st,xe=(1-ve(.08,.2,ee))*st,he=st>.3?1-ve(Ee,Ee+.1,C):1-ve(.4,.8,C),ke=1-ve(.02,.06,Q),D=1-ve(.03,.09,Q);Lt[L]=Math.max(F*ke,.7*xe*(1-ve(.008,.025,Q)),B*D*.9)*he,Kt[L]=Math.max(Lt[L],ne*ke*he),ct[L]=f===0?Lt[L]:0,ut[L]=ve(150,172,te)*(1-ve(232,250,te))*ve(.25,.45,ie),xt[L]=ve(1.3,2.2,(Ue[L]+.004)/(Je[L]+.004))*ve(.35,.55,r[L])*(1-ve(.1,.18,I[L]*Ce))*ve(.025,.07,Q)*ve(.025,.045,tt[L]);let G=1-ve(.18,.4,ie),N=ve(.55,.8,ee)*ve(.05,.12,Q);qt[L]=Math.max(ut[L],.85*G,.8*N)}fo(ct,Lt,t,a,.995,1),fo(ct,Kt,t,a,.8,1);let _t=0;for(let f=0;f<l;f++)_t+=ct[f];let Et=_t>.04*l&&st>.3;if(Et)for(let f=0;f<a;f++)for(let X=0;X<t;X++)ut[f*t+X]*=ve(Ee,Ee+.05,(f+.5)/a);if(Et){let f=o.take(),X=o.take(),L=o.take();for(let F=0;F<l;F++)f[F]=.299*nt[F]+.587*rt[F]+.114*ht[F];for(let F=0;F<a;F++)for(let B=0;B<t;B++)X[F*t+B]=r[Math.min(a-1,F+1)*t+B]-r[Math.max(0,F-1)*t+B];let C=new Uint8Array(l);for(let F=1;F<a-1;F++)for(let B=0;B<t;B++){let ne=Math.abs(X[F*t+B]),xe=ne>.03;for(let he=-3;he<=3&&xe;he++)he&&F+he>=0&&F+he<a&&Math.abs(X[(F+he)*t+B])>ne&&(xe=!1);C[F*t+B]=xe?1:0}let te=(F,B,ne,xe=!0)=>{let he=nt[B]+rt[B]+ht[B]+.05,ke=nt[ne]+rt[ne]+ht[ne]+.05,D=Math.abs(nt[B]/he-nt[ne]/ke)+Math.abs(rt[B]/he-rt[ne]/ke)+Math.abs(ht[B]/he-ht[ne]/ke),G=Math.min(Math.abs(U[B]-U[ne]),360-Math.abs(U[B]-U[ne])),N=Math.max(1-ve(.1,.25,D),(1-ve(15,35,G))*ve(.15,.3,Math.min(I[B],I[ne]))),Y=Math.max(ve(2,3,(Je[B]+.004)/(Ue[B]+.004))*ve(.015,.04,A[B]+j[B])*ve(.4,.55,A[B]/(A[B]+j[B]+1e-4)),1-ve(.12,.25,f[B]));return N*(xe?Y:1)*(1-ve(.82*f[ne]+.02,1.02*f[ne]+.05,f[B]))},ie=0,ee=0;for(let F=Math.max(3,Math.round(a*Math.max(.25,Ee)));F<Math.round(.88*a);F++){let B=0;for(let xe=0;xe<t;xe++)(C[(F-1)*t+xe]||C[F*t+xe]||C[(F+1)*t+xe])&&B++;if(B<.5*t)continue;let ne=0;for(let xe=F+1;xe<Math.min(a,2*F);xe++)for(let he=0;he<t;he++)ne+=te(F,xe*t+he,(2*F-xe)*t+he);ne>ee&&(ee=ne,ie=F)}let Q=ve(.05,.1,ee/l);if(Q>0)for(let F=ie+1;F<Math.min(a,2*ie);F++)for(let B=0;B<t;B++){let ne=F*t+B;Qe[ne]=te(ie,ne,(2*ie-F)*t+B)*Q,mt[ne]=te(ie,ne,(2*ie-F)*t+B,!1)*Q,L[ne]=Qe[ne]}wt(L,E,t,a,1);for(let F=0;F<l;F++)Qe[F]=Math.max(Qe[F],L[F]),ut[F]=Math.max(ut[F],Qe[F])}let Ct=x(ut,g);for(let f=0;f<l;f++)ut[f]*=ve(.15,.35,Ct[f]);let Qt=x(ut,d);for(let f=0;f<l;f++){ut[f]*=1-.8*Lt[f];let X=Math.min(Math.abs(U[f]-200),360-Math.abs(U[f]-200));Ot[f]=ve(.28,.45,I[f]*Ce)*ve(55,80,X)*(1-ve(.3,.6,mt[f]))}let It=x(Ot,d);for(let f=0;f<l;f++)Ot[f]=Math.max(Ot[f]*(1-(1-ve(.15,.3,It[f]))*ve(.55,.7,me[f])*ve(.5,.65,I[f])),1-w[f]),qt[f]=Math.min(Math.max(qt[f],.9*mt[f]),Math.max(ut[f],ve(.25,.6,Qt[f])))*(1-ct[f])*(1-Ot[f]);fo(ut,qt,t,a,.97);let pt=o.take(xt),At=Math.max(2,Math.round(.12*a));for(let f=0;f<t;f++){let X=0;for(let L=-At;L<=At;L++)X+=xt[Math.max(0,Math.min(a-1,L))*t+f];for(let L=0;L<a;L++)pt[L*t+f]=X/(2*At+1),X+=xt[Math.min(a-1,L+At+1)*t+f]-xt[Math.max(0,L-At)*t+f]}wt(pt,E,t,a,1);for(let f=0;f<l;f++)xt[f]=ve(.2,.45,pt[f])*ve(.2,.5,xt[f]+.5*pt[f])*(1-ct[f]);ho(ct,h,t,a,Math.max(2,Math.round(.04*c)),.002,o),ho(ut,h,t,a,Math.max(2,Math.round(.04*c)),.002,o),ho(xt,h,t,a,Math.max(2,Math.round(.03*c)),.002,o),wt(Ot,E,t,a,1);for(let f=0;f<l;f++)ct[f]=ve(.3,.7,ct[f])*w[f],xt[f]=ve(.3,.7,xt[f])*w[f]*(1-ct[f]),ut[f]=ve(.3,.7,ut[f])*(1-ct[f])*(1-xt[f])*(1-ve(.15,.4,Ot[f]));ta(ct,E,t,a,2),ta(ut,E,t,a,2),ta(xt,E,t,a,1),wt(ct,E,t,a,1),wt(ut,E,t,a,1),wt(xt,E,t,a,1);let Pt=1/Math.max(.02,tn(se,.97)),Ke=1/Math.max(.01,tn(k,.9)),Tt=tn(Pe,.97),gt=tn(Pe,.1),Ht=ve(.06,.25,Tt-gt),ft=o.take();for(let f=0;f<a;f++)for(let X=0;X<t;X++){let L=f*t+X,C=(X+.5)/t,te=(f+.5)/a,ie=Math.max(ct[L],ut[L]),ee=A[L]+j[L]+Ae[L],Q=.6*Vt(((A[L]+.6*j[L])/(ee+.004)-.25)/.55)+.4*Vt((A[L]+j[L])/Ie),F=ve(.04,.35,ee/Ie)*(1-ie),B=.55*Vt((Pe[L]-gt)/Math.max(.05,Tt-gt))+.25*(1-Vt(k[L]*Ke))+.2*Vt(2*(Se[L]-z[L])+.3)*Ce,ne=Ht*ve(.12,.35,H[L])*(.4+.6*st),xe=st*(te<Ee?.45:.45+.55*ve(0,1,(te-Ee)/Math.max(.15,1-Ee)))+(1-st)*(.5+.4*(te-.5)),he=A[L]/(A[L]+j[L]+1e-4),ke=ve(.2,.7,(A[L]+j[L])/Ie)*(.35+.65*st)*(1-ie),D=1-Vt(1.5*Math.hypot(1.2*(C-.5),te-.52)),G=Vt(se[L]*Pt)*(.55+.45*D),N=.3*F,Y=.25*ne,ge=.12+.45*st,ae=.12*ke,be=.35*(1-.4*st)*(1-ie);ft[L]=(N*Q+Y*(1-B)+ge*xe+ae*Vt(1.6-1.6*he)+be*G+.04)/(N+Y+ge+ae+be+.08)*(1-.85*ct[L])*(1-.45*ut[L]*(1-st))}let Jt=gl(e,t,a);if(Jt.key!=="none")for(let f=0;f<l;f++)ft[f]=.7*Jt.subject[f]+.3*ft[f];return wt(ft,E,t,a,Math.max(1,Math.round(.03*c))),(function(f,X,L,C,te,ie,ee,Q,F){let B=te*ie,ne=F.take(),xe=$=>(In($,ne,te,ie,ee),$),he=($,$e)=>{let kt=F.take();for(let Mt=0;Mt<B;Mt++)kt[Mt]=$[Mt]*$e[Mt];return xe(kt)},ke=xe(F.take(X)),D=xe(F.take(L)),G=xe(F.take(C)),N=xe(F.take(f)),Y=he(X,X),ge=he(X,L),ae=he(X,C),be=he(L,L),Me=he(L,C),_e=he(C,C),Be=he(X,f),Ge=he(L,f),pe=he(C,f),Xe=F.take(),Ne=F.take(),We=F.take(),dt=F.take();for(let $=0;$<B;$++){let $e=Be[$]-ke[$]*N[$],kt=Ge[$]-D[$]*N[$],Mt=pe[$]-G[$]*N[$],yt=Y[$]-ke[$]*ke[$]+Q,Ft=ge[$]-ke[$]*D[$],Dt=ae[$]-ke[$]*G[$],nn=be[$]-D[$]*D[$]+Q,rn=Me[$]-D[$]*G[$],xn=_e[$]-G[$]*G[$]+Q,ir=nn*xn-rn*rn,Xn=Dt*rn-Ft*xn,lr=Ft*rn-Dt*nn,sr=yt*xn-Dt*Dt,cr=Ft*Dt-yt*rn,Or=yt*nn-Ft*Ft,Zt=yt*ir+Ft*Xn+Dt*lr,Fn=Math.abs(Zt)>1e-12?1/Zt:0;Xe[$]=(ir*$e+Xn*kt+lr*Mt)*Fn,Ne[$]=(Xn*$e+sr*kt+cr*Mt)*Fn,We[$]=(lr*$e+cr*kt+Or*Mt)*Fn,dt[$]=N[$]-Xe[$]*ke[$]-Ne[$]*D[$]-We[$]*G[$]}xe(Xe),xe(Ne),xe(We),xe(dt);for(let $=0;$<B;$++)f[$]=Xe[$]*X[$]+Ne[$]*L[$]+We[$]*C[$]+dt[$]})(ft,z,He,Se,t,a,Math.max(2,Math.round(.07*c)),.004,o),{depth:ft,water:ut,sky:ct,falls:xt}}function na(e,n,t,a,o,l,c){if(n===l&&t===c)return e[o*l+a];let i=Math.max(0,Math.min(n-1,(a+.5)*n/l-.5)),u=Math.max(0,Math.min(t-1,(o+.5)*t/c-.5)),m=Math.min(n-2,Math.floor(i)),h=Math.min(t-2,Math.floor(u)),w=i-m,E=u-h;if(m<0||h<0)return e[Math.round(u)*n+Math.round(i)];let x=h*n+m,d=x+n;return(e[x]*(1-w)+e[x+1]*w)*(1-E)+(e[d]*(1-w)+e[d+1]*w)*E}function Hi(e,n,t,a){let o=new Float32Array(e.length);for(let l=0;l<2;l++){let c=l?o:e,i=l?e:o;for(let u=0;u<t;u++)for(let m=0;m<n;m++){let h=0,w=0;for(let E=-a;E<=a;E++){let x=l?m:m+E,d=l?u+E:u;x<0||d<0||x>=n||d>=t||(h+=c[d*n+x],w++)}i[u*n+m]=h/w}}}function kn(e){return Ro(e).slice()}function Ro(e){let n=Mr.get(e);if(n)return n;let t=(function(a){if(!zi.test(a)&&ra===void 0){let l=Intl.Segmenter;ra=l?new l(void 0,{granularity:"grapheme"}):null}return(ra&&!zi.test(a)?Array.from(ra.segment(a),l=>l.segment):Array.from(a)).filter(l=>l!==`
`&&l!=="\r"&&l!=="	").slice(0,256)})(e);return Mr.size>=32&&Mr.delete(Mr.keys().next().value),Mr.set(e,t),t}function Is(e){let n=kn(e).filter(t=>t.trim());return n.length>0&&2*n.filter(pl).length>n.length}function Sr(e={},n=Us){let t=typeof e.charset=="string"&&kn(e.charset).length>=2?e.charset:n.charset,a=n.fluid||dn,o=e.fluid===void 0?n.fluid:e.fluid,l=o!==!1&&(()=>{let w=o!==!0&&o?{...a,...o}:a;return{radius:Le(w.radius,.005,.5,dn.radius),force:Le(w.force,0,8,dn.force),dissipation:Le(w.dissipation,.05,20,dn.dissipation),refraction:Le(w.refraction,0,.5,dn.refraction),glow:Le(w.glow,0,2,dn.glow),resolution:Math.round(Le(w.resolution,16,512,dn.resolution)),curl:Le(w.curl,0,80,dn.curl)}})(),c=Ls.includes(e.scene)?e.scene:n.scene,i=!!e.clear&&typeof e.clear=="object"&&("element"in e.clear||"nodeType"in e.clear||"rects"in e.clear),u=e.clear===void 0||i?n.clear:e.clear,m=!!u&&{x:Le(u.x,-.5,1.5,.25),y:Le(u.y,-.5,1.5,.3),width:Le(u.width,0,2,.5),height:Le(u.height,0,2,.4),feather:Le(u.feather,.005,1,.12),shape:u.shape==="rect"?"rect":"ellipse",pointer:Le(u.pointer,0,1,0)};return{charset:t,cellSize:Le(e.cellSize,1,96,n.cellSize),cellAspect:Bs(e.mark,n.mark,t)?Math.max(1,Le(e.cellAspect,.3,2,n.cellAspect)):Le(e.cellAspect,.3,2,n.cellAspect),cellFit:e.cellFit==="fill"||e.cellFit==="pixel"?e.cellFit:n.cellFit,font:typeof e.font=="string"&&e.font.trim()?e.font:n.font,fontWeight:Math.round(Le(e.fontWeight,100,900,n.fontWeight)),glyphScale:Le(e.glyphScale,.3,1.6,n.glyphScale),mark:Kn.includes(e.mark)?e.mark:n.mark,dotScale:Le(e.dotScale,.1,1.4,n.dotScale),markAngle:Le(e.markAngle,-360,360,n.markAngle),accents:Le(e.accents,0,.3,n.accents),shuffle:Le(e.shuffle,0,4,n.shuffle),sample:e.sample==="point"||e.sample==="area"||e.sample==="shape"?e.sample:n.sample,linePitch:Le(e.linePitch,.2,4,n.linePitch),lineWeight:Le(e.lineWeight,.2,3,n.lineWeight),sparkle:Le(e.sparkle,0,.05,n.sparkle),textRepeat:e.textRepeat==="row"||e.textRepeat==="flow"?e.textRepeat:n.textRepeat,glyphOrder:e.glyphOrder==="text"||e.glyphOrder==="tone"||e.glyphOrder==="scatter"?e.glyphOrder:n.glyphOrder,color:e.color==="source"||e.color==="ink"?e.color:n.color,ink:sa(e.ink,n.ink),highlight:e.highlight==="auto"?"auto":sa(e.highlight,n.highlight),ramp:Os(e.ramp,n.ramp),background:e.background==="transparent"?"transparent":sa(e.background,n.background),brightness:Le(e.brightness,-1,1,n.brightness),contrast:Le(e.contrast,0,4,n.contrast),gamma:Le(e.gamma,.2,5,n.gamma),invert:typeof e.invert=="boolean"?e.invert:n.invert,levels:e.levels==="none"||e.levels==="auto"?e.levels:n.levels,blend:e.blend==="auto"||e.blend==="coarse"||e.blend==="on"||e.blend==="off"?e.blend:n.blend,saturation:Le(e.saturation,0,3,n.saturation),shade:Le(e.shade,0,1,n.shade),backdrop:Le(e.backdrop,0,1,n.backdrop),fit:e.fit==="contain"||e.fit==="cover"?e.fit:n.fit,focus:{x:Le(e.focus?.x,0,1,n.focus.x),y:Le(e.focus?.y,0,1,n.focus.y)},vignette:Le(e.vignette,0,1,n.vignette),drift:Le(e.drift,0,2,n.drift),scene:c,scale:Le(e.scale,.2,6,n.scale),clear:m,speed:Le(e.speed,0,5,n.speed),hover:_s.some(w=>w.value===e.hover)?e.hover:n.hover,fluid:l,lantern:{radius:Le(e.lantern?.radius,.02,.6,n.lantern.radius),strength:Le(e.lantern?.strength,0,1.5,n.lantern.strength),trail:Le(e.lantern?.trail,0,3,n.lantern.trail),follow:Le(e.lantern?.follow,1,60,n.lantern.follow)},trail:{strength:Le(e.trail?.strength,0,1,n.trail.strength),radius:Le(e.trail?.radius,.1,1,n.trail.radius)},post:{bloom:Le(e.post?.bloom,0,2,n.post.bloom),bloomRadius:Le(e.post?.bloomRadius,.5,8,n.post.bloomRadius),scanlines:Le(e.post?.scanlines,0,1,n.post.scanlines),grain:Le(e.post?.grain,0,1,n.post.grain),chroma:Le(e.post?.chroma,0,1,n.post.chroma),curvature:Le(e.post?.curvature,0,1,n.post.curvature)},scope:e.scope===void 0?n.scope:(h=e.scope,h==="subject"||h==="outside"?h:"all"),tap:e.tap==="ring"||e.tap==="none"||e.tap==="surface"?e.tap:n.tap,maxPixelRatio:Le(e.maxPixelRatio,.5,4,n.maxPixelRatio),respectReducedMotion:typeof e.respectReducedMotion=="boolean"?e.respectReducedMotion:n.respectReducedMotion};var h}function Wi(e,n,t,a,o,l={x:.5,y:.5}){if(!(e>0&&n>0&&t>0&&a>0))return{scale:[1,1],offset:[0,0]};let c=e/n,i=t/a,u=i>c,m=o==="cover"?u?[c/i,1]:[1,i/c]:u?[1,i/c]:[c/i,1];return{scale:m,offset:o==="cover"?[(1-m[0])*l.x,(1-m[1])*l.y]:[.5*(1-m[0]),.5*(1-m[1])]}}function ua(e,n,t,a){let o=Math.max(2,Math.round(e*t)),l=Math.max(2,Math.round(o*n)),c=Math.min(16,Math.max(1,a)),i=Math.ceil(a/c);return{width:l,height:o,columns:c,rows:i,atlasWidth:c*l,atlasHeight:i*o}}function aa(e){let n=e.replace("#",""),t=n.length===3?n.split("").map(o=>o+o).join(""):n,a=Number.parseInt(t,16);return Number.isFinite(a)&&t.length===6?[(a>>16&255)/255,(a>>8&255)/255,(255&a)/255]:[0,0,0]}function Vi(e){let n=new Uint32Array(256),t=0;for(let c=0;c+3<e.length;c+=4)e[c+3]<8||(n[Math.round(.2126*e[c]+.7152*e[c+1]+.0722*e[c+2])]++,t++);if(!t)return[0,1];let a=c=>{let i=0;for(let u=0;u<256;u++)if(i+=n[u],i>=t*c)return u/255;return 1},o=a(.02),l=a(.98);return l-o<.08?[0,1]:[o,l]}function Ns(e,n,t=24,a=.12,o="ellipse"){return e.width>0&&e.height>0&&{x:(n.left-t-e.left)/e.width,y:(n.top-t-e.top)/e.height,width:(n.width+2*t)/e.width,height:(n.height+2*t)/e.height,feather:a,shape:o}}function Xs(){if(Un)return Un;if(typeof document>"u"||globalThis.WebGL2RenderingContext===void 0)return Un="none";try{let e=ko();if(e)return Un=ji.test(e.renderer)?"software":"gpu";let n=document.createElement("canvas").getContext("webgl2");if(!n)return Un="none";let t=n.getExtension("WEBGL_debug_renderer_info"),a=String(n.getParameter(t?t.UNMASKED_RENDERER_WEBGL:n.RENDERER)??"");return n.getExtension("WEBGL_lose_context")?.loseContext(),Un=ji.test(a)?"software":"gpu"}catch{return Un="none"}}function Rn(e,n){let t=$i.get(e);t&&t.length===n.length||$i.set(e,t=new Float64Array(n.length).fill(NaN));let a=!1;for(let o=0;o<n.length;o++)t[o]!==n[o]&&(a=!0,t[o]=n[o]);return a}function xl(e,n,t,a){let o=Math.min(globalThis.devicePixelRatio||1,e.maxPixelRatio,Math.sqrt(8294400/Math.max(1,n*t)));return a<1&&o>1?Math.max(1,o*a):o}function da(e,n,t){let a=kn(e.charset),o=document.createElement("canvas");o.width=n.atlasWidth,o.height=n.atlasHeight;let l=o.getContext("2d");l.fillStyle="#fff",l.textAlign="center",l.textBaseline="alphabetic";let c=Ao(e,n),i=Math.max(1,n.height*e.glyphScale),u=`${e.fontWeight} ${i}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", YuGothic, "Noto Sans JP", "Noto Sans CJK JP", Meiryo, sans-serif, ${e.font}`;l.font=c;let m=l.measureText("M"),h=m.actualBoundingBoxAscent||n.height*e.glyphScale*.7,w=m.actualBoundingBoxDescent||0,E=(n.height+h-w)/2;a.forEach((g,O)=>{let r=O%n.columns*n.width+n.width/2,H=Math.floor(O/n.columns)*n.height+E,fe=pl(g);if(l.save(),l.beginPath(),l.rect(r-n.width/2,H-E,n.width,n.height),l.clip(),fe){l.font=u;let A=l.measureText(g),j=Math.max(A.width,(A.actualBoundingBoxLeft||0)+(A.actualBoundingBoxRight||0)),Ae=(A.actualBoundingBoxAscent||.88*i)+(A.actualBoundingBoxDescent||.12*i),Ue=Math.min(1,.94*n.width/Math.max(1,j),.94*n.height/Math.max(1,Ae));l.translate(r,Math.floor(O/n.columns)*n.height+n.height/2),l.scale(Ue,Ue),l.translate(((A.actualBoundingBoxLeft||0)-(A.actualBoundingBoxRight||0))/2,((A.actualBoundingBoxAscent||.88*i)-(A.actualBoundingBoxDescent||.12*i))/2),l.fillText(g,0,0),l.font=c}else{let A=l.measureText(g).width;l.translate(r,H),A>.96*n.width&&l.scale(.96*n.width/A,1),l.fillText(g,0,0)}l.restore()});let x=!0,d=document.fonts;try{x=!d?.check||d.check(c,a.join(""))}catch{}return t&&queueMicrotask(()=>{o.width=o.height=1}),{image:o,final:x}}function yl(e){let n=kn(e.charset),t=new Uint8Array(16*n.length),a=ua(60,e.cellAspect,1,n.length);try{let{image:o}=da(e,a,!1),l=o,c=l.width,i=l.getContext("2d",{willReadFrequently:!0}).getImageData(0,0,l.width,l.height).data;l.width=l.height=1,n.forEach((u,m)=>{let h=m%a.columns*a.width,w=Math.floor(m/a.columns)*a.height,E=new Float64Array(15),x=new Float64Array(15),d=0;for(let g=0;g<a.height;g++)for(let O=0;O<a.width;O++){let r=i[4*((w+g)*c+h+O)+3]/255,H=3*Math.min(4,Math.floor(5*g/a.height))+Math.min(2,Math.floor(3*O/a.width));E[H]+=r,x[H]++,d+=r}for(let g=0;g<15;g++)t[16*m+g]=Math.round(255*E[g]/Math.max(1,x[g]));t[16*m+15]=Math.round(255*d/(a.width*a.height))})}catch{}return t}function Ml(e,n={}){if(typeof document>"u"||e.ownerDocument!==document)return!1;let t=e.clientWidth,a=e.clientHeight;if(!t||!a)return!1;let o=ko();if(!o||o.lost)return!1;let{clear:l,source:c,interactionTarget:i,onError:u,label:m,...h}=n,w=Sr(h),E=ua(w.cellSize,w.cellAspect,xl(w,t,a,o.scale),kn(w.charset).length),x=vl(w,E);if(o.hasAtlas(x))return!1;try{o.releaseAtlas(o.atlas(x,()=>da(w,E,!0),Yi),Yi)}catch{return!1}return!0}function ma(e={}){let n=Xs();return n==="gpu"||n==="software"&&!!e.allowSoftware}function bl(e,n={}){let t=s=>typeof HTMLElement<"u"&&s instanceof HTMLElement,a=s=>{let v=s.clear;return o(v)?{element:null,rest:{...s,clear:!1}}:t(v)?{element:{element:v},rest:{...s,clear:void 0}}:v&&typeof v=="object"&&t(v.element)?{element:v,rest:{...s,clear:void 0}}:{element:null,rest:s}},o=s=>!!s&&typeof s=="object"&&"rects"in s,l=a(n).element,c=o(n.clear)?n.clear:null,i=Sr(a(n).rest),u=n.onError,m=e.ownerDocument,h=!m||typeof document>"u"||m===document,w=n.context??"auto",E=!h||w==="own"||w==="auto"&&po<2&&(()=>{let s=e.clientWidth||0,v=e.clientHeight||0,y=Math.min(globalThis.devicePixelRatio||1,i.maxPixelRatio);return s*v*y*y})()>=921600?e.getContext("webgl2",oa):null,x=!E&&h?ko():null,d=x?e.getContext("2d",{alpha:!0}):null,g=!(!x||!d),O=g?x.gl:E??e.getContext("webgl2",oa);if(!O)throw new Error("WebGL2 is not available for the glyph field.");let r=O;g||po++;let H=ul(r),fe=g?null:r.getContextAttributes(),A=!!fe&&Object.keys(oa).every(s=>fe[s]===oa[s]),j=g?null:new hl(r,()=>{Pn()&&lt()}),Ae=()=>g?x.frames:j;g&&(s=>{dl.add(s)})(e),e.setAttribute("role","img"),e.setAttribute("aria-label",n.label??"ASCII artwork"),e.dataset.renderer="glyph-field";let Ue=!1,Je=g?null:r.getExtension("KHR_parallel_shader_compile"),Ie,z,He=null,Se=null,U=null,I=null,me=null,Ze=[],Ce=[],ze=null,Ye=!1,Ee=null,it=null,st=[],Pe=0,k=0,se=1,Ve=0,Fe=ua(i.cellSize,i.cellAspect,1,2),et=2,nt=0,rt=0,ht=0,ue=null,Yt=!1,Xt=null,ct=0,Lt=0,Kt=0,ut=null,qt=0,Ot=0,xt=0,Qe=!0,mt=0,tt=[0,1],_t=-1/0,Et=-1/0,Ct=!1,Qt=(()=>{let s=typeof navigator>"u"?void 0:navigator;return 1e3/(s&&(s.hardwareConcurrency>0&&s.hardwareConcurrency<=2||s.deviceMemory&&s.deviceMemory<=2||s.connection?.saveData)?30:60)-2})(),It=new Float32Array(16),pt=!1,At=0,Pt=0,Ke=!0,Tt=!1,gt=!1,Ht=!1,ft=!1,Jt=!0,f=(n.effects??[]).slice(0,4),X=!!n.live,L=[],C={target:null,at:[-1,-1],presence:0,data:new Float32Array(32)},te=null,ie=null,ee=1/60,Q=0,F=0,B=[],ne=new Float32Array(16),xe=()=>{if(!l)return;let{element:s,padding:v=32,feather:y=.16,shape:M="rect",pointer:b=0}=l,S=Ns(e.getBoundingClientRect(),s.getBoundingClientRect(),v,y,M),p=S&&b>0?{...S,pointer:Math.min(1,Math.max(0,b))}:S,T=i.clear;JSON.stringify(T)!==JSON.stringify(p)&&(i={...i,clear:p},Ke=!0)},he=null,ke=new Uint8Array(0),D=0,G=0,N=!1,Y=null,ge=new Float64Array(0),ae=!0,be=()=>{if(!c)return void(N&&(N=!1,Ke=!0));let s=c.rects,v=typeof s=="function"?s():s;if(v===Y&&!ae)return;Y=v;let y=e.getBoundingClientRect(),[M,b]=(function(T,P,re=256){let q=Math.min(.16666666666666666,re/Math.max(1,T,P));return[Math.max(2,Math.round(T*q)),Math.max(2,Math.round(P*q))]})(y.width,y.height),S=new Float64Array(4*v.length+6);S[0]=y.left,S[1]=y.top,S[2]=y.width,S[3]=y.height,S[4]=c.padding??8,S[5]=c.softness??28,v.forEach((T,P)=>{S[6+4*P]=T.left,S[7+4*P]=T.top,S[8+4*P]=T.width,S[9+4*P]=T.height});let p=!ae&&S.length===ge.length&&S.every((T,P)=>T===ge[P]);ae=!1,p&&N||(ge=S,ke=(function(T,P,re,q,R=8,W=28,Z=new Uint8Array(re*q)){let J=re*q;if(Z.length!==J&&(Z=new Uint8Array(J)),Z.fill(0),!(P.width>0&&P.height>0&&T.length))return Z;let Te=re/P.width,ye=q/P.height,je=Math.max(0,Math.round(W/2.56*Te)),V=R+.5*W;for(let K of T){if(!(K.width>0&&K.height>0))continue;let oe=Math.max(0,Math.round((K.left-V-P.left)*Te)),De=Math.min(re,Math.round((K.left+K.width+V-P.left)*Te)),we=Math.max(0,Math.round((K.top-V-P.top)*ye)),de=Math.min(q,Math.round((K.top+K.height+V-P.top)*ye));for(let qe=we;qe<de;qe++)Z.fill(255,(q-1-qe)*re+oe,(q-1-qe)*re+Math.max(oe,De))}if(!je)return Z;let le=new Float32Array(Math.max(re,q)),_=new Float32Array(Math.max(re,q)+1),ce=(K,oe,De)=>{for(let we=0;we<3;we++){for(let de=0;de<K;de++)le[de]=Z[De+de*oe];_[0]=0;for(let de=0;de<K;de++)_[de+1]=_[de]+le[de];for(let de=0;de<K;de++){let qe=Math.max(0,de-je),ot=Math.min(K,de+je+1);Z[De+de*oe]=Math.round((_[ot]-_[qe])/(ot-qe))}}};for(let K=0;K<q;K++)ce(re,1,K*re);for(let K=0;K<re;K++)ce(q,re,K);return Z})(v,y,M,b,S[4],S[5],ke),gt||(he??(he=an(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,he),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),M!==D||b!==G?r.texImage2D(r.TEXTURE_2D,0,r.R8,M,b,0,r.RED,r.UNSIGNED_BYTE,ke):r.texSubImage2D(r.TEXTURE_2D,0,0,0,M,b,r.RED,r.UNSIGNED_BYTE,ke),r.pixelStorei(r.UNPACK_ALIGNMENT,4),D=M,G=b,N=!0,Ke=!0))},Me=()=>{Ke=!0,lt()},_e=!1,Be=()=>{let s=!!c&&typeof c.rects=="function"&&typeof window<"u"&&typeof window.addEventListener=="function";s!==_e&&(_e=s,s?window.addEventListener("scroll",Me,{passive:!0,capture:!0}):window.removeEventListener("scroll",Me,{capture:!0}))},Ge=s=>s==="lantern"||s==="loupe"||s==="reveal",pe={target:null,at:null,strength:0,trail:[]},Xe=new Float32Array(36),Ne=null,We=null,dt=!1,$=()=>{if(!Pe||!k)return null;let s=Pe/k,v=Math.round(s>=1?128:128*s),y=Math.round(s>=1?128/s:128);return Ne&&Ne.width===v&&Ne.height===y||(Ne=new Rs(v,y),We||(We=an(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,We),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,v,y,0,r.RGBA,r.UNSIGNED_BYTE,Ne.pixels),dt=!0),Ne},$e=null,kt=null,Mt=new Uint8Array(0),yt=!1,Ft=null,Dt=null,nn=-1,rn=[-.5,-.8],xn=[0,0],ir=()=>{if($e&&ue)try{if(Dt??(Dt=document.createElement("canvas").getContext("2d",{willReadFrequently:!0})),!Dt)return;let s=ue instanceof HTMLVideoElement,v=s?$e.cols>>1:$e.cols,y=s?$e.rows>>1:$e.rows,M=Dt.canvas;M.width!==v||M.height!==y?(M.width=v,M.height=y):Dt.clearRect(0,0,v,y);let b=ct||1,S=Lt||1;Dt.drawImage(ue,on.offset[0]*b,on.offset[1]*S,on.scale[0]*b,on.scale[1]*S,0,0,v,y),Ft=(function(p,T,P,re,q=p){let R=T*P,W=re?.length===R*yr?re:new Float32Array(R*yr);if(!R)return W;let Z=Math.min(T,P),J=new Float32Array(R),Te=new Float32Array(R),ye=new Float32Array(R),je=new Float32Array(R),V=new Float32Array(R),le=new Float32Array(R);for(let Oe=0;Oe<R;Oe++){let at=p[4*Oe+3]/255;J[Oe]=(.299*p[4*Oe]+.587*p[4*Oe+1]+.114*p[4*Oe+2])/255*at}Te.set(J),wt(Te,le,T,P,Math.max(1,Math.round(.012*Z))),ye.set(J),wt(ye,le,T,P,Math.max(1,Math.round(.03*Z)));for(let Oe=0;Oe<R;Oe++){je[Oe]=Math.abs(J[Oe]-Te[Oe]);let at=Math.max(0,J[Oe]-.55)/.45;V[Oe]=at*at}wt(je,le,T,P,Math.max(1,Math.round(.02*Z)));let _=1/Math.max(.02,tn(je,.95));wt(V,le,T,P,Math.max(1,Math.round(.05*Z)));let ce=1/Math.max(.03,tn(V,.98)),K=Math.max(1,Math.ceil(Math.sqrt(R/12e3))),oe=Math.max(1,Math.floor(T/K)),De=Math.max(1,Math.floor(P/K)),we=oe*De,de=p,qe=q;if(K>1){let Oe=new Uint8ClampedArray(4*we),at=q===p?Oe:new Uint8ClampedArray(4*we);for(let Nt=0;Nt<De;Nt++)for(let St=0;St<oe;St++){let en=[0,0,0,0,0,0,0];for(let zt=Nt*K;zt<(Nt+1)*K;zt++)for(let oo=St*K;oo<(St+1)*K;oo++){let Fi=4*(zt*T+oo);for(let fn=0;fn<4;fn++)en[fn]+=p[Fi+fn];if(at!==Oe)for(let fn=0;fn<3;fn++)en[4+fn]+=q[Fi+fn]}let ln=4*(Nt*oe+St),Ai=K*K;for(let zt=0;zt<4;zt++)Oe[ln+zt]=en[zt]/Ai;if(at!==Oe){for(let zt=0;zt<3;zt++)at[ln+zt]=en[4+zt]/Ai;at[ln+3]=Oe[ln+3]}}de=Oe,qe=at}ea?.n!==we&&(ea=new As(we)),ea.reset();let{depth:ot,water:vt,sky:bt,falls:Rt}=Fs(de,qe,oe,De,ea),jt=tn(ot,.03),zn=tn(ot,.97),ao=Math.max(.05,zn-jt),Wn=0,Vn=0,hn=0,Yr=new Float32Array(R);for(let Oe=0;Oe<P;Oe++)for(let at=0;at<T;at++){let Nt=Oe*T+at,St=Nt*yr,en=Vt((na(ot,oe,De,at,Oe,T,P)-jt)/ao);W[St+1]=en,W[St+8]=Vt(na(vt,oe,De,at,Oe,T,P)),W[St+9]=Vt(na(bt,oe,De,at,Oe,T,P)),W[St+10]=Vt(na(Rt,oe,De,at,Oe,T,P));let ln=en*en*en*(.25+J[Nt]);Wn+=(at+.5)/T*ln,Vn+=(Oe+.5)/P*ln,hn+=ln,Yr[Nt]=Math.hypot(ye[Oe*T+Math.min(T-1,at+1)]-ye[Oe*T+Math.max(0,at-1)],ye[Math.min(P-1,Oe+1)*T+at]-ye[Math.max(0,Oe-1)*T+at])}Wn=hn>0?Math.max(.3,Math.min(.7,Wn/hn)):.5,Vn=hn>0?Math.max(.3,Math.min(.7,Vn/hn)):.5;let gr=1/Math.max(.004,tn(Yr,.97));for(let Oe=0;Oe<P;Oe++)for(let at=0;at<T;at++){let Nt=Oe*T+at,St=Nt*yr,en=(ye[Oe*T+Math.min(T-1,at+1)]-ye[Oe*T+Math.max(0,at-1)])*gr,ln=(ye[Math.min(P-1,Oe+1)*T+at]-ye[Math.max(0,Oe-1)*T+at])*gr;W[St]=ye[Nt],W[St+2]=Math.min(1,V[Nt]*ce),W[St+3]=Math.min(1,je[Nt]*_),W[St+4]=Math.max(-1,Math.min(1,-en)),W[St+5]=Math.max(-1,Math.min(1,-ln)),W[St+6]=Wn,W[St+7]=Vn}return W})(Dt.getImageData(0,0,v,y).data,v,y,Ft),xn[0]=v,xn[1]=y,(function(p,T,P=[-.5,-.8],re=p.cols,q=p.rows){let{cols:R,rows:W,speed:Z,damp:J,wall:Te}=p,ye=yr;if(T.length!==re*q*ye)return P;let je=0,V=0,le=0;for(let _=0,ce=0;_<W;_++){let K=Math.min(q-1,_*q/W|0);for(let oe=0;oe<R;oe++,ce++){let De=Math.min(re-1,oe*re/R|0),we=(K*re+De)*ye,de=T[we+3],qe=T[we+8],ot=T[we+9],vt=T[we+2],bt=T[we+1],Rt=De<re-1?ye:0,jt=De>0?-ye:0,zn=K<q-1?re*ye:0,ao=K>0?-re*ye:0,Wn=Math.hypot(T[we+1+Rt]-T[we+1+jt],T[we+1+zn]-T[we+1+ao]),Vn=Math.hypot(T[we+4],T[we+5]),hn=Math.max(qe,.9*ot),Yr=1-$n(.2,.8,de),gr=Math.max(.12,Math.max(hn,.2+.65*Yr)*(1-.45*$n(.55,.95,bt)*(1-qe)));Z[ce]=gr*gr;let Oe=Math.max(0,1-hn);J[ce]=.9*qe+1.6*ot*(1-qe)+Oe*(1.4+6.5*$n(.25,.9,de)),Te[ce]=Math.min(.4,.35*$n(.12,.35,Wn)*(1-.6*qe)+.1*$n(.6,1,Vn)*(1-hn)),je+=(oe/(R-1)-.5)*vt,V+=(_/(W-1)-.5)*vt,le+=vt}}if(Hi(Z,R,W,2),Hi(J,R,W,1),le>.5){let _=Math.hypot(je,V);_/le>.02&&(P[0]=je/_,P[1]=V/_)}})($e,Ft,rn,v,y)}catch{}},Xn=(s,v,y)=>{if(!Pe||!k)return;let M=Pe/k,b=Math.round(M>=1?128:128*M),S=Math.round(M>=1?128/M:128);$e&&$e.cols===b&&$e.rows===S||($e=new Ss(b,S),Ft=null,Mt=new Uint8Array(b*S*4),kt??(kt=an(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,kt),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,b,S,0,r.RGBA,r.UNSIGNED_BYTE,null)),$e.base=1.1*Math.min(b,S),$e.mass=0,$e.calm=7,$e.fade=1.6,ir(),nn=xt,$e.drop(s*(b-1),v*(S-1),y,2.2),lt()},lr=s=>{if(!$e?.live||!kt)return!!yt&&(yt=!1,!0);ue instanceof HTMLVideoElement&&nn!==xt&&(ir(),nn=xt),$e.step(s,.45+.55*Math.exp(-$e.age/.7));let v=Math.min(1,Math.exp(-($e.age-.9)/.5));return v<.02?($e.clear(),yt=!1,!0):((function(y,M,b,S,p=1,T=y.cols,P=y.rows){let{cols:re,rows:q,h:R,trace:W}=y,Z=p/Math.max(.01,y.front),J=b[0],Te=b[1],ye=M.length===T*P*11;for(let je=0,V=0;je<q;je++){let le=Math.min(P-1,je*P/q|0);for(let _=0;_<re;_++,V++){let ce=R[V]*Z,K=11*(le*T+Math.min(T-1,_*T/re|0)),oe=ye?M[K+9]:0,De=ye?Math.max(M[K+8],.75*(1-$n(.1,.45,M[K+3]))*(1-oe)):0,we=Math.max(0,1-Math.max(De,oe)),de=.5*(R[_<re-1?V+1:V]-R[_>0?V-1:V])*Z,qe=.5*(R[je<q-1?V+re:V]-R[je>0?V-re:V])*Z,ot=(6*-de+(ye?.35*M[K+4]:0))*J+(6*-qe+(ye?.35*M[K+5]:0))*Te,vt=Math.max(-1,Math.min(1,ot)),bt=ce>0?ce:.45*ce,Rt=De*(.8*bt+.4*vt*Math.min(1,4*Math.abs(ce)))+oe*(.3*Math.min(1,W[V]*Z)+.15*bt)+we*(.55*bt+.25*vt*Math.min(1,4*Math.abs(ce))),jt=De*Math.max(0,vt)**3*Math.min(1,3*Math.max(0,ce))*.9+we*Math.max(0,vt)**4*Math.min(1,3*Math.max(0,ce))*.25;Rt=Math.max(-1,Math.min(1,Rt));let zn=Math.round(32767*Rt+32768);S[4*V]=zn>>>8,S[4*V+1]=255&zn,S[4*V+2]=Math.round(255*Math.min(1,jt)),S[4*V+3]=255}}})($e,Ft??new Float32Array(0),rn,Mt,v,xn[0],xn[1]),r.bindTexture(r.TEXTURE_2D,kt),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.texSubImage2D(r.TEXTURE_2D,0,0,0,$e.cols,$e.rows,r.RGBA,r.UNSIGNED_BYTE,Mt),yt=!0,!0)},sr=0,cr=typeof matchMedia=="function"?matchMedia("(prefers-reduced-motion: reduce)"):null,Or=!!cr?.matches,Zt=()=>i.respectReducedMotion&&Or,Fn,Jl=new Promise(s=>{Fn=s}),Sn=!0,qn=s=>u?.(s instanceof Error?s:new Error(String(s))),Ko=(s,v)=>{let y=r.createShader(s);return st.push(y),r.shaderSource(y,v),r.compileShader(y),y},ur=s=>{if(g)return x.program(s);it??(it=Ko(r.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`));let v=r.createProgram(),y=Ko(r.FRAGMENT_SHADER,s);return r.attachShader(v,it),r.attachShader(v,y),r.linkProgram(v),{program:v,locations:null,fragment:y}},Nr=(s,v=!1)=>{if(s.locations)return!0;if(g)return x.linked(s,v);let{program:y,fragment:M}=s;if(!v&&Je&&!r.getProgramParameter(y,Je.COMPLETION_STATUS_KHR))return!1;if(!r.getProgramParameter(y,r.LINK_STATUS)){if(r.isContextLost())return!1;throw new Error(r.getShaderInfoLog(M)||r.getProgramInfoLog(y)||"Glyph field program failed to link.")}let b={};for(let S=r.getProgramParameter(y,r.ACTIVE_UNIFORMS)-1;S>=0;S--){let p=r.getActiveUniform(y,S).name.replace(/\[0\]$/,"");b[p]=r.getUniformLocation(y,p)}return s.locations=b,!0},_a=(s=!1)=>{if(!He||!Se)return!1;try{if(!Nr(He,s))return!1}catch(v){if(!f.length)throw v;let y=f.map(M=>M.name).join(", ");return ja([]),Xr(),qn(new Error(`Field effects (${y}) did not compile, so the field draws without them. ${v instanceof Error?v.message:String(v)}`)),!1}return Nr(Se,s)},an=s=>{let v=r.createTexture();return r.bindTexture(r.TEXTURE_2D,v),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,s),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,s===r.LINEAR_MIPMAP_LINEAR?r.LINEAR:s),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),v},Ca=()=>{me&&(r.deleteTexture(me.ink),r.deleteTexture(me.under),r.deleteFramebuffer(me.buffer),me.glow&&r.deleteTexture(me.glow),me=null)},Qo=()=>(function(s,v,y,M,b,S,p){if(s!=="fill"||!(b>0&&S>0))return[p.width,p.height];let T=v*M,P=T*y;return[b/Math.max(1,Math.floor(b/P+1e-6)),S/Math.max(1,Math.floor(S/T+1e-6))]})(i.cellFit,i.cellSize,i.cellAspect,se,Pe,k,Fe),Pa=()=>!!i.fluid&&br(i)==="fluid",Da=()=>{ze?.release(),Ye=!1,Ze.forEach(s=>r.deleteTexture(s)),Ce.forEach(s=>r.deleteFramebuffer(s)),Ze=[],Ce=[]};function Jo(){U&&!g&&r.deleteProgram(U.program),U=ur((s=>`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uPrevious;
uniform vec2 uSize;
uniform float uAspect, uDt, uDecay, uEnergyDecay, uRadius, uSplat;
uniform vec2 uFrom, uTo, uForce;
out vec4 outColor;
${Ji(s)}
float segment(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.);return length(pa-ba*h);}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize;
  vec4 here=decodeFluid(texture(uPrevious,uv));
  vec4 state=decodeFluid(texture(uPrevious,uv-uDt*here.xy*vec2(1./uAspect,1.)));
  state.xy*=exp(-uDt*uDecay);
  state.z*=exp(-uDt*uEnergyDecay);
  if(uSplat>.5){
    vec2 scale=vec2(uAspect,1.);
    float d=segment(uv*scale,uFrom*scale,uTo*scale);
    float g=exp(-d*d/(uRadius*uRadius));
    state.xy+=uForce*g;
    state.z=min(1.,state.z+g*min(1.,length(uForce)*.5+.08));
  }
  float speed=length(state.xy);
  if(speed>5.)state.xy*=5./speed;
  outColor=encodeFluid(state);
}`)(Ue)),g?ze?.release():ze?.dispose(),ze=Ue?null:(function(s,v,y){let M={splat:v(ss),curl:v(cs),vorticity:v(us),divergence:v(hs),fade:v(fs),pressure:v(ds),gradient:v(ms),advect:v(ps)},b=Object.values(M),S=0,p=0,T=[],P=[],re=null,q=null,R=V=>{let le=s.createTexture();s.bindTexture(s.TEXTURE_2D,le),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,V),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,V),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.texImage2D(s.TEXTURE_2D,0,s.RGBA16F,S,p,0,s.RGBA,s.HALF_FLOAT,null);let _=s.createFramebuffer();return s.bindFramebuffer(s.FRAMEBUFFER,_),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,le,0),s.checkFramebufferStatus(s.FRAMEBUFFER)!==s.FRAMEBUFFER_COMPLETE?(s.deleteFramebuffer(_),s.deleteTexture(le),null):(s.viewport(0,0,S,p),s.clearColor(0,0,0,1),s.clear(s.COLOR_BUFFER_BIT),{texture:le,buffer:_})},W=V=>{V&&(s.deleteTexture(V.texture),s.deleteFramebuffer(V.buffer))},Z=()=>{[...T,...P,re,q].forEach(W),T=[],P=[],re=q=null},J=(V,le)=>{let _=V.locations;return s.useProgram(V.program),s.bindFramebuffer(s.FRAMEBUFFER,le.buffer),s.uniform2f(_.uTexel,1/S,1/p),_},Te=(V,le,_,ce)=>{s.activeTexture(s.TEXTURE0+_),s.bindTexture(s.TEXTURE_2D,ce),s.uniform1i(V[le],_)},ye=()=>s.drawArrays(s.TRIANGLES,0,3),je=V=>{let le=V[0];V[0]=V[1],V[1]=le};return{resize(V,le){Z(),S=V,p=le;let _=[R(s.LINEAR),R(s.LINEAR),R(s.NEAREST),R(s.NEAREST),R(s.NEAREST),R(s.NEAREST)];return s.bindFramebuffer(s.FRAMEBUFFER,null),_.some(ce=>!ce)?(_.forEach(W),!1):(T=[_[0],_[1]],P=[_[2],_[3]],re=_[4],q=_[5],!0)},ready:()=>b.every(y),step(V,le){if(!T.length||!re||!q)return;let _;s.viewport(0,0,S,p),V&&(_=J(M.splat,T[1]),Te(_,"uVelocity",0,T[0].texture),s.uniform2f(_.uFrom,V.from[0],V.from[1]),s.uniform2f(_.uTo,V.to[0],V.to[1]),s.uniform2f(_.uForce,V.force[0],V.force[1]),s.uniform1f(_.uAspect,le.aspect),s.uniform1f(_.uRadius,le.radius),ye(),je(T)),le.curl>0&&(_=J(M.curl,q),Te(_,"uVelocity",0,T[0].texture),ye(),_=J(M.vorticity,T[1]),Te(_,"uVelocity",0,T[0].texture),Te(_,"uCurl",1,q.texture),s.uniform1f(_.uStrength,le.curl),s.uniform1f(_.uDt,le.dt),ye(),je(T)),_=J(M.divergence,re),Te(_,"uVelocity",0,T[0].texture),ye(),_=J(M.fade,P[1]),Te(_,"uSource",0,P[0].texture),s.uniform1f(_.uAmount,.8),ye(),je(P);for(let ce=0;ce<20;ce++)_=J(M.pressure,P[1]),Te(_,"uPressure",0,P[0].texture),Te(_,"uDivergence",1,re.texture),ye(),je(P);_=J(M.gradient,T[1]),Te(_,"uPressure",0,P[0].texture),Te(_,"uVelocity",1,T[0].texture),ye(),je(T),_=J(M.advect,T[1]),Te(_,"uVelocity",0,T[0].texture),s.uniform1f(_.uDt,le.dt),s.uniform1f(_.uDissipation,le.dissipation),ye(),je(T),s.bindFramebuffer(s.FRAMEBUFFER,null)},get velocity(){return T[0]?.texture??null},get size(){return[S,p]},release:Z,dispose(){Z(),b.forEach(({program:V})=>s.deleteProgram(V))}}})(r,ur,s=>Nr(s))}let Zo=()=>{Da();let s=i.fluid;if(!(s&&Pa()&&Pe&&k))return;U||Jo();let v=s.resolution,y=Pe/k;if(nt=y>=1?v:Math.max(8,Math.round(v*y)),rt=y>=1?Math.max(8,Math.round(v/y)):v,Ye=!!ze&&ze.resize(nt,rt),Ye)return void(ht=0);let M=()=>{Da();for(let b=0;b<2;b++){let S=an(r.LINEAR);r.texImage2D(r.TEXTURE_2D,0,Ue?r.RGBA8:r.RGBA16F,nt,rt,0,r.RGBA,Ue?r.UNSIGNED_BYTE:r.HALF_FLOAT,null);let p=r.createFramebuffer();r.bindFramebuffer(r.FRAMEBUFFER,p),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,S,0),Ze.push(S),Ce.push(p)}return r.checkFramebufferStatus(r.FRAMEBUFFER)===r.FRAMEBUFFER_COMPLETE};if(!M()){if(Ue)throw new Error("The glyph field could not allocate its fluid buffers.");Ue=!0,Xr(),Jo(),M()}for(let b of Ce)r.bindFramebuffer(r.FRAMEBUFFER,b),r.viewport(0,0,nt,rt),r.clearColor(Ue?.5:0,Ue?.5:0,0,1),r.clear(r.COLOR_BUFFER_BIT);r.bindFramebuffer(r.FRAMEBUFFER,null),ht=0},Gr=-1,hr=!1,Ua=s=>s.post.bloom>0||s.post.scanlines>0||s.post.grain>0||s.post.chroma>0||s.post.curvature>0;function Xr(){He&&!g&&r.deleteProgram(He.program),Se&&!g&&r.deleteProgram(Se.program),Ca(),He=ur(Zi(Ue,f)),Gr=Kn.indexOf(i.mark),hr=Ua(i),Se=ur(vo(Gr,hr)),(g?x.canCompileInParallel:Je)||_a(!0)}let ei=()=>Ao(i,Fe),Ia=()=>{Ke=!0,lt()},Ba=()=>vl(i,Fe),Oa=()=>{if(et=kn(i.charset).length,Fe=ua(i.cellSize,i.cellAspect,se,et),Ve=se,g){let y=Ba();if(I?.key!==y){let M=I;I=x.atlas(y,Na,Ia),x.releaseAtlas(M,Ia),Ie=I.texture}return void(Ke=!0)}let{image:v}=Na();r.bindTexture(r.TEXTURE_2D,Ie),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,r.RGBA,r.UNSIGNED_BYTE,v),typeof v.getContext=="function"&&(v.width=v.height=1),Ke=!0};function Na(){return Hs(i,Fe,g)}let ti=typeof document>"u"?void 0:document.fonts,Ga=()=>{if(!ti?.load)return;let s=ei();ti.load(s,kn(i.charset).join("")).then(()=>{if(!Tt&&!gt&&ei()===s){if(zr++,!g)return Oa(),void lt();I&&!I.final&&I.key===Ba()&&x.paintAtlas(I,Na)}},()=>{})},ni=s=>s.trim().replace(/^["']|["']$/g,"").toLowerCase(),Xa=()=>{if(tt=[0,1],Vr=!1,ue&&i.levels!=="none")try{let s=document.createElement("canvas");s.width=s.height=64;let v=s.getContext("2d",{willReadFrequently:!0});ue===ut&&(v.imageSmoothingQuality="medium"),v.drawImage(ue,0,0,64,64),tt=Vi(v.getImageData(0,0,64,64).data)}catch{tt=[0,1]}},Ln=null,qr=null,Hn=!1,yn=-1/0,Hr=new Uint8Array(0),_n=null,qa=()=>{if(Hn=!1,dr=!1,!ue||i.scope==="all")return;let s=ct||1,v=Lt||1,y=Math.max(8,Math.round(s>=v?96:96*s/v)),M=Math.max(8,Math.round(v>=s?96:96*v/s));try{if(_n??(_n=document.createElement("canvas").getContext("2d",{willReadFrequently:!0})),!_n)return;let b=_n.canvas;b.width!==y||b.height!==M?(b.width=y,b.height=M):_n.clearRect(0,0,y,M),_n.drawImage(ue,0,0,y,M),ri(_n.getImageData(0,0,y,M).data,y,M)}catch{return}},ri=(s,v,y)=>{if(Hn=!1,dr=!1,ue&&i.scope!=="all"&&(qr=gl(s,v,y,null,qr),qr.key!=="none")){Hr.length!==v*y*4&&(Hr=new Uint8Array(v*y*4));for(let M=0;M<v*y;M++)Hr[4*M+3]=Math.round(255*qr.subject[M]);Ln??(Ln=an(r.LINEAR)),r.bindTexture(r.TEXTURE_2D,Ln),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,v,y,0,r.RGBA,r.UNSIGNED_BYTE,Hr),Hn=!0}},un,Mn=null,Ha="",zr=0,za="",ai=null,oi=null,ii=-1,bn=!1,Cn=null,fr={levels:!1,scope:!1},Wr=0,Wa=-1/0,Vr=!1,dr=!1,li=null,si=0,ci=0,mr=()=>{if(!ue)return;let s=performance.now(),v=ue instanceof HTMLVideoElement||X;v&&un===void 0&&(un=(function(p){if(!p.getExtension("EXT_color_buffer_float")||!p.getExtension("EXT_float_blend"))return null;let T=(oe,De=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`)=>{let we=(bt,Rt)=>{let jt=p.createShader(bt);return p.shaderSource(jt,Rt),p.compileShader(jt),jt},de=p.createProgram(),qe=we(p.VERTEX_SHADER,De),ot=we(p.FRAGMENT_SHADER,oe);if(p.attachShader(de,qe),p.attachShader(de,ot),p.linkProgram(de),p.deleteShader(qe),p.deleteShader(ot),!p.getProgramParameter(de,p.LINK_STATUS))return p.deleteProgram(de),null;let vt=new Map;return{program:de,at:bt=>(vt.has(bt)||vt.set(bt,p.getUniformLocation(de,bt)),vt.get(bt))}},P=lo.get(p);P||lo.set(p,P=new Map);let re=P,q=(oe,De)=>{let we=re.get(oe);if(we)return we;let de=De();if(!de)throw new Error("The glyph field could not build its GPU measure.");return re.set(oe,de),de},R=[],W=(oe,De,we,de)=>{let qe=p.createTexture(),ot=p.createFramebuffer();p.bindTexture(p.TEXTURE_2D,qe);for(let[bt,Rt]of[[p.TEXTURE_MIN_FILTER,de],[p.TEXTURE_MAG_FILTER,de],[p.TEXTURE_WRAP_S,p.CLAMP_TO_EDGE],[p.TEXTURE_WRAP_T,p.CLAMP_TO_EDGE]])p.texParameteri(p.TEXTURE_2D,bt,Rt);let vt={texture:qe,buffer:ot,width:0,height:0,format:oe,type:De,base:we};return R.push(vt),vt},Z=(oe,De,we)=>{let de=oe;oe.width===De&&oe.height===we||(oe.width=De,oe.height=we,p.bindTexture(p.TEXTURE_2D,oe.texture),p.texImage2D(p.TEXTURE_2D,0,de.format,De,we,0,de.base,de.type,null),p.bindFramebuffer(p.FRAMEBUFFER,oe.buffer),p.framebufferTexture2D(p.FRAMEBUFFER,p.COLOR_ATTACHMENT0,p.TEXTURE_2D,oe.texture,0))},J=null,Te=null,ye=null,je=null,V=null,le=null,_=p.createVertexArray(),ce=(oe,De)=>{p.bindFramebuffer(p.FRAMEBUFFER,De.buffer),p.viewport(0,0,De.width,De.height),p.useProgram(oe.program)},K=(oe,De,we)=>{p.activeTexture(p.TEXTURE11),p.bindTexture(p.TEXTURE_2D,oe),p.uniform1i(De.at(we),11)};return{get levels(){return Te?.texture??null},get scope(){return le?.texture??null},measureLevels(oe,De,we){let de=io(De,we,128),qe=q("histogram",()=>T(`#version 300 es
precision highp float;
out vec4 o;
void main(){ o=vec4(1.); }`,`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uSource;
uniform int uLevel, uWidth;
void main(){
  vec4 c=texelFetch(uSource,ivec2(gl_VertexID%uWidth,gl_VertexID/uWidth),uLevel);
  float bin=floor(dot(c.rgb,vec3(.2126,.7152,.0722))*255.+.5);
  gl_Position=c.a*255.<8.?vec4(2.,2.,0.,1.):vec4((bin+.5)/128.-1.,0.,0.,1.);
  gl_PointSize=1.;
}`)),ot=q("levels",()=>T(`#version 300 es
precision highp float;
uniform sampler2D uHistogram;
out vec4 o;
void main(){
  float count=0.;
  for(int v=0;v<256;v++)count+=texelFetch(uHistogram,ivec2(v,0),0).r;
  if(count<.5){o=vec4(0.,1.,0.,1.);return;}
  float low=1.,high=1.,seen=0.;bool lowFound=false;
  for(int v=0;v<256;v++){
    seen+=texelFetch(uHistogram,ivec2(v,0),0).r;
    if(!lowFound&&seen>=count*.02){low=float(v)/255.;lowFound=true;}
    if(seen>=count*.98){high=float(v)/255.;break;}
  }
  o=high-low<.08?vec4(0.,1.,0.,1.):vec4(low,high,0.,1.);
}`));J??(J=W(p.R32F,p.FLOAT,p.RED,p.NEAREST)),Te??(Te=W(p.RGBA32F,p.FLOAT,p.RGBA,p.NEAREST)),Z(J,256,1),Z(Te,1,1),ce(qe,J),p.clearColor(0,0,0,0),p.clear(p.COLOR_BUFFER_BIT),K(oe,qe,"uSource"),p.uniform1i(qe.at("uLevel"),de.level),p.uniform1i(qe.at("uWidth"),de.width),p.enable(p.BLEND),p.blendFunc(p.ONE,p.ONE),p.bindVertexArray(_),p.drawArrays(p.POINTS,0,de.width*de.height),p.disable(p.BLEND),ce(ot,Te),K(J.texture,ot,"uHistogram"),p.drawArrays(p.TRIANGLES,0,3)},measureScope(oe,De,we){let de=io(De,we,128),qe=Math.min(128,de.width),ot=Math.min(128,de.height),vt=q("stats",()=>T(gs)),bt=q("subject",()=>T(vs)),Rt=q("blur",()=>T(`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uImage;
uniform ivec2 uStep;
uniform int uRadius;
out vec4 o;
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy),last=textureSize(uImage,0)-1;
  float sum=0.,total=0.;
  for(int k=-16;k<=16;k++){
    if(k<-2*uRadius||k>2*uRadius)continue;
    float w=float(2*uRadius+1-abs(k));
    sum+=texelFetch(uImage,clamp(at+uStep*k,ivec2(0),last),0).a*w;total+=w;
  }
  o=vec4(texelFetch(uImage,at,0).r,0.,0.,sum/total);
}`));ye??(ye=W(p.RGBA32F,p.FLOAT,p.RGBA,p.NEAREST)),je??(je=W(p.RGBA8,p.UNSIGNED_BYTE,p.RGBA,p.NEAREST)),V??(V=W(p.RGBA8,p.UNSIGNED_BYTE,p.RGBA,p.NEAREST)),le??(le=W(p.RGBA8,p.UNSIGNED_BYTE,p.RGBA,p.LINEAR)),Z(ye,1,1),Z(je,qe,ot),Z(V,qe,ot),Z(le,qe,ot),p.bindVertexArray(_),ce(vt,ye),K(oe,vt,"uSource"),p.uniform1i(vt.at("uLevel"),de.level),p.uniform2i(vt.at("uSize"),qe,ot),p.drawArrays(p.TRIANGLES,0,3),ce(bt,je),K(oe,bt,"uSource"),p.uniform1i(bt.at("uLevel"),de.level),p.activeTexture(p.TEXTURE12),p.bindTexture(p.TEXTURE_2D,ye.texture),p.uniform1i(bt.at("uStats"),12),p.drawArrays(p.TRIANGLES,0,3);let jt=Math.min(8,Math.max(1,Math.round(.02*Math.min(qe,ot))));ce(Rt,V),K(je.texture,Rt,"uImage"),p.uniform2i(Rt.at("uStep"),1,0),p.uniform1i(Rt.at("uRadius"),jt),p.drawArrays(p.TRIANGLES,0,3),ce(Rt,le),K(V.texture,Rt,"uImage"),p.uniform2i(Rt.at("uStep"),0,1),p.drawArrays(p.TRIANGLES,0,3)},dispose(){for(let oe of R)p.deleteTexture(oe.texture),p.deleteFramebuffer(oe.buffer);_&&p.deleteVertexArray(_),R.length=0,J=Te=ye=je=V=le=null}}})(r));let y=v&&!!un;v&&!y&&(()=>{let p=Cn?.poll();p&&(fr.levels&&i.levels!=="none"&&(tt=Vi(p.data)),fr.scope&&ri(p.data,p.width,p.height),(fr.levels||fr.scope)&&(Ke=!0))})(),Wr++;let M=Wr-Wa>=8,b=v&&_t!==-1/0?s-_t>1500&&M&&i.levels!=="none"?"later":null:"now",S=v&&yn!==-1/0?s-yn>160&&M&&i.scope!=="all"&&i.hover!=="none"?"later":null:"now";y||b!=="now"||(Xa(),_t=s),y||S!=="now"||(qa(),yn=s),r.bindTexture(r.TEXTURE_2D,z),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1);try{let p=ue,T=p.videoWidth||p.naturalWidth||p.width,P=p.videoHeight||p.naturalHeight||p.height;if(li===z&&si===T&&ci===P&&T&&P?r.texSubImage2D(r.TEXTURE_2D,0,0,0,r.RGBA,r.UNSIGNED_BYTE,ue):(r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,r.RGBA,r.UNSIGNED_BYTE,ue),li=z,si=T,ci=P),v?bn=!0:(r.generateMipmap(r.TEXTURE_2D),bn=!1),Ot=T*P*4*4/3,y){let R=!!b&&i.levels!=="none",W=!!S&&i.scope!=="all"&&i.hover!=="none";return(R||W)&&(bn&&(r.generateMipmap(r.TEXTURE_2D),bn=!1),R&&(un.measureLevels(z,T,P),Vr=!0),W&&(un.measureScope(z,T,P),dr=!0,Hn=!0),Wa=Wr,Ke=!0),b&&(_t=s),void(S&&(yn=s))}let re=b==="later",q=S==="later";!re&&!q||Cn?.pending||(Cn??(Cn=(function(R){let W=null,Z=null,J=null,Te=0,ye=0,je=0,V=!1,le=null,_=-1;return{get pending(){return!!J},request(ce,K,oe,De){if(J||V||!K||!oe)return!1;let we=io(K,oe,De);try{W??(W=R.createFramebuffer()),Z??(Z=R.createBuffer());let de=R.getParameter(R.FRAMEBUFFER_BINDING);if(R.bindFramebuffer(R.FRAMEBUFFER,W),R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,ce,we.level),le!==ce||_!==we.level){if(R.checkFramebufferStatus(R.FRAMEBUFFER)!==R.FRAMEBUFFER_COMPLETE)return R.bindFramebuffer(R.FRAMEBUFFER,de),V=!0,!1;le=ce,_=we.level}let qe=we.width*we.height*4;return R.bindBuffer(R.PIXEL_PACK_BUFFER,Z),qe!==Te&&(R.bufferData(R.PIXEL_PACK_BUFFER,qe,R.STREAM_READ),Te=qe),R.pixelStorei(R.PACK_ALIGNMENT,4),R.readPixels(0,0,we.width,we.height,R.RGBA,R.UNSIGNED_BYTE,0),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,null,0),R.bindFramebuffer(R.FRAMEBUFFER,de),J=R.fenceSync(R.SYNC_GPU_COMMANDS_COMPLETE,0),R.flush(),ye=we.width,je=we.height,!!J}catch{return V=!0,!1}},poll(){if(!J)return null;let ce=R.clientWaitSync(J,0,0);if(ce!==R.ALREADY_SIGNALED&&ce!==R.CONDITION_SATISFIED)return ce===R.WAIT_FAILED&&(R.deleteSync(J),J=null,V=!0),null;R.deleteSync(J),J=null;let K=new Uint8Array(ye*je*4);return R.bindBuffer(R.PIXEL_PACK_BUFFER,Z),R.getBufferSubData(R.PIXEL_PACK_BUFFER,0,K),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),{data:K,width:ye,height:je}},dispose(){J&&R.deleteSync(J),W&&R.deleteFramebuffer(W),Z&&R.deleteBuffer(Z),J=W=Z=null}}})(r)),bn&&(r.generateMipmap(r.TEXTURE_2D),bn=!1),Cn.request(z,T,P,128)?(fr={levels:re,scope:q},Wa=Wr,re&&(_t=s),q&&(yn=s)):(re&&(Xa(),_t=s),q&&(qa(),yn=s)))}catch(p){qn(p)}},ui=()=>{Cn=null,Mn=null,Ha="",Ue=!r.getExtension("EXT_color_buffer_float")&&!r.getExtension("EXT_color_buffer_half_float"),Xr(),Ee=g?x.vertexArray():r.createVertexArray(),g||(Ie=an(r.NEAREST)),z=an(r.LINEAR_MIPMAP_LINEAR),r.bindTexture(r.TEXTURE_2D,z),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,1,1,0,r.RGBA,r.UNSIGNED_BYTE,new Uint8Array([0,0,0,255])),r.generateMipmap(r.TEXTURE_2D),Pe=k=0,Ve=0,Pn(),Ga(),ue&&mr()};function Pn(){let s=e.clientWidth||e.clientHeight?{width:e.clientWidth,height:e.clientHeight}:e.getBoundingClientRect();Ct=!s.width||!s.height;let v=xl(i,s.width,s.height,Ae().scale),y=Math.max(1,Math.round(s.width*v)),M=Math.max(1,Math.round(s.height*v));if(y===Pe&&M===k&&v===se)return!1;let b=!Pe||Math.abs(y/M-Pe/k)>.01;return se=v,Pe=y,k=M,e.width=Pe,e.height=k,Ve!==se&&Oa(),(b||Pa()&&!Ze.length&&!Ye)&&Zo(),Ke=!0,!0}let hi=null,jr=new Float32Array(18),pr=[0,0,0],fi=[1,1,1],di=[0,0,0,0],on=Wi(1,1,1,1,"cover"),mi=null,pi=0,gi=0,vi=0,xi=0,yi=()=>{hi!==i&&(hi=i,pr=aa(i.ink),fi=aa(i.highlight==="auto"?"#ffffff":i.highlight),di=i.background==="transparent"?[0,0,0,0]:[...aa(i.background),1],jr.fill(0),i.ramp.forEach((le,_)=>jr.set(aa(le),3*_))),mi===i&&pi===Pe&&gi===k&&vi===ct&&xi===Lt||(mi=i,pi=Pe,gi=k,vi=ct,xi=Lt,on=Wi(Pe,k,ct||1,Lt||1,i.fit,i.focus)),g?x.begin(Pe,k):j.begin();let s=i.fluid,v=ue&&qt?Fe.height/k*qt*on.scale[1]:1,y=i.sample==="point"?0:Math.max(0,Math.log2(Math.max(1,v))-.5);bn&&ue&&(y>0||i.backdrop>0)&&(r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,z),r.generateMipmap(r.TEXTURE_2D),bn=!1);let M=(()=>{let[le,_]=Qo(),ce=Math.ceil(Pe/le-1e-4),K=Math.ceil(k/_-1e-4),oe=i.post.bloom>0;if(me&&me.columns===ce&&me.rows===K&&!!me.glow===oe)return me;Ca();let De=()=>{let vt=an(r.NEAREST);return r.texStorage2D(r.TEXTURE_2D,1,Ue?r.RGBA8:r.RGBA16F,ce,K),vt},we=De(),de=De(),qe=r.createFramebuffer();r.bindFramebuffer(r.FRAMEBUFFER,qe),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,we,0),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT1,r.TEXTURE_2D,de,0);let ot=null;return oe&&(ot=an(r.LINEAR_MIPMAP_LINEAR),r.texStorage2D(r.TEXTURE_2D,Math.floor(Math.log2(Math.max(ce,K)))+1,r.RGBA8,ce,K),r.bindFramebuffer(r.FRAMEBUFFER,qe),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT2,r.TEXTURE_2D,ot,0)),r.drawBuffers(ot?[r.COLOR_ATTACHMENT0,r.COLOR_ATTACHMENT1,r.COLOR_ATTACHMENT2]:[r.COLOR_ATTACHMENT0,r.COLOR_ATTACHMENT1]),me={ink:we,under:de,glow:ot,buffer:qe,columns:ce,rows:K}})(),b=He.locations,S=Se.locations,p=br(i),T=!Zt();r.bindFramebuffer(r.FRAMEBUFFER,M.buffer),r.viewport(0,0,M.columns,M.rows),r.useProgram(He.program),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,z),Ut(r,b.uSource,0),r.activeTexture(r.TEXTURE2),r.bindTexture(r.TEXTURE_2D,(Ye?ze?.velocity:Ze[ht])??z),Ut(r,b.uFluid,2),r.activeTexture(r.TEXTURE3),r.bindTexture(r.TEXTURE_2D,We??z),Ut(r,b.uTrailMap,3),r.activeTexture(r.TEXTURE6),r.bindTexture(r.TEXTURE_2D,(dr?un?.scope:Ln)??z),Ut(r,b.uScope,6);let P=Vr&&ue&&i.levels==="auto"?un?.levels??null:null;r.activeTexture(r.TEXTURE11),r.bindTexture(r.TEXTURE_2D,P??z),Ut(r,b.uLevelMap,11),Re(r,b.uLevelsFromMap,P?1:0),r.activeTexture(r.TEXTURE7),r.bindTexture(r.TEXTURE_2D,kt??z),Ut(r,b.uTapMap,7),Re(r,b.uTapOn,yt&&ue&&Yt?1:0),Re(r,b.uScopeMode,Hn&&i.scope!=="all"?i.scope==="subject"?1:2:0),Re(r,b.uFluidMode,Ye?1:0),Ut(r,b.uHoverMode,p==="fluid"?1:p==="lantern"?2:p==="trail"&&dt?3:p==="loupe"?4:p==="reveal"?5:0),Re(r,b.uTrailAmount,i.trail.strength),((le,_,ce,K,oe)=>{_&&Rn(_,Lr(ce,K,oe))&&le.uniform3f(_,ce,K,oe)})(r,b.uLight,pe.at?.[0]??-1,pe.at?.[1]??-1,Ge(p)?pe.strength:0),wr(r,b.uTrail,Xe),Re(r,b.uLightRadius,i.lantern.radius),Re(r,b.uLightGain,i.lantern.strength),Re(r,b.uClock,performance.now()/1e3),Re(r,b.uFlicker,T?1:0),Wt(r,b.uFluidTexel,1/Math.max(1,nt),1/Math.max(1,rt)),Wt(r,b.uResolution,Pe,k);let[re,q]=Qo();var R;Wt(r,b.uCell,re,q),Re(r,b.uCount,et),Re(r,b.uBlend,i.blend==="on"||et<=9&&(i.blend==="coarse"||i.blend==="auto"&&Yt)?1:0),En(r,b.uSourceMap,on.scale[0],on.scale[1],on.offset[0],on.offset[1]),Ut(r,b.uScene,ue?0:(R=i.scene,is[R]??3)),Ut(r,b.uMark,Kn.indexOf(i.mark)),Re(r,b.uOrder,i.glyphOrder==="text"?1:i.glyphOrder==="scatter"&&i.mark==="glyph"?2:0);let W=i.sample==="shape"&&!!ue&&i.mark==="glyph"&&i.glyphOrder!=="text"&&i.glyphOrder!=="scatter"&&Fe.height>=8;if(W&&(ai===i&&oi===Fe&&ii===zr||(ai=i,oi=Fe,ii=zr,za=`${Ba()}|${zr}`),Ha!==za||!Mn)){Ha=za;let le=zs(i);r.activeTexture(r.TEXTURE9),Mn??(Mn=an(r.NEAREST)),r.bindTexture(r.TEXTURE_2D,Mn),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texImage2D(r.TEXTURE_2D,0,r.R8,16,Math.max(1,le.length/16),0,r.RED,r.UNSIGNED_BYTE,le),r.pixelStorei(r.UNPACK_ALIGNMENT,4)}r.activeTexture(r.TEXTURE9),r.bindTexture(r.TEXTURE_2D,W&&Mn||z),Ut(r,b.uShapes,9),Re(r,b.uShapeOn,W?1:0),Re(r,b.uShapeLod,Math.max(0,Math.log2(Math.max(1,v/5))-.5)),Re(r,b.uShapeTone,20),Re(r,b.uShapeWindow,3),Re(r,b.uShapeGate,.15);let Z=i.glyphOrder==="text"&&i.textRepeat==="row"?(function(le){let _=kn(le),ce=[];for(let K=0;K<_.length&&ce.length<16;){if(!_[K].trim()){K++;continue}let oe=K;for(;K<_.length&&_[K].trim();)K++;ce.push(oe,K-oe)}return ce})(i.charset):[];It.fill(0),It.set(Z),((le,_,ce)=>{_&&Rn(_,ce)&&le.uniform2fv(_,ce)})(r,b.uWords,It),Re(r,b.uWordCount,Z.length/2),Re(r,b.uScale,i.scale);let J=i.clear;En(r,b.uClear,J?J.x:0,J?J.y:0,J?J.width:0,J?J.height:0),Re(r,b.uClearFeather,J?J.feather:.1),Re(r,b.uClearShape,J&&J.shape==="rect"?1:0),Re(r,b.uClearPointer,J?J.pointer??0:0),r.activeTexture(r.TEXTURE8),r.bindTexture(r.TEXTURE_2D,he??z),Ut(r,b.uClearMap,8);let Te=N&&!!c&&!!he;Re(r,b.uClearMapOn,Te?Math.min(1,Math.max(0,c.strength??.85)):0),Re(r,b.uClearBend,Te?.035*Math.min(1,Math.max(0,c.bend??.5)):0),Wt(r,b.uClearTexel,1/Math.max(1,D),1/Math.max(1,G));let ye=performance.now();ne.fill(0);for(let le=0;le<B.length;le++){let _=B[le],ce=4*le;ne[ce]=_.x,ne[ce+1]=_.y,ne[ce+2]=(ye-_.born)/1e3,ne[ce+3]=_.strength}var je;mo(r,b.uPulse,ne),wr(r,b.uInk,pr),wr(r,b.uRamp,jr),Re(r,b.uRampCount,i.color==="source"?0:i.ramp.length),wr(r,b.uHighlight,fi),Re(r,b.uHighlightAuto,i.highlight==="auto"?1:0),mo(r,b.uBackground,di),Re(r,b.uBrightness,i.brightness),Re(r,b.uContrast,i.contrast),Re(r,b.uGamma,i.gamma),Re(r,b.uInvert,i.invert?1:0),Re(r,b.uVignette,i.vignette),Re(r,b.uSourceColor,i.color==="source"?1:0),Re(r,b.uRefraction,s?s.refraction*(T?1:.25):0),Re(r,b.uGlow,s?s.glow:0),Re(r,b.uTime,Pt),Re(r,b.uDrift,T?i.drift:0),Re(r,b.uFluidOn,s&&p==="fluid"&&(Ze.length||Ye)?1:0),Re(r,b.uLod,y),Re(r,b.uSaturation,i.saturation),Re(r,b.uShade,i.shade),Re(r,b.uBackdrop,ue?i.backdrop:0),Wt(r,b.uLevels,ue&&i.levels==="auto"?tt[0]:0,ue&&i.levels==="auto"?tt[1]:1),f.length&&(je=He.locations,mo(r,je.uFx,(function(le,_=new Float32Array(32)){return _.fill(0),le.slice(0,4).forEach((ce,K)=>{go(ce).forEach((oe,De)=>{_[8*K+De]=ce.params[oe]})}),_})(f,C.data)),En(r,je.uFxPointer,C.at[0],C.at[1],C.presence,Zt()?0:1),Re(r,je.uFxTime,Pt)),r.bindVertexArray(Ee),r.drawArrays(r.TRIANGLES,0,3),M.glow&&(r.activeTexture(r.TEXTURE10),r.bindTexture(r.TEXTURE_2D,M.glow),r.generateMipmap(r.TEXTURE_2D)),r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,Pe,k),r.useProgram(Se.program),r.activeTexture(r.TEXTURE1),r.bindTexture(r.TEXTURE_2D,Ie),Ut(r,S.uAtlas,1),r.activeTexture(r.TEXTURE4),r.bindTexture(r.TEXTURE_2D,M.ink),Ut(r,S.uCells,4),r.activeTexture(r.TEXTURE5),r.bindTexture(r.TEXTURE_2D,M.under),Ut(r,S.uUnder,5),Wt(r,S.uResolution,Pe,k),Wt(r,S.uCell,Fe.width,Fe.height),Wt(r,S.uPitch,re,q),Re(r,S.uColumns,Fe.columns),Re(r,S.uDotScale,i.dotScale),Wt(r,S.uDir,Math.cos(i.markAngle*Math.PI/180),Math.sin(i.markAngle*Math.PI/180)),Ut(r,S.uMark,Kn.indexOf(i.mark)),En(r,S.uLine,i.linePitch,i.lineWeight,i.sparkle,0),En(r,S.uInlay,i.accents,i.shuffle,Math.floor(7*Pt),Ro(i.charset).length),Re(r,S.uSourceColor,i.color==="source"?1:0),wr(r,S.uRamp,jr),Re(r,S.uRampCount,i.color==="source"?0:i.ramp.length),En(r,S.uFade,pr[0],pr[1],pr[2],i.mark==="inlay"||i.glyphOrder!=="tone"&&i.mark==="glyph"?1:0);let V=i.post;r.activeTexture(r.TEXTURE10),r.bindTexture(r.TEXTURE_2D,M.glow??z),Ut(r,S.uGlow,10),En(r,S.uPost,M.glow?V.bloom:0,V.bloomRadius,V.scanlines,V.grain),En(r,S.uPost2,V.chroma,V.curvature,Pt,2),r.drawArrays(r.TRIANGLES,0,3),g&&x.present(d,Pe,k)},Va=typeof document<"u"&&document.hidden,Mi=()=>!Tt&&!gt&&!Ht&&!Ct&&(Jt||Sn)&&!Va;function ja(s){L.forEach(y=>y()),f=s.slice(0,4);let v=()=>{Ke=!0,lt()};L=f.map(y=>y.subscribe(v)),f.length||(C.target=null,C.presence=0)}ja(f);let $r=s=>{if(pt=!1,!Mi())return;let v=performance.now(),y=(s-At)/1e3,M=Math.min(1/30,Math.max(1/480,y));At=s,ee=.9*ee+.1*Math.min(y,.25),Q=ee>1/24?Q+1:0;try{Ae().overloaded&&F<2&&Q>10&&(F=2),Q>45&&F<2&&Ae().atMinimum&&(Q=0,F++,F===1&&se>1?(i={...i,maxPixelRatio:1},Pn()):F=2);let b=_a(),S=!ft&&(!(F>=2)||ue instanceof HTMLVideoElement)&&(!(!(ue instanceof HTMLVideoElement)||ue.paused||ue.ended)||!Zt()&&(!ue&&i.scene!=="none"||i.drift>0||i.post.grain>0||f.some(P=>P.animate)));S&&(Pt+=M*i.speed),!X||!ue||ue instanceof HTMLVideoElement||ft||(mr(),Ke=!0),ue instanceof HTMLVideoElement&&ue.readyState>=2&&Qe&&(Qe=!("requestVideoFrameCallback"in ue),mr(),xt++,Ke=!0);let p=br(i),T=p==="fluid"&&(ie!==null||s<sr);if(T?((P,re)=>{let q=i.fluid;if(!q||!Ce.length&&!Ye||(Ye?!ze?.ready():!U||!Nr(U)))return;let R=Pe/k,W=ie;if(ie=null,Ye&&ze){let ye=5200*q.force*(Zt()?.35:1);return W&&(sr=re+1e3*Math.min(9,6/Math.max(.3,q.dissipation))),void ze.step(W?{from:W.from,to:W.to,force:[(W.to[0]-W.from[0])*ye,(W.to[1]-W.from[1])*ye]}:null,{dt:Math.min(P,1/60),radius:1.1*q.radius,curl:q.curl,dissipation:q.dissipation,aspect:R})}let Z=0,J=0;if(W){let ye=(Zt()?1:3)*q.force;Z=(W.to[0]-W.from[0])*R*ye*4,J=(W.to[1]-W.from[1])*ye*4,sr=re+7/Math.min(q.dissipation,1.1*q.dissipation)*1e3}let Te=U.locations;r.bindFramebuffer(r.FRAMEBUFFER,Ce[1-ht]),r.viewport(0,0,nt,rt),r.useProgram(U.program),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,Ze[ht]),Ut(r,Te.uPrevious,0),Wt(r,Te.uSize,nt,rt),Re(r,Te.uAspect,R),Re(r,Te.uDt,P),Re(r,Te.uDecay,q.dissipation),Re(r,Te.uEnergyDecay,1.1*q.dissipation),Re(r,Te.uRadius,q.radius),Re(r,Te.uSplat,W?1:0),Wt(r,Te.uFrom,W?.from[0]??0,W?.from[1]??0),Wt(r,Te.uTo,W?.to[0]??0,W?.to[1]??0),Wt(r,Te.uForce,Z,J),r.drawArrays(r.TRIANGLES,0,3),ht=1-ht})(M,s):ie=null,Ge(p)&&(T=((P,re)=>{let q=i.lantern,R=pe.target;if(R){let Z=pe.at;if(Z)if(Zt())Z[0]=R[0],Z[1]=R[1];else{let ye=1-Math.exp(-q.follow*P);Z[0]+=(R[0]-Z[0])*ye,Z[1]+=(R[1]-Z[1])*ye}else pe.at=[R[0],R[1]];let J=pe.at,Te=pe.trail[pe.trail.length-1];q.trail>0&&(!Te||re-Te.born>28&&Math.hypot(J[0]-Te.x,J[1]-Te.y)>.004)&&(pe.trail.push({x:J[0],y:J[1],born:re}),pe.trail.length>12&&pe.trail.shift())}pe.strength+=((R?1:0)-pe.strength)*(1-Math.exp(-P*(R?9:5)));let W=pe.trail;for(let Z=W.length-1;Z>=0;Z--)q.trail>0&&re-W[Z].born<4e3*q.trail||W.splice(Z,1);Xe.fill(0);for(let Z=0;Z<W.length;Z++){let J=W[Z];Xe[3*Z]=J.x,Xe[3*Z+1]=J.y,Xe[3*Z+2]=.55*Math.exp(-(re-J.born)/1e3/Math.max(.01,q.trail))}return pe.strength>.003||W.length>0})(M,s)||T),p==="trail"){let P=!!Ne?.active;T=(re=>{let q=$();return!(!q||!q.active||(q.step(re),r.bindTexture(r.TEXTURE_2D,We),r.texSubImage2D(r.TEXTURE_2D,0,0,0,q.width,q.height,r.RGBA,r.UNSIGNED_BYTE,q.pixels),dt=!0,0))})(M)||T,P&&!Ne?.active&&(Ke=!0)}if(($e?.live||yt)&&(T=lr(M)||T,yt||(Ke=!0)),f.length&&(function(P){let re=C.target&&!ft?1:0,q=!1;if(C.target){C.presence===0&&(C.at=[...C.target]);let R=1-Math.exp(-P/.035),W=C.target[0]-C.at[0],Z=C.target[1]-C.at[1];Math.abs(W)+Math.abs(Z)>1e-4&&(C.at=[C.at[0]+W*R,C.at[1]+Z*R],q=!0)}if(C.presence!==re){let R=P/.15;C.presence=re>C.presence?Math.min(re,C.presence+R):Math.max(re,C.presence-R),q=!0}return q})(M)&&(T=!0),B.length){for(let P=B.length-1;P>=0;P--)s-B[P].born>=2400&&B.splice(P,1);T=!0,B.length||(Ke=!0)}c&&be(),b&&(T||Ke||S&&s-Et>=Qt*rl())&&(yi(),Et=s,Ke=!1,!Sn||Kt&&!ue||(Sn=!1,Fn())),(S||T||ie||!b||X&&ue&&!ft)&&(pt=!0,Rr($r)),j&&!gt&&j.end(s,performance.now()-v)}catch(b){Ht=!0,qn(b)}};function lt(){!pt&&Mi()&&(At=performance.now(),pt=!0,Rr($r))}let $a=(s,v)=>{let y=e.getBoundingClientRect();if(!y.width||!y.height)return null;let M=(s-y.left)/y.width,b=(v-y.top)/y.height;return M<-.05||M>1.05||b<-.05||b>1.05?null:[M,1-b]},Ya=s=>{f.length&&!ft&&(C.target=s?[s[0],1-s[1]]:null,lt());let v=br(i);if(v==="none"||ft)return te=null,void(pe.target=null);if(Ge(v))return pe.target=s?[s[0],1-s[1]]:null,te=null,void lt();if(v==="trail"){let y=$();return y?(s?y.move(s[0],1-s[1],i.trail.radius,performance.now()):y.leave(),te=null,void lt()):void 0}s?(te&&(ie=ie?{from:ie.from,to:s}:{from:te,to:s}),te=s,lt()):te=null},bi=n.interactionTarget??window,wi={target:bi,move:s=>{s.type==="pointerdown"&&(function(y){if(i.tap==="none"||!ue||!Yt||ft||Tt||Zt()||y.button!==0||typeof Element<"u"&&y.target instanceof Element&&y.target.closest("button, a, input, select, summary, textarea, label"))return;let M=$a(y.clientX,y.clientY);!M||M[0]<0||M[0]>1||M[1]<0||M[1]>1||(i.tap==="surface"?Xn(M[0],1-M[1],1):(B=[...B,{x:M[0],y:1-M[1],born:performance.now(),strength:1}].slice(-4),lt()))})(s);let v=$a(s.clientX,s.clientY);bi===window&&(wi.inside=!!v),Ya(v)},leave:()=>{te=null,Ne?.leave(),C.target&&(C.target=null,lt()),pe.target&&(pe.target=null,lt())},near:()=>Jt},Dn=[ol(wi)],Ka=()=>{let s=Pn();xe(),c&&(ae=!0,Ke=!0),(s||Ke)&&lt()},Qa=l?la(l.element,Ka):()=>{};Dn.push(la(e,Ka),()=>Qa()),Dn.push(cl(e,"25% 0px",s=>{Jt=s.isIntersecting,Jt&&(Ke=!0,lt())})),Dn.push(Eo(()=>{Va=document.hidden,Va||(Ke=!0,lt())})),Dn.push(To(()=>{Or=!!cr?.matches,Ke=!0,lt()})),Dn.push(Zn(wo,s=>{let v=s.fontfaces??[],y=i.font.split(",").map(ni);v.some(M=>y.includes(ni(M.family)))&&Ga()})),Be(),Dn.push(()=>{c=null,Be()});let Ja=s=>{s?.preventDefault(),gt=!0,g||H(),pt&&Ar($r),pt=!1},Za=()=>{gt=!1,g?r=x.gl:H(),j?.reset(),st.length=0,it=null,I=null,He=Se=U=null,me=null,Ze=[],Ce=[],ze=null,Ye=!1,We=null,Ne=null,dt=!1,Ln=null,Hn=!1,kt=null,$e=null,yt=!1,(s=>{lo.delete(s)})(r),un=void 0,Vr=dr=!1,he=null,N=!1,D=G=0,ae=!0;try{ui(),Ke=!0,lt()}catch(s){qn(s)}},Ei={lost:()=>Ja(),restored:Za,rescale:()=>{Pn()&&lt()},size:()=>[Pe,k],bytes:()=>{let s=Ue?4:8;return Pe*k*4+Ot+(me?me.columns*me.rows*(2*s+(me.glow?16/3:0)):0)+nt*rt*s*(Ye?6:Ze.length)+(Ne?Ne.width*Ne.height*4:0)}};g?x.join(Ei):(e.addEventListener("webglcontextlost",Ja),e.addEventListener("webglcontextrestored",Za));let eo=()=>{Xt&&(Xt.pause(),Xt.removeAttribute("src"),Xt.load(),Xt=null),mt&&ue instanceof HTMLVideoElement&&"cancelVideoFrameCallback"in ue&&ue.cancelVideoFrameCallback(mt),mt=0},to=()=>{ut?.close(),ut=null},Zl=async s=>{let v=await createImageBitmap(s,{premultiplyAlpha:"none"}),y=[v.width,v.height],M=(function(b,S,p,T,P,re,q=8){if(!(p>=16&&T>=16&&b>0&&S>0&&P>0))return 1;let R=q/P/(re==="cover"?Math.min(b/p,S/T):Math.max(b/p,S/T));return R>.5?1:2**-Math.floor(Math.log2(1/R))})(v.width,v.height,Pe,k,Fe.height,i.fit);if(M===1)return{element:v,owned:!0,natural:y};try{return{element:await createImageBitmap(v,{resizeWidth:Math.max(1,Math.round(v.width*M)),resizeHeight:Math.max(1,Math.round(v.height*M)),resizeQuality:"medium",premultiplyAlpha:"none"}),owned:!0,natural:y}}finally{v.close()}},no=s=>new Promise((v,y)=>{let M=new Image;M.crossOrigin="anonymous",M.decoding="async",M.onload=()=>v({element:M,owned:!1}),M.onerror=()=>y(new Error("The glyph field could not load this image.")),M.src=s}),Ti=(s,v,y)=>{let{element:M,owned:b}=s;if(Tt||y!==Kt)return void(b&&M instanceof HTMLVideoElement?(M.pause(),M.removeAttribute("src"),M.load()):b&&M.close());M!==ue&&(eo(),to()),Xt=b&&M instanceof HTMLVideoElement?M:null,!b||M instanceof HTMLVideoElement||(ut=M);let S=M!==ue;ue=M,Yt=typeof v=="string"||v instanceof HTMLImageElement||v instanceof HTMLVideoElement,qt=M instanceof HTMLVideoElement?M.videoHeight:M instanceof HTMLImageElement?M.naturalHeight:M.height,ct=s.natural?.[0]??(M instanceof HTMLVideoElement?M.videoWidth:M instanceof HTMLImageElement?M.naturalWidth:M.width),Lt=s.natural?.[1]??qt,Qe=!0,S&&(_t=yn=-1/0),M instanceof HTMLVideoElement&&S&&(p=>{let T=p;if(!T.requestVideoFrameCallback)return;let P=()=>{Tt||ue!==p||(Qe=!0,lt(),mt=T.requestVideoFrameCallback(P))};mt=T.requestVideoFrameCallback(P)})(M),gt||mr(),Ke=!0,lt()},ki=(s,v)=>{Sn&&s===Kt&&(Sn=!1,Fn()),qn(v)},ro=s=>{let v=++Kt;if(!s)return eo(),to(),ue=null,ct=Lt=qt=Ot=0,Yt=!1,Ke=!0,lt(),Promise.resolve();if((y=>!(typeof y=="string"||y instanceof HTMLImageElement&&!y.complete||y instanceof HTMLVideoElement&&y.readyState<2))(s)){try{Ti({element:s,owned:!1},s,v)}catch(y){ki(v,y)}return Promise.resolve()}return(async y=>{if(typeof y!="string")return y instanceof HTMLImageElement&&!y.complete?y.decode().then(()=>({element:y,owned:!1})):y instanceof HTMLVideoElement&&y.readyState<2?new Promise((S,p)=>{y.addEventListener("loadeddata",()=>S({element:y,owned:!1}),{once:!0}),y.addEventListener("error",()=>p(new Error("The glyph field could not load this video.")),{once:!0})}):{element:y,owned:!1};if(Gs.test(y))return new Promise((S,p)=>{let T=document.createElement("video");T.crossOrigin="anonymous",T.muted=!0,T.loop=!0,T.playsInline=!0,T.preload="auto",T.addEventListener("loadeddata",()=>{T.play().catch(()=>{}),S({element:T,owned:!0})},{once:!0}),T.addEventListener("error",()=>p(new Error("The glyph field could not load this video.")),{once:!0}),T.src=y});if(typeof createImageBitmap!="function"||typeof fetch!="function")return no(y);let M;try{M=await(await fetch(y).then(S=>{if(!S.ok)throw new Error("The glyph field could not load this image.");return S})).blob()}catch(S){if(S instanceof Error&&S.message.startsWith("The glyph field"))throw S;return no(y)}if(!/svg/i.test(M.type))try{return await Zl(M)}catch{}let b=URL.createObjectURL(M);try{return await no(b)}finally{URL.revokeObjectURL(b)}})(s).then(y=>Ti(y,s,v),y=>ki(v,y))};ui(),xe();let Ri=n.source??null;return Ri?(Kt=1,ro(Ri)):lt(),{canvas:e,ready:Jl,get settings(){return i},update(s){let v=i,{element:y,rest:M}=a(s);if("clear"in s&&l?.element!==y?.element?(Qa(),l=y,Qa=y?la(y.element,Ka):()=>{}):"clear"in s&&(l=y),"clear"in s){let p=o(s.clear)?s.clear:null;p!==c&&(c=p,ae=!0,Ke=!0,Be(),lt())}i=Sr(y?{...M,clear:i.clear}:M,i),xe(),s.label&&e.setAttribute("aria-label",s.label),i.maxPixelRatio!==v.maxPixelRatio&&Pn(),i.charset===v.charset&&i.cellSize===v.cellSize&&i.cellAspect===v.cellAspect&&i.font===v.font&&i.fontWeight===v.fontWeight&&i.glyphScale===v.glyphScale||(Oa(),Ga()),i.levels!==v.levels&&Xa(),i.scope===v.scope||gt||(qa(),yn=performance.now());var b,S;((!!v.fluid&&br(v)==="fluid")!==Pa()||i.fluid&&v.fluid&&i.fluid.resolution!==v.fluid.resolution)&&Zo(),"source"in s&&ro(s.source??null),"live"in s&&(X=!!s.live),"effects"in s&&(b=s.effects??[],S=f,b.length!==S.length||!b.every((p,T)=>p===S[T]))?(ja(s.effects??[]),gt||Xr()):i.mark===v.mark&&Ua(i)===hr||gt||(Se&&!g&&r.deleteProgram(Se.program),Gr=Kn.indexOf(i.mark),hr=Ua(i),Se=ur(vo(Gr,hr))),Ke=!0,lt()},setSource:ro,pointer(s,v=0){if(s===null)return void Ya(null);let y=e.getBoundingClientRect();Ya($a(y.left+s,y.top+v))},redraw(){if(!(Tt||gt||Ht)&&Pe)try{_a(!(Sn&&(g?x.canCompileInParallel:Je)))&&(!X||!ue||ue instanceof HTMLVideoElement||mr(),yi(),Sn||(Ke=!1))}catch(s){Ht=!0,qn(s)}},pulse(s={}){if(Tt||Zt())return;let v=e.getBoundingClientRect();if(!v.width||!v.height)return;let y=s.x??v.width/2,M=s.y??v.height/2;if(s.element){let S=s.element.getBoundingClientRect();y=S.left+S.width/2-v.left,M=S.top+S.height/2-v.top}let b=Math.max(0,Math.min(2,s.strength??1));i.tap==="surface"&&ue&&Yt?Xn(y/v.width,M/v.height,b):(B=[...B,{x:y/v.width,y:M/v.height,born:performance.now(),strength:b}].slice(-4),lt())},play(){ft=!1,ue instanceof HTMLVideoElement&&ue.play().catch(()=>{}),Ke=!0,lt()},pause(){ft=!0,ue instanceof HTMLVideoElement&&ue.pause()},resize(){Pn()&&lt()},destroy(){if(!Tt){if(Tt=!0,g||po--,pt&&Ar($r),pt=!1,Dn.forEach(s=>s()),L.forEach(s=>s()),g?x.leave(Ei):(e.removeEventListener("webglcontextlost",Ja),e.removeEventListener("webglcontextrestored",Za)),eo(),to(),ue=null,!gt)if(Da(),Ca(),r.deleteTexture(z),We&&r.deleteTexture(We),Ln&&r.deleteTexture(Ln),Cn?.dispose(),un?.dispose(),Mn&&r.deleteTexture(Mn),he&&r.deleteTexture(he),g)x.releaseAtlas(I,Ia),ze?.release();else{r.deleteTexture(Ie);for(let s of[He,Se,U])s&&r.deleteProgram(s.program);ze?.dispose(),st.forEach(s=>r.deleteShader(s)),Ee&&r.deleteVertexArray(Ee),A&&r.getExtension("WEBGL_lose_context")?.loseContext()}I=null}}}}function Vs(){if(Er!==void 0)return Er;try{let e=typeof OffscreenCanvas=="function"?new OffscreenCanvas(1,1).getContext("webgl2"):null;Er=typeof Worker=="function"&&typeof HTMLCanvasElement=="function"&&"transferControlToOffscreen"in HTMLCanvasElement.prototype&&typeof createImageBitmap=="function"&&typeof URL.createObjectURL=="function"&&!!e,e?.getExtension("WEBGL_lose_context")?.loseContext()}catch{Er=!1}return Er}function Qi(e){let n=e.clear,t=typeof HTMLElement=="function"&&(n instanceof HTMLElement||!!n&&typeof n=="object"&&n.element instanceof HTMLElement),a=!!n&&typeof n=="object"&&typeof n.rects=="function",o=e.interactionTarget;return!(e.effects?.length||t||a||o!=null&&o!==window)}function js(e,n){if(!Vs()||!Qi(n))return null;let t={...n},a=Sr(ia(t)),o=null,l="",c=!1,i=!1,u=null,m=[],h=(k,se=[])=>{if(u||c)for(let Ve of se)Ve.close?.();else o&&i?o.postMessage(k,se):m.push({message:k,transfer:se})},w,E,x=new Promise((k,se)=>{w=k,E=se});x.catch(()=>{});let d=k=>{t.onError?t.onError(k):typeof console<"u"&&console.error(k)};e.setAttribute("role","img"),e.setAttribute("aria-label",t.label??"ASCII artwork"),e.dataset.renderer="glyph-field";let g=()=>{let k=e.getBoundingClientRect();return[e.clientWidth||k.width,e.clientHeight||k.height,k.left,k.top]},O=!0,r=()=>({reducedMotion:typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches,darkScheme:typeof matchMedia=="function"&&matchMedia("(prefers-color-scheme: dark)").matches}),H=!1,fe=()=>{H||(H=!0,requestAnimationFrame(()=>{H=!1,h({type:"box",box:g()})}))},A=[la(e,fe),cl(e,"25% 0px",k=>{O=k.isIntersecting,h({type:"visible",value:O})}),Eo(()=>h({type:"hidden",value:document.hidden})),To(()=>h({type:"media",...r()})),fa(()=>h({type:"media",...r()}))],j=()=>fe(),Ae=k=>h({type:"pointer",event:k.type,clientX:k.clientX,clientY:k.clientY,pointerType:k.pointerType,buttons:k.buttons}),Ue=()=>h({type:"pointer",event:"pointerleave",clientX:0,clientY:0});addEventListener("scroll",j,{passive:!0,capture:!0}),addEventListener("resize",j,{passive:!0}),addEventListener("pointermove",Ae,{passive:!0,capture:!0}),addEventListener("pointerdown",Ae,{passive:!0,capture:!0}),document.addEventListener("pointerleave",Ue),A.push(()=>{removeEventListener("scroll",j,{capture:!0}),removeEventListener("resize",j),removeEventListener("pointermove",Ae,{capture:!0}),removeEventListener("pointerdown",Ae,{capture:!0}),document.removeEventListener("pointerleave",Ue)});let Je,Ie=null,z=0,He=!1,Se=!1,U=0,I=async(k,se,Ve)=>{let Fe=await k;Ve!==z||c?Fe.close():(se&&i&&!u&&(Se=!0,U=performance.now()),h({type:"frame",frame:Fe,streaming:se},[Fe]))},me=(k,se)=>{if(He||se!==z||Se&&performance.now()-U<500||k instanceof HTMLVideoElement&&k.readyState<2)return;let Ve;He=!0;try{Ve=k instanceof HTMLVideoElement&&typeof VideoFrame=="function"?new VideoFrame(k):createImageBitmap(k)}catch{return void(He=!1)}I(Ve,!0,se).finally(()=>{He=!1})},Ze=()=>{Ie?.(),Ie=null},Ce=(k,se)=>{let Ve=0,Fe=!1,et=()=>{Fe||(me(k,se),nt())},nt=()=>{Ve="requestVideoFrameCallback"in k?k.requestVideoFrameCallback(et):requestAnimationFrame(et)};nt(),Ie=()=>{Fe=!0,"cancelVideoFrameCallback"in k?k.cancelVideoFrameCallback(Ve):cancelAnimationFrame(Ve)}},ze=null,Ye=()=>{ze&&(ze.pause(),ze.removeAttribute("src"),ze.load(),ze=null)},Ee=null,it=async k=>{if(u)return u.setSource(k);let se=++z;if(Ze(),Ye(),Ee=null,!k)return Je=void 0,void h({type:"url",url:null});if(typeof k=="string"&&!Ws.test(k))return Je=new URL(k,document.baseURI).href,void h({type:"url",url:Je});if(Je=void 0,typeof k=="string"){let Ve=document.createElement("video");return Object.assign(Ve,{crossOrigin:"anonymous",muted:!0,loop:!0,playsInline:!0,preload:"auto"}),await new Promise((Fe,et)=>{Ve.addEventListener("loadeddata",()=>Fe(),{once:!0}),Ve.addEventListener("error",()=>et(new Error("The glyph field could not load this video.")),{once:!0}),Ve.src=k}).catch(Fe=>{d(Fe)}),se!==z?(Ve.removeAttribute("src"),void Ve.load()):(ze=Ve,Ve.play().catch(()=>{}),void Ce(Ve,se))}if(k instanceof HTMLVideoElement)Ce(k,se);else if(k instanceof HTMLCanvasElement)t.live?(Ee=k,((Ve,Fe)=>{let et=0,nt=()=>{et=requestAnimationFrame(nt),O&&!document.hidden&&me(Ve,Fe)};et=requestAnimationFrame(nt),Ie=()=>cancelAnimationFrame(et)})(k,se)):await I(createImageBitmap(k),!1,se);else if(k instanceof HTMLImageElement){try{await k.decode()}catch{}await I(createImageBitmap(k),!1,se)}else await I(createImageBitmap(k),!1,se)},st=()=>{if(!c&&!u){for(let{transfer:k}of m)for(let se of k)se.close?.();m.length=0;try{u=bl(e,{...t,worker:!1}),u.ready.then(w,E)}catch(k){E(k),d(k)}}};(Ki??(Ki=Promise.resolve().then(()=>(Li(),Si)).then(({default:k})=>k||null,()=>null))).then(k=>{if(c)return;if(!k)return void st();try{l=URL.createObjectURL(new Blob([k],{type:"text/javascript"})),o=new Worker(l)}catch{return void st()}let se=o,Ve=setTimeout(()=>{i||(se.terminate(),o=null,st())},1e4);se.onerror=Fe=>{Fe.preventDefault(),i?d(new Error("The glyph field worker stopped.")):(clearTimeout(Ve),se.terminate(),o=null,st())},se.onmessage=({data:Fe})=>{if(Fe.type==="loaded"){if(clearTimeout(Ve),c)return;let et;try{et=e.transferControlToOffscreen()}catch{return se.terminate(),o=null,void st()}i=!0,se.postMessage({type:"init",canvas:et,options:ia(t),ratio:globalThis.devicePixelRatio||1,box:g(),hidden:document.hidden,visible:O,...r(),streaming:!!Ee||!!Ie,url:Je},[et]);for(let{message:nt,transfer:rt}of m.splice(0))se.postMessage(nt,rt)}else Fe.type==="took"?Se=!1:Fe.type==="ready"?w():Fe.type==="error"?d(new Error(String(Fe.message))):Fe.type!=="atlas"&&Fe.type!=="shapes"||(async et=>{let nt=document.fonts,rt=et.settings;try{await nt?.load(`${rt.fontWeight} 16px ${rt.font}`,rt.charset)}catch{}if(!c&&!u)if(et.type==="atlas"&&et.layout){let{image:ht}=da(rt,et.layout,!1),ue=await createImageBitmap(ht);ht.width=ht.height=1,h({type:"atlas",key:et.key,image:ue},[ue])}else{let ht=yl(rt);h({type:"shapes",key:et.key,data:ht},[ht.buffer])}})(Fe)}}),t.source!=null&&it(t.source);let Pe=(k,...se)=>{u?u[k](...se):h({type:"call",method:k,args:se})};return{canvas:e,ready:x,get settings(){return u?u.settings:a},update(k){if(u)return void u.update(k);Qi({...t,...k})||d(new Error("This change needs the page (effects, an element clear zone or another interaction target); the field in a worker leaves it out.")),t={...t,...k},a=Sr(ia(t));let se=ia(k);h({type:"update",options:se}),"source"in k?it(k.source??null):"live"in k&&Ee===null&&t.live&&it(t.source??null)},setSource:k=>(t={...t,source:k},it(k)),pointer(k,se){Pe("pointer",k,se)},redraw(){Ee&&(He=!1,Se=!1,me(Ee,z)),Pe("redraw")},pulse(k={}){let{element:se,...Ve}=k;if(se){let Fe=se.getBoundingClientRect(),et=e.getBoundingClientRect();Pe("pulse",{...Ve,x:Fe.left+Fe.width/2-et.left,y:Fe.top+Fe.height/2-et.top})}else Pe("pulse",Ve)},play(){Pe("play")},pause(){Pe("pause")},resize(){u?u.resize():h({type:"box",box:g()})},destroy(){if(c)return;u&&u.destroy(),h({type:"destroy"}),c=!0,z++,Ze(),Ye(),A.forEach(se=>se());let k=o;k&&setTimeout(()=>k.terminate(),1e3),l&&URL.revokeObjectURL(l)}}}function wl(e,n={}){if(n.worker){let t=js(e,n);if(t)return t}return bl(e,n)}function $s(e={}){return ha({name:"hover-gravity",params:{radius:e.radius??.16,strength:e.strength??1},displace:`
      vec2 away = (uv - pointer) * vec2(aspect, 1.);
      float r = length(away) + 1e-4, R = params.radius;
      // Light passing the well is pulled in, so each cell shows what lies nearer the pointer.
      at -= (away / r) / vec2(aspect, 1.) * R * .55 * params.strength * pointerOn * (R * R) / (r * r + R * R * .3);
    `,shade:`
      float r = length((uv - pointer) * vec2(aspect, 1.)), R = params.radius;
      float core = (1. - smoothstep(R * .3, R * .42, r)) * pointerOn;
      float rim = exp(-pow((r - R * .47) / (R * .085), 2.)) * pointerOn * params.strength;
      tone = max(tone * (1. - core), rim * .9);
    `})}function Ys(e={}){return ha({name:"hover-ripple",params:{radius:e.radius??.28,strength:e.strength??.7,speed:e.speed??5},animate:!0,displace:`
      vec2 away = (uv - pointer) * vec2(aspect, 1.);
      float r = length(away) + 1e-4;
      float wave = sin(r * 52. - time * params.speed) * exp(-r / params.radius * 2.2) * pointerOn * motion;
      at += (away / r) / vec2(aspect, 1.) * wave * .012 * params.strength;
    `,shade:`
      float r = length((uv - pointer) * vec2(aspect, 1.));
      float wave = sin(r * 52. - time * params.speed) * exp(-r / params.radius * 2.2) * pointerOn;
      tone = clamp(tone + wave * .45 * params.strength, 0., 1.);
    `})}function Ks(e={}){return ha({name:"hover-scatter",params:{radius:e.radius??.2,strength:e.strength??1,steps:e.steps??5},animate:!0,shade:`
      float r = length((uv - pointer) * vec2(aspect, 1.));
      float k = smoothstep(params.radius, 0., r) * pointerOn * params.strength;
      float roll = hash(cell + floor(time * 14.) * motion);
      glyph += floor((roll - .5) * 2. * params.steps * k + .5);
      tone = clamp(tone + k * (.18 + .3 * roll), 0., 1.);
    `})}var rs,as,go,is,Ji,Zi,ls,_i,An,ss,cs,us,hs,fs,ds,ms,ps,el,gs,vs,lo,Qn,Ci,Tn,xo,Pi,ca,tl,Jn,nl,Yn,kr,Tr,Kr,Di,rl,Ui,Ii,Fr,yo,Mo,bo,wo,so,Bi,Qr,Jr,vr,Oi,ys,Ms,bs,Ni,ws,Zn,Eo,To,fa,xr,jn,co,il,ll,sl,Xi,Es,Zr,hl,Ts,mn,qi,fl,dl,ml,ks,pl,Rs,uo,yr,Vt,ve,As,ea,$n,Ss,ra,Ls,Kn,_s,Cs,Ps,Ds,dn,Us,Le,sa,zi,Mr,Bs,Os,br,Un,Gs,ji,$i,qs,Lr,Re,Ut,Wt,En,wr,mo,po,oa,Ao,vl,Hs,zs,Yi,Er,Ws,Ki,ia,El,pa=wn(()=>{rs=/^[A-Za-z_][A-Za-z0-9_]*$/,as=new Set(["in","out","inout","uniform","float","int","bool","vec2","vec3","vec4","if","else","for","while","return","struct","const","discard","break","continue","true","false","void","main","mat2","mat3","mat4","highp","mediump","lowp","precision","sampler2D","layout","switch","case","default","do"]);go=e=>Object.keys(e.params);is={none:3,flow:1,orb:2,drift:4,swell:5,caustics:6,contour:7,aurora:8,ripple:9,halo:10,interference:11,mesh:12,cascade:13,constellation:14},Ji=e=>e?`
const float VSCALE=6.;
vec4 decodeFluid(vec4 t){return vec4((t.xy*2.-1.)*VSCALE,t.z,t.w);}
vec4 encodeFluid(vec4 v){return vec4(clamp(v.xy/VSCALE*.5+.5,0.,1.),clamp(v.z,0.,1.),1.);}`:`
vec4 decodeFluid(vec4 t){return t;}
vec4 encodeFluid(vec4 v){return vec4(v.xyz,1.);}`,Zi=(e,n=[])=>{let t=(c=>`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uSource, uFluid;
uniform vec2 uResolution, uCell;
uniform float uCount, uBlend;
const float BAYER[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
uniform vec3 uRamp[6];
uniform float uRampCount;
// The gradient map: the tone run through the ramp's stops, evenly spaced, faintest first.
vec3 rampAt(float t){
  float x=clamp(t,0.,1.)*(uRampCount-1.);
  int i=int(min(floor(x),uRampCount-2.));
  vec3 a=uRamp[0],b=uRamp[1];
  for(int k=1;k<5;k++)if(k==i){a=uRamp[k];b=uRamp[k+1];}
  return mix(a,b,clamp(x-float(i),0.,1.));
}
uniform vec4 uSourceMap;
uniform int uScene;
uniform vec3 uInk, uHighlight;
uniform vec4 uBackground;
uniform float uBrightness, uContrast, uGamma, uInvert, uVignette, uSourceColor;
uniform float uRefraction, uGlow, uTime, uDrift, uFluidOn, uLod, uSaturation, uBackdrop, uShade, uHighlightAuto, uFluidMode;
uniform vec2 uFluidTexel;
uniform int uHoverMode;
uniform vec3 uLight;
uniform vec3 uTrail[12];
uniform float uLightRadius, uLightGain, uClock, uFlicker, uTrailAmount;
uniform sampler2D uTrailMap, uScope;
uniform float uScopeMode;
uniform vec2 uLevels;
// A moving source's levels, measured on the GPU (field-measure.ts), when uLevelsFromMap is set.
uniform sampler2D uLevelMap;
uniform float uLevelsFromMap;
// Shape sampling: each cell read in 3 by 5 parts and matched to the glyphs' own ink in those parts (see GlyphFieldOptions.sample).
uniform float uShapeOn, uShapeLod, uShapeTone, uShapeWindow, uShapeGate;
uniform sampler2D uShapes;
uniform int uMark;
uniform float uScale, uClearFeather, uClearShape, uOrder, uClearPointer;
// Text order by rows: each word's first glyph index and length, and how many words there are (0 reads the charset as one stream).
uniform vec2 uWords[8];
uniform float uWordCount;
uniform vec4 uClear;
uniform vec4 uPulse[4];
uniform sampler2D uTapMap;
uniform float uTapOn;
uniform sampler2D uClearMap;
uniform float uClearMapOn, uClearBend;
uniform vec2 uClearTexel;
layout(location=0) out vec4 outInk;
layout(location=1) out vec4 outUnder;
// The cell's light for bloom: its ink weighted by its tone, empty where the cell is blank. Only kept when bloom is on.
layout(location=2) out vec4 outGlow;
${Ji(c)}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 generated(vec2 uv,float aspect){
  vec2 p=(uv-.5)*vec2(aspect,1.)*uScale;
  if(uScene==1){
    float t=uTime*.08;
    vec2 q=vec2(fbm(p*1.6+t),fbm(p*1.6-t+3.1));
    return vec3(smoothstep(.28,.86,fbm(p*1.8+q*1.6+vec2(t*.6,-t*.4))));
  }
  if(uScene==2){
    float r=.36,d=length(p),a=uTime*.25;
    vec3 l=normalize(vec3(cos(a)*.8,.55,sin(a)*.6+.6));
    if(d<r){
      vec3 n=normalize(vec3(p.x,-p.y,sqrt(r*r-d*d)));
      float diffuse=max(dot(n,l),0.),rim=pow(1.-n.z,2.5);
      float lon=atan(n.x,n.z)+uTime*.35,lat=asin(clamp(n.y,-1.,1.));
      float bands=.5+.25*sin(lat*14.)+.25*sin(lon*6.);
      return vec3(clamp(diffuse*.85+rim*.5+bands*.12,0.,1.));
    }
    return vec3(exp(-pow((d-r)*9.,2.))*.35);
  }
  if(uScene==4){
    // Drift: a few broad lobes that wander slowly. Built for halftone, where large soft shapes read best.
    float t=uTime*.045;
    vec2 q=p*1.15;
    vec2 w=vec2(fbm(q*.7+vec2(t,-t*.7)),fbm(q*.7+vec2(4.3-t*.8,t+1.7)));
    float n=fbm(q+w*1.3+vec2(t*.4,t*.25));
    return vec3(smoothstep(.36,.74,n));
  }
  if(uScene==5){
    // Swell: three crossing swells, the second bent by the first, so crests roll diagonally instead of pooling.
    float t=uTime;
    float s=sin((dot(p,vec2(.94,.33))/.95-t/9.)*6.2831853);
    float c=sin((dot(p,vec2(.6,-.8))/.58-t/13.)*6.2831853+s*.9);
    float k=sin((dot(p,vec2(-.29,.96))/.36+t/17.)*6.2831853);
    return vec3(smoothstep(.3,.9,.5+.5*(s*.5+c*.35+k*.15)));
  }
  // The kit's background scenes. Each starts a little way in, so a reduced-motion still is already composed.
  float t=uTime+40.,px=uCell.y/uResolution.y*uScale;
  if(uScene==6){
    // Caustics: light focused by a moving water surface. Two layers of warped sine waves drift against each other; each draws
    // smooth filaments along its zero line, about a character wide. Where they cross the light lifts a little, never to a blot.
    float tt=t*.12,a=0.,b=0.;
    for(int l=0;l<2;l++){
      float f=float(l),sc=5.4+f*2.4;
      vec2 q=(l==0?p:mat2(.8,-.6,.6,.8)*p)*sc;
      q+=vec2(sin(q.y*.45+tt*(1.+f*.3)),cos(q.x*.4-tt*(.8+f*.4)))*1.3;
      float v=sin(q.x+1.4*sin(q.y*.7+tt))+sin(q.y*1.1+1.2*sin(q.x*.8-tt*1.3))*.9;
      float wv=max(fwidth(v),1e-4);
      float line=(1.-smoothstep(.2,1.5,abs(v)/wv))*(l==0?.78:.62)+exp(-abs(v)/(wv*5.))*.16;
      if(l==0)a=line;else b=line;
    }
    float pulse=.85+.15*sin(tt*3.+p.x*1.7-p.y*1.1);
    float light=max(a,b)+.3*min(a,b);
    return vec3(clamp(light*light*pulse,0.,.78));
  }
  if(uScene==7){
    // Contour: a slow terrain read as survey lines about a character wide at any size; every fifth is an index line.
    float tt=t*.02;
    vec2 q=p*1.15+vec2(tt,-tt*.6);
    float h=noise(q)*.62+noise(q*2.07+3.1)*.27+noise(q*4.3-tt+7.)*.11;
    h+=.08*sin(tt*2.+p.x*.8);
    float k=h*13.,w=max(fwidth(k),1e-4),d=abs(fract(k+.5)-.5)/w;
    float major=mod(floor(k+.5),5.)<.5?1.:0.;
    return vec3((1.-smoothstep(.35,1.25-major*.25,d))*mix(.55,1.,major));
  }
  if(uScene==8){
    // Aurora: three curtains at different distances hang from the top. Far ones sit higher and dimmer; the nearest is tallest
    // and brightest. Each folds slowly and is brightest along its lower hem, fading upward. The rays are set per character
    // column, so the curtains read as vertical strokes at any stage size, from a small card to a phone.
    float tt=t*.05,a=0.,cw=uCell.x/uResolution.x;
    float col=floor(uv.x/cw+.5);
    for(int n=0;n<3;n++){
      float f=float(n),near=f/2.;
      float x=p.x*(1.3-near*.4)+f*3.7;
      float hem=-.28+near*.3+.16*sin(x*1.3+tt*(.9+f*.25)+f*2.)+.045*sin(x*3.4-tt*1.5+f);
      float d=hem-p.y;
      float body=d>0.?exp(-d/(.14+near*.26))*(.45+.55*exp(-d/.03)):exp(-d*d/.0002);
      float fold=.5+.5*sin(x*2.1+tt*.9+f*1.7+.7*sin(x*.8-tt*.6));
      float ray=mix(hash(vec2(col,f*7.1)),noise(vec2(col*.18+f*9.,tt*.7+f)),.55);
      float layer=clamp(body*(.1+.9*fold*fold)*(.2+.8*ray)*(.4+near*.6)*4.2,0.,1.);
      a=1.-(1.-a)*(1.-layer);
    }
    return vec3(smoothstep(.12,.9,a));
  }
  if(uScene==9){
    // Ripple: still water. Drops land here and there, each a few rings that widen and fade; the pointer drops its own.
    float tone=0.,g=.72;
    vec2 q=p/g,id=floor(q);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 c=id+vec2(i,j),h=vec2(hash(c),hash(c+7.3));
      float period=5.+h.x*5.,age=fract(t*.3/period*4.+h.y);
      vec2 at=(c+.2+.6*h)*g;
      float d=length(p-at),r=age*.62;
      float rings=max(0.,cos((d-r)*34.))*exp(-pow((d-r)/.11,2.));
      tone+=rings*pow(1.-age,1.8)*smoothstep(0.,.06,age)*(.7+.3*h.x);
    }
    return vec3(clamp(tone*1.25,0.,1.));
  }
  if(uScene==10){
    // Halo: a slow breathing corona that frames the content, its rays turning. The ring fits the stage: wide on a desktop
    // hero, tall on a phone, so the whole halo stays on screen; the middle stays empty for a headline.
    vec2 r=vec2(min(.46,aspect*.4),min(.34,.36/max(aspect,.01)*.5+.2));
    vec2 e=p/r;
    float d=length(e),a=atan(e.y,e.x),tt=t*.07,k=min(r.x,r.y);
    float breathe=1.+.04*sin(tt*3.1);
    float rays=.5+.5*noise(vec2(a*3.2+tt,tt*.5))*(.6+.4*noise(vec2(a*7.-tt*1.2,3.+tt*.4)));
    float s=(d-breathe)*k;
    float rim=exp(-pow(s/.03,2.));
    float corona=exp(-max(0.,s)/(.1+.08*rays))*smoothstep(-.04,.015,s)*rays*smoothstep(.36,.12,s);
    return vec3(clamp(rim*(.55+.45*rays)+corona*.85,0.,1.));
  }
  if(uScene==11){
    // Interference: two ring grids from slowly orbiting centres. Where they cross, broad moire bands open and close.
    float tt=t*.05;
    vec2 a=vec2(-.3+.12*sin(tt),.07*cos(tt*1.3)),b=vec2(.3+.1*cos(tt*.8),-.06*sin(tt*1.1));
    float f=6.2831853/max(px*4.6,.004);
    float m=cos(length(p-a)*f)+cos(length(p-b)*f);
    return vec3(smoothstep(.7,2.,m));
  }
  if(uScene==12){
    // Mesh: four soft lights on slow Lissajous paths, a gradient mesh written in characters.
    float tt=t*.07,m=0.;
    for(int n=0;n<4;n++){
      float f=float(n)*1.7;
      vec2 c=vec2(.66*sin(tt*(.7+f*.13)+f),.34*cos(tt*(.9-f*.07)+f*1.3));
      float s=.3+.07*sin(tt+f);
      m+=exp(-dot(p-c,p-c)/(s*s))*(.8-float(n)*.1);
    }
    return vec3(smoothstep(.06,1.1,m));
  }
  if(uScene==13){
    // Cascade: streaks fall in three depths. Far ones are frequent, faint, short and slow; near ones rare, long, bright and
    // quick. Each has a bright head and a tail that fades behind it, and a column can carry two streaks at once.
    float tone=0.,cw=uCell.x/uResolution.x,ch=uCell.y/uResolution.y;
    float col=floor(uv.x/cw+.5);
    for(int n=0;n<3;n++){
      float f=float(n);
      for(int k=0;k<2;k++){
        float seed=f*13.1+float(k)*41.7,h=hash(vec2(col,seed));
        if(h<1.-(.5-f*.15))continue;
        float speed=(.045+f*.07)*(.75+.5*hash(vec2(col,seed+2.)));
        float tail=.12+f*.16,y=fract(t*speed+hash(vec2(col,seed+5.)))*(1.+tail*2.)-tail;
        float d=y-uv.y;
        if(d<0.||d>tail)continue;
        float head=d<ch*1.2?1.:0.;
        tone=max(tone,max(head*(.55+f*.22),pow(1.-d/tail,1.7)*(.28+f*.3)));
      }
    }
    return vec3(clamp(tone,0.,1.));
  }
  if(uScene==14){
    // Constellation: points wander in their own cells; neighbours close enough are linked by fine lines. Each point is a
    // bright core in a soft halo, so it reads at card size as well as full width.
    float g=.23,tt=t*.18;
    vec2 q=p/g,id=floor(q);
    vec2 pts[9];
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 c=id+vec2(i,j);
      float h=hash(c),k=hash(c+3.7);
      pts[(j+1)*3+i+1]=c+.5+.36*vec2(sin(tt*(.6+h)+h*6.28),cos(tt*(.5+k)+k*6.28));
    }
    float line=0.,star=0.,lw=max(px/g,.02);
    for(int n=0;n<9;n++){
      vec2 e=q-pts[n];
      float d2=dot(e,e),tw=.8+.2*sin(tt*3.+float(n)*1.7);
      star=max(star,max(exp(-d2/(lw*lw*1.6)),.38*exp(-d2/(lw*lw*7.)))*tw);
      for(int m=n+1;m<9;m++){
        vec2 a=pts[n],ba=pts[m]-a;
        float len=length(ba);
        if(len>1.35)continue;
        float hh=clamp(dot(q-a,ba)/dot(ba,ba),0.,1.);
        float d=length(q-a-ba*hh);
        line=max(line,(1.-smoothstep(lw*.3,lw*.75,d))*smoothstep(1.35,.6,len)*.72);
      }
    }
    return vec3(clamp(max(line,star),0.,1.));
  }
  return vec3(0.);
}
// The source's brightness to the field's tone: levels, contrast and brightness, gamma, invert.
float transfer(float tone){
  vec2 levels=uLevelsFromMap>.5?texelFetch(uLevelMap,ivec2(0),0).rg:uLevels;
  tone=clamp((tone-levels.x)/max(levels.y-levels.x,.01),0.,1.);
  tone=clamp((tone-.5)*uContrast+.5+uBrightness,0.,1.);
  tone=pow(tone,1./uGamma);
  return uInvert>.5?1.-tone:tone;
}
// Hover scope: 1 where the pointer response may act. The map holds the source's soft subject coverage in alpha.
float hoverScope(vec2 uv){
  if(uScopeMode<.5||uScene!=0)return 1.;
  vec2 s=uv*uSourceMap.xy+uSourceMap.zw;
  vec4 scope=texture(uScope,clamp(s,0.,1.));
  // Red set: a source with no subject to key (measured on the GPU), where every scope acts everywhere.
  if(scope.r>.5)return 1.;
  float c=(s.x<0.||s.y<0.||s.x>1.||s.y>1.)?0.:scope.a;
  return uScopeMode<1.5?c:1.-c;
}
void main(){
  vec2 cell=floor(gl_FragCoord.xy);
  vec2 uv=(cell+.5)*uCell/uResolution;
  float aspect=uResolution.x/uResolution.y;
  float hs=hoverScope(uv);
  vec4 fluid=vec4(0.);
  // lift: signed tone change. The solver's flow brightens one side of each eddy and opens the other into gaps.
  float lift=0.,wake=0.,bend=1.,swirl=0.,speed=0.;
  if(uFluidOn>.5){
    vec4 raw=texture(uFluid,vec2(uv.x,1.-uv.y));
    if(uFluidMode>.5){
      vec2 v=raw.xy*uFluidTexel*vec2(aspect,1.)*hs;
      fluid=vec4(v,0.,1.);
      swirl=clamp(dot(v,vec2(.4,.65))*uGlow*.32,-.65,.65);
      speed=clamp(length(v)*uGlow*.055,0.,.38);
      bend=.4;
    } else {
      fluid=decodeFluid(raw);
      fluid.xyz*=hs;
      wake=clamp(fluid.z*uGlow,0.,1.);
      lift=wake*.55;
    }
  }
  vec2 drift=uDrift*.006*vec2(sin(uv.y*5.3+uTime*.6),cos(uv.x*4.1-uTime*.5));
  vec2 sampleAt=uv-vec2(fluid.x/aspect,-fluid.y)*uRefraction*bend+drift;
  float keep=0.;
  if(uClearMapOn>0.){
    // Text-shaped clear map: quiet right behind the content, and the field leans away from its edges so it flows round them.
    keep=texture(uClearMap,uv).r;
    vec2 t=uClearTexel*1.5;
    vec2 g=vec2(texture(uClearMap,uv+vec2(t.x,0.)).r-texture(uClearMap,uv-vec2(t.x,0.)).r,texture(uClearMap,uv+vec2(0.,t.y)).r-texture(uClearMap,uv-vec2(0.,t.y)).r);
    sampleAt+=g*vec2(1./aspect,1.)*uClearBend;
  }
  float spot=0.;
  if(uHoverMode==4||uHoverMode==5){
    vec2 d=(uv-uLight.xy)*vec2(aspect,1.);
    float q2=dot(d,d)/(uLightRadius*uLightRadius*2.2);
    // Loupe: flat-topped zoom with a soft rim. Reveal: a soft spot in the source's colours.
    if(uHoverMode==4) sampleAt-=(uv-uLight.xy)*exp(-q2*q2)*.45*uLight.z*min(1.,uLightGain*1.6)*hs;
    else spot=exp(-q2*1.6)*uLight.z*min(1.,uLightGain*1.6)*hs;
  }
  vec3 rgb,glow=vec3(0.);
  float sub[15];float subMean=-1.,subLo=0.,subHi=0.;
  if(uScene==0){
    vec2 s=sampleAt*uSourceMap.xy+uSourceMap.zw;
    bool inside=!(s.x<0.||s.y<0.||s.x>1.||s.y>1.);
    rgb=inside?textureLod(uSource,s,uLod).rgb:vec3(0.);
    if(uShapeOn>.5){
      vec2 cu=uCell/uResolution;
      subMean=0.;subLo=1.;subHi=0.;
      for(int j=0;j<5;j++)for(int i=0;i<3;i++){
        vec2 o=(vec2((float(i)+.5)/3.,(float(j)+.5)/5.)-.5)*cu,ss=(sampleAt+o)*uSourceMap.xy+uSourceMap.zw;
        float v=(ss.x<0.||ss.y<0.||ss.x>1.||ss.y>1.)?transfer(0.):transfer(dot(textureLod(uSource,ss,uShapeLod).rgb,vec3(.2126,.7152,.0722)));
        sub[j*3+i]=v;subMean+=v;subLo=min(subLo,v);subHi=max(subHi,v);
      }
      subMean/=15.;
    }
    if(uBackdrop>0.){
      vec2 b=(uv-vec2(fluid.x/aspect,-fluid.y)*uRefraction*bend*.5)*uSourceMap.xy+uSourceMap.zw;
      glow=(b.x<0.||b.y<0.||b.x>1.||b.y>1.)?vec3(0.):textureLod(uSource,b,uLod+3.).rgb*uBackdrop;
    }
  } else rgb=generated(sampleAt,aspect);
  float tone=transfer(dot(rgb,vec3(.2126,.7152,.0722)));
  // Shape sampling takes its tone from its parts, so the character's ink matches the cell's.
  if(subMean>=0.)tone=subMean;
  float flick=0.,trailFold=0.;
  // Reveal: under the spot the characters take the source's own colour and a little more ink.
  if(spot>0.)lift=spot*.22;
  if(uHoverMode==2){
    // Lantern: a soft light and its fading tail lift the characters they pass. Nothing moves the image.
    vec2 ap=vec2(aspect,1.),d=(uv-uLight.xy)*ap;
    float r2=uLightRadius*uLightRadius,glowL=uLight.z*exp(-dot(d,d)/r2);
    for(int i=0;i<12;i++){vec2 e=(uv-uTrail[i].xy)*ap;glowL+=uTrail[i].z*exp(-dot(e,e)/(r2*.55));}
    glowL=min(glowL,1.)*hs;
    float grain=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
    lift=glowL*uLightGain*(.7+.6*grain);
    wake=glowL*.4;
    // A few letters at the light's rim step up the ramp and back, as if being retyped.
    flick=uFlicker*step(.9,fract(grain*13.7+floor(uClock*7.+grain*5.)*.37))*glowL*(1.-glowL)*4.;
  }
  if(uHoverMode==3){
    // Trail: the studio's ink field, as a 16-bit density. Sparse marks fill in, dense marks open up.
    vec4 ink=texture(uTrailMap,uv);
    float density=(ink.r*65280.+ink.g*255.)/65535.*uTrailAmount;
    float t=clamp(density/.38,0.,1.);
    trailFold=t*t*(3.-2.*t)*hs;
  }
  if(uFluidMode>.5&&uHoverMode==1){
    // Dark ground: any motion lights the characters. Lit ground: the flow lights one side of each eddy and opens the other.
    // A little cell-to-cell grain keeps the lit area a shimmer of letters rather than a solid block.
    float grain=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
    lift=mix(abs(swirl)*.5+speed,swirl+speed*.35,smoothstep(.12,.55,tone))*(.65+.7*grain);
    wake=clamp(lift*1.6,0.,1.);
  }
  // The resting tone, before the pointer's response: a clear zone may quiet the one and keep part of the other.
  float calm=tone;
  tone=clamp(tone+lift,0.,1.);
  tone+=(1.-2.*tone)*trailFold;
  // Pulses: rings sent by the interface (field.pulse()), e.g. on a save or a notification.
  for(int i=0;i<4;i++){
    if(uPulse[i].w<=0.)continue;
    float dist=length((uv-uPulse[i].xy)*vec2(aspect,1.)),front=uPulse[i].z*.95;
    float ring=exp(-pow((dist-front)/.1,2.))*uPulse[i].w*exp(-uPulse[i].z*.85);
    tone=clamp(tone+ring*.85,0.,1.);
  }
  if(uTapOn>0.){
    // A surface tap: a signed lift (16 bits) and a glint, worked out on the CPU over the photo's own medium.
    vec4 tap=texture(uTapMap,uv);
    float lift=(tap.r*65280.+tap.g*255.)/65535.*2.-1.;
    tone=clamp(tone+(lift*1.25+tap.b)*uTapOn,0.,1.);
  }
  tone*=1.-uVignette*smoothstep(.35,1.05,length((uv-.5)*vec2(min(aspect,1.8),1.)*2.));
  if(uClearMapOn>0.)tone*=1.-uClearMapOn*smoothstep(0.,1.,keep);
  if(uClear.z>0.){
    // Clear zone: the field fades out around content so text above it stays readable.
    vec2 half_=uClear.zw*.5*vec2(aspect,1.),q=(uv-uClear.xy-uClear.zw*.5)*vec2(aspect,1.);
    float dz;
    if(uClearShape>.5){vec2 e=abs(q)-half_;dz=length(max(e,0.))+min(max(e.x,e.y),0.);}
    else dz=(length(q/max(half_,vec2(1e-4)))-1.)*min(half_.x,half_.y);
    float keepZone=smoothstep(0.,uClearFeather,dz);
    tone=calm*keepZone+(tone-calm)*mix(keepZone,1.,uClearPointer);
  }
  // Blend: a shade between two characters takes the upper one in the share of cells a 4x4 Bayer pattern gives it.
  float level=tone*(uCount-1.),upper=fract(level)>=.5?1.:0.;
  if(uBlend>.5&&tone>.02&&tone<.98){
    ivec2 q=ivec2(mod(gl_FragCoord.xy,4.));
    upper=fract(level)>(BAYER[q.y*4+q.x]+.5)/16.?1.:0.;
  }
  if(subMean>=0.&&uOrder<.5&&tone>.008){
    // Shape: among the characters near the cell's tone, the one whose ink in each part best matches the cell's parts after the
    // hovers' lift. Each glyph's ink is scaled to its place on the ramp, so shape decides among glyphs and the ramp keeps the tone.
    float n=uCount-1.,d=tone-subMean,best=1e9,c0=floor(tone*n+.5);
    upper=0.;
    level=c0;
    // A cell without an edge in it keeps the character its tone gives: shape only decides where there is shape to follow.
    if(subHi-subLo>=uShapeGate)for(int k=-6;k<=6;k++){
      float g=c0+float(k);
      if(abs(float(k))>uShapeWindow||g<1.||g>n)continue;
      float r=g/n,scale=r/max(texelFetch(uShapes,ivec2(15,int(g)),0).r,.004),e=0.;
      for(int i=0;i<15;i++){float q=clamp(sub[i]+d,0.,1.)-texelFetch(uShapes,ivec2(i,int(g)),0).r*scale;e+=q*q;}
      e=e/15.+uShapeTone*(tone-r)*(tone-r);
      if(e<best){best=e;level=g;}
    }
  }
  float index=min(uCount-1.,floor(level)+upper+(flick>.5&&tone>.02?1.:0.));
  if(uOrder>1.5){
    // Scatter order: each cell keeps one character picked from the charset by a hash of its place, and the tone sets how
    // strongly it shows rather than which character it is, so a field of letters brightens and fades like a lit screen.
    index=tone>.008?1.+min(uCount-2.,floor(hash(cell*.731+vec2(19.17,3.71))*(uCount-1.))):0.;
  } else if(uOrder>.5){
    // Text order: the charset after its blank is read in sequence along each row, each row a few letters on, so words stay
    // legible. Every letter is there; the tone sets how strongly it shows, so the words fade out toward the field's quiet edges.
    float n=max(1.,uCount-1.);
    index=tone>.015?1.+mod(cell.x+cell.y*(floor(n*.38)+1.),n):0.;
    if(uWordCount>.5&&tone>.015){
      // One word a row, repeated with a space between, rows taking the words in turn and each a few letters along.
      int k=int(mod(cell.y,uWordCount));
      vec2 word=uWords[0];
      for(int i=1;i<8;i++)if(i==k)word=uWords[i];
      float at=mod(cell.x+cell.y*3.,word.y+1.);
      index=at<word.y?word.x+at:0.;
    }
  }
  vec3 hue=rgb/max(max(rgb.r,rgb.g),max(rgb.b,.03));
  hue=mix(vec3(dot(hue,vec3(.2126,.7152,.0722))),hue,uSaturation);
  vec3 base=uRampCount>1.5?rampAt(tone):uInk;
  vec3 ink=mix(base*mix(1.,.3+.7*tone,uRampCount>1.5?0.:uShade),clamp(hue*(.38+.62*tone),0.,1.),uSourceColor);
  // Scatter, text and inlay carry the tone in the ink's strength, which the pixel pass reads back as opacity or tile shade.
  if(uOrder>1.5||(uOrder>.5&&uMark==0)||uMark==17)ink=mix(uInk,hue,uSourceColor)*tone;
  vec3 lifted=uHighlightAuto>.5?ink/max(max(ink.r,ink.g),max(ink.b,.06)):uHighlight;
  ink=mix(ink,lifted,wake*.7);
  if(spot>0.)ink=mix(ink,clamp(rgb/max(max(rgb.r,rgb.g),max(rgb.b,.08))*(.45+.55*tone),0.,1.),spot);
  float underAlpha=max(uBackground.a,min(1.,max(glow.r,max(glow.g,glow.b))));
  vec3 under=min(uBackground.rgb*uBackground.a+glow,vec3(underAlpha));
  // Glyphs keep their atlas index, exact in 8 bits; the other marks keep the tone, and empty where the charset is blank.
  outInk=vec4(ink,uMark==0||uMark==17?index/255.:uMark==1?(tone>.003?tone:0.):index>0.?max(tone,1./255.):0.);
  outUnder=vec4(under,underAlpha);
  // Highlights carry most of the light, as a lens blooms: the tone squared, so mid tones glow a little and shadows not at all.
  float lit=outInk.a>0.?tone*tone:0.;
  outGlow=vec4(ink*lit,lit);
}`)(e),a=os(n);if(!a)return t;let o=(c,i,u,m=!1)=>{let h=c.indexOf(i);if(h<0||c.indexOf(i,h+1)>=0)throw new Error(`The cell pass lost its effect anchor: ${i}`);return m?c.slice(0,h)+u+c.slice(h):c.slice(0,h+i.length)+u+c.slice(h+i.length)},l=o(t,"void main(){",`${a.declarations}
`,!0);return l=o(l,"float aspect=uResolution.x/uResolution.y;",`
  vec2 pointer=uFxPointer.xy;float pointerOn=uFxPointer.z,motion=uFxPointer.w,time=uFxTime;
  vec3 fxInk=vec3(0.);float fxInkAmount=0.,fxGlyph=0.;`),l=o(l,`+drift;
`,`${a.displace}
`),l=o(l,"  tone*=1.-uVignette*",`${a.shade}
  tone=clamp(tone,0.,1.);
`,!0),l=o(l,"+(flick>.5&&tone>.02?1.:0.));",`
  if(tone>.008)index=clamp(index+floor(fxGlyph+.5),tone>.008?1.:0.,uCount-1.);`),l=o(l,"ink=mix(ink,lifted,wake*.7);",`
  ink=mix(ink,clamp(fxInk,0.,1.),clamp(fxInkAmount,0.,1.));`),l},ls=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uAtlas, uCells, uUnder;
uniform vec2 uResolution, uCell, uPitch;
uniform float uColumns, uDotScale, uSourceColor;
uniform vec2 uDir;
uniform int uMark;
// Inlay accents: share of tiles, letter shuffle span, a seed that steps a few times a second, charset length.
uniform vec4 uInlay;
// Line marks: pitch in cell heights, weight, the share of cells that sparkle.
uniform vec4 uLine;
uniform vec4 uFade;
// Finishing passes: bloom amount and radius in cells, scanlines, grain; chromatic split, curvature, time, rows per scanline pair.
uniform vec4 uPost, uPost2;
uniform sampler2D uGlow;
out vec4 outColor;
const float BAYER[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
uniform vec3 uRamp[6];
uniform float uRampCount;
// The gradient map: the tone run through the ramp's stops, evenly spaced, faintest first.
vec3 rampAt(float t){
  float x=clamp(t,0.,1.)*(uRampCount-1.);
  int i=int(min(floor(x),uRampCount-2.));
  vec3 a=uRamp[0],b=uRamp[1];
  for(int k=1;k<5;k++)if(k==i){a=uRamp[k];b=uRamp[k+1];}
  return mix(a,b,clamp(x-float(i),0.,1.));
}
// The Studio's print defaults: roughness .35, seed 7, registration .2 and its coral second ink. The screen angle is uDir (-35deg).
const float ROUGH=.35,SEED=7.;
const vec3 SECOND=vec3(.925,.404,.322);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// Coverage of a signed distance given in device pixels.
float cover(float d){return clamp(.5-d,0.,1.);}
float box(vec2 p,vec2 lo,vec2 hi){vec2 a=clamp(p-lo,0.,1.)*clamp(hi-p,0.,1.);return a.x*a.y;}
float disc(vec2 p,vec2 c,float r){return r>.05?cover(length(p-c)-r):0.;}
float ellipse(vec2 p,vec2 c,vec2 r,float a){vec2 d=p-c;d=vec2(cos(a)*d.x+sin(a)*d.y,-sin(a)*d.x+cos(a)*d.y);float k=length(d/r);return cover((k-1.)*min(r.x,r.y));}
// World-anchored parallel cuts across direction d: period and width in cell heights, so lines run on from cell to cell.
float cuts(vec2 w,vec2 d,float period,float width,float px){
  if(width<=0.)return 0.;
  float proj=dot(vec2(-d.y,d.x),w);
  return cover((abs(fract(proj/period+.5)-.5)*period-width*.5)*px);
}
// Lays an ink over what is already down, multiplying where they overlap, as transparent inks do on paper.
void lay(inout vec3 rgb,inout float a,vec3 c,float k){
  float next=a+k*(1.-a);
  rgb=next>0.?(rgb*a*(1.-k)+mix(c,rgb*c,a)*k)/next:c;
  a=next;
}
vec4 drawAt(vec2 frag){
  vec2 DIR=uDir;
  // The pitch is the atlas cell, or a fractional one under cellFit 'fill', where each glyph sits centred in its stretched cell.
  vec2 cell=floor(frag/uPitch);
  vec4 ink=texelFetch(uCells,ivec2(cell),0),under=texelFetch(uUnder,ivec2(cell),0);
  vec2 local=frag-cell*uPitch;
  float coverage;
  vec3 rgb=ink.rgb;
  // Scatter and inlay: the cell's strength, read back from its ink, and the ink itself at full strength.
  float strength=1.;
  if(uFade.w>.5){
    float top=max(rgb.r,max(rgb.g,rgb.b));
    strength=uSourceColor>.5?top:clamp(top/max(max(uFade.r,max(uFade.g,uFade.b)),.004),0.,1.);
    rgb=uSourceColor>.5?rgb/max(top,.004):uFade.rgb;
  }
  if(uMark==0||uMark==17){
    float index=floor(ink.a*255.+.5);
    // Inlay shuffle: every tiled cell takes a letter from the upper charset, traded for a neighbour a few times a second, so a
    // tiled body flickers through its letters rather than banding by tone; the tile's shade still carries the tone.
    float hs=hash(cell*.917+uInlay.z*1.37);
    if(uMark==17&&uInlay.y>0.&&index>0.&&(index>=uInlay.w*.62||strength>=.2))index=clamp(max(index,ceil(uInlay.w*.62)+1.)+floor((hs-.5)*(2.*uInlay.y+1.)),ceil(uInlay.w*.62),uInlay.w-1.);
    ivec2 tile=ivec2(int(mod(index,uColumns)),int(floor(index/uColumns)));
    vec2 texel=floor(local-floor((uPitch-uCell)*.5));
    coverage=all(greaterThanEqual(texel,vec2(0.)))&&all(lessThan(texel,uCell))?texelFetch(uAtlas,tile*ivec2(uCell)+ivec2(texel),0).a:0.;
    if(uMark==17){
      // Inlay: a gapped tile in the ink, lighter the denser the cell, with its character set into it in a darker shade. Faint
      // cells keep only the character, so a shape's edge frays into specks; empty cells show a hairline grid.
      vec2 p=local+.5;
      float gap=max(1.,floor(min(uPitch.x,uPitch.y)*.08+.5));
      float plate=index>0.?smoothstep(.2,.32,strength)*box(p,vec2(0.),uPitch-gap):0.;
      // Tile and letter are the ink at two strengths over whatever ground lies below, so the inlay reads on light and dark pages:
      // the tile strengthens with the tone and the letter is cut back toward the ground.
      float face=(.18+.8*smoothstep(.05,.8,strength))*plate;
      // With shuffle on, tiles also vary a little in shade, as worn inlay does.
      if(uInlay.y>0.)face*=.8+.34*hs;
      float speck=coverage*min(1.,strength*6.)*(1.-plate);
      float grid=index>0.?0.:(1.-box(p,vec2(0.),uPitch-1.))*.035;
      float a=mix(face,face*.22,coverage*plate)+speck;
      // Accents: a few lit tiles carry a coloured letter, a tinted tile or a white glint, picked afresh with the seed.
      float ha=hash(cell*1.31+uInlay.z*.71+vec2(7.3,1.9));
      if(plate>0.&&ha<uInlay.x){
        float pick=hash(cell+uInlay.z*2.11+vec2(3.1,8.7));
        vec3 hue=pick<.16?vec3(.86,.27,.27):pick<.3?vec3(.92,.55,.2):pick<.42?vec3(.9,.78,.25):pick<.58?vec3(.35,.72,.38):pick<.72?vec3(.3,.72,.8):pick<.84?vec3(.32,.42,.92):vec3(.66,.42,.86);
        float kind=ha/uInlay.x;
        if(kind<.55){float k=coverage*plate;rgb=mix(rgb,hue,k);a=mix(a,1.,k);}
        else if(kind<.88){rgb=mix(rgb,hue,.55);}
        else{float k=coverage*plate;rgb=mix(rgb,vec3(1.),1.-k);a=mix(max(a,.96),face*.3,k);}
      }
      coverage=a>0.?a:grid;
    } else coverage*=strength;
  } else if(uMark==1){
    // Halftone: dot area follows tone, so midtones read true; edges are antialiased to one device pixel.
    float r=sqrt(ink.a)*min(uPitch.x,uPitch.y)*.5*uDotScale;
    coverage=ink.a>.003?clamp(r-length(local-uPitch*.5)+.5,0.,1.):0.;
  } else if(ink.a<=0.){
    coverage=0.;
  } else {
    float tone=ink.a,side=min(uPitch.x,uPitch.y);
    vec2 q=local/uPitch,c=uPitch*.5,p=local+.5;
    // Tiles fade with the tone in one ink, as the Studio's do; in source colour the colour already carries it.
    float fade=uSourceColor>.5?1.:tone,gap=max(.5,uPitch.x*.06),grain=hash(cell+SEED);
    vec2 w=(cell+q)*uPitch/uPitch.y;
    if(uMark==2)coverage=fade;
    else if(uMark==3)coverage=box(p,vec2(0.),uPitch-gap)*fade;
    else if(uMark==4){
      // Lego: a gapped brick, lit from above, with a raised stud ringed by its shadow.
      coverage=box(p,vec2(0.),uPitch-gap)*fade;
      rgb*=1.06-.14*q.y;
      float r=side*.28,d=length(local-c)-r,lit=clamp(dot(c-local,vec2(.6,.8))/r,-1.,1.);
      rgb=mix(rgb,mix(rgb,vec3(1.),.2+.12*lit),cover(d));
      rgb=mix(rgb,rgb*.72,cover(abs(d)-max(.5,side*.04)));
    } else if(uMark==5){
      // Voxel: an isometric cube; top, left and right faces at full, .72 and .42 strength.
      float h=.5*abs(q.x-.5);
      coverage=cover(-min(q.y-h,1.-h-q.y)*uPitch.y)*cover(-min(q.x,1.-q.x)*uPitch.x);
      coverage*=mix(q.x<.5?.72:.42,1.,cover((q.y-(.5-h))*uPitch.y))*fade;
    } else if(uMark==6){
      // Disco: a gapped mirror tile, its upper facet catching light and its lower in shade.
      coverage=box(p,vec2(0.),uPitch-gap)*fade;
      rgb=q.y<.35?mix(rgb,vec3(1.),.1+grain*.25):q.y>.65?rgb*.75:rgb;
    } else if(uMark==18){
      // Tick: a printed glow. A smooth wash carries the light; over it every cell holds one short upright tick whose strength
      // steps through four levels by a 4x4 ordered threshold, so the mid tones read as a crisp dither of ticks that brightens
      // toward the light and melts into the wash at its core. With a ramp the wash runs through it and the ticks sit a step up.
      ivec2 b=ivec2(mod(cell,4.));
      float th=(BAYER[b.y*4+b.x]+.5)/16.;
      float tw=max(1.,floor(uPitch.x*.28+.5)),tl=max(2.,floor(uPitch.y*.46+.5));
      vec2 lo=floor(c-vec2(tw,tl)*.5);
      float bar=box(p,lo,lo+vec2(tw,tl));
      float lvl=clamp(floor(tone*4.+th)/4.,0.,1.);
      float melt=1.-smoothstep(.7,.96,tone);
      float at=bar*melt*(.42+.58*lvl);
      bool ramped=uRampCount>1.5&&uSourceColor<.5;
      float aw=ramped?pow(smoothstep(.08,.88,tone),1.4):tone*tone*.92;
      vec3 W=ramped?rampAt(tone):rgb,T=ramped?rampAt(min(1.,lvl+.38)):rgb;
      float a=at+aw*(1.-at);
      rgb=a>0.?(T*at+W*aw*(1.-at))/a:W;
      coverage=a;
    } else if(uMark==19){
      // Bayer: one gapped square a cell, on or off by a 4x4 ordered threshold at two strengths, so a picture steps through
      // empty, half and full squares in the brand's tones, as pixel-dithered art does.
      ivec2 b=ivec2(mod(cell,4.));
      float th=(BAYER[b.y*4+b.x]+.5)/16.,g=max(1.,floor(min(uPitch.x,uPitch.y)*(1.-uDotScale)+.5));
      float lvl=tone>.5+th*.5?1.:tone>th*.5?.5:0.;
      // An empty cell keeps a small faint square, so the ground reads as a dot grid that the picture fills.
      vec2 d=floor(c-max(1.,floor(min(uPitch.x,uPitch.y)*.3))*.5);
      coverage=lvl>0.?box(p,vec2(0.),uPitch-g)*lvl:box(p,d,d+max(1.,floor(min(uPitch.x,uPitch.y)*.3)))*.35;
    } else if(uMark==7){
      // Dither: an ordered 4x4 Bayer screen at about five dots a cell, lit where the cell's tone passes the threshold.
      ivec2 b=ivec2(mod(floor(frag/max(1.,floor(side/5.))),4.));
      coverage=tone>(BAYER[b.y*4+b.x]+.5)/16.?1.:0.;
    } else if(uMark==8){
      // Hex: a flat-topped hexagon filling the cell.
      vec2 h=abs((local-c)/(uPitch*.49));
      coverage=cover(max(h.y-.866,h.x*.866+h.y*.5-.866)*side*.49)*fade;
    } else if(uMark==9){
      // LED: a round lamp with a soft halo and a specular glint, separated by an unlit matrix.
      float r=side*.39,d=length(local-c);
      coverage=max(cover(d-r),.3*exp(-pow(max(0.,d-r)/(side*.12),2.)))*fade;
      rgb=mix(rgb,vec3(1.),.35*disc(local,uPitch*vec2(.43,.4),side*.11));
    } else if(uMark==10){
      // CMYK: the cell's hue separated into offset cyan, magenta and yellow dots, each sized by its share of the tone. The
      // key screen carries the neutral share in the ink's own lightness, since a light ink on a dark page has no black.
      float top=max(rgb.r,max(rgb.g,rgb.b)),low=min(rgb.r,min(rgb.g,rgb.b));
      vec3 cmy=(top-rgb)/max(top,.001);
      float a=0.;vec3 col=vec3(1.);
      lay(col,a,vec3(top),disc(local,c,side*.48*sqrt(tone*low/max(top,.001))));
      lay(col,a,vec3(0.,1.,1.),disc(local,uPitch*vec2(.36,.36),side*.48*sqrt(tone*cmy.x)));
      lay(col,a,vec3(1.,0.,1.),disc(local,uPitch*vec2(.64,.36),side*.48*sqrt(tone*cmy.y)));
      lay(col,a,vec3(1.,1.,0.),disc(local,uPitch*vec2(.5,.66),side*.48*sqrt(tone*cmy.z)));
      rgb=col;coverage=a;
    } else if(uMark==11||uMark==16){
      // Stipple and pointillism: four jittered marks a cell, their size following the tone.
      coverage=0.;vec3 col=rgb;
      for(int m=0;m<4;m++){
        vec2 o=vec2(float(m%2),float(m/2));
        float j=hash(cell*2.+o+SEED),jy=hash(cell+o*11.+SEED+1.);
        vec2 at=((o+.5)/2.+(vec2(j,jy)-.5)*ROUGH*.28)*uPitch;
        float r=min(min(min(at.x,uPitch.x-at.x),min(at.y,uPitch.y-at.y)),side*min(.245,.21*sqrt(tone)*(1.-ROUGH*j*.35)));
        float k=uMark==11?disc(local,at,r):ellipse(local,at,vec2(r,r*.64),j*3.14159);
        if(uMark==16&&k>coverage)col=uSourceColor>.5?clamp(rgb+(j-.5)*ROUGH*.25*vec3(1.,-.4,-1.),0.,1.):rgb*(1.+(j-.5)*ROUGH*.5);
        coverage=max(coverage,k);
      }
      rgb=col;
    } else if(uMark==12||uMark==13){
      // Engraving and crosshatch: parallel cuts whose weight follows the tone; crossings join only in the darker tones.
      float cv=tone*(1.-ROUGH*grain*.3),px=uPitch.y,P=uLine.x,W=uLine.y*.72*P;
      coverage=cuts(w,DIR,P,min(.94*P,W*cv),px);
      if(uMark==13){
        coverage=max(coverage,cuts(w,vec2(-DIR.y,DIR.x),P,min(.94*P,W*max(0.,cv*1.5-.3)),px)*step(.2,cv));
        coverage=max(coverage,cuts(w,normalize(DIR+vec2(-DIR.y,DIR.x)),P,min(.94*P,W*max(0.,cv*2.-1.2)),px)*step(.6,cv));
      }
      // Sparkle: now and then a lit cell catches a small bright square, picked afresh a few times a second.
      if(uLine.z>0.&&tone>.2&&hash(cell*1.7+uInlay.z*.53)<uLine.z){float sq=max(1.,floor(side*.3+.5));vec2 lo=floor(c-sq*.5);float k=box(p,lo,lo+sq);coverage=max(coverage,k);rgb=mix(rgb,vec3(1.),k*.6);}
    } else if(uMark==14){
      // Woodblock: broad carved bands in five stepped weights, their edges wavering along the grain.
      float cv=ceil(tone*(1.-ROUGH*grain*.3)*5.)/5.,width=min(.94,.72*cv);
      float proj=dot(vec2(-DIR.y,DIR.x),w),line=floor(proj+.5),along=dot(DIR,w);
      float cut=sin(along*5.3+line*1.9+SEED)*.5+sin(along*13.1+line)*.25;
      coverage=cover((abs(proj-line)-width*.5*(1.+ROUGH*cut*.5))*uPitch.y);
    } else if(uMark==15){
      // Risograph: two offset screens, the main ink and the coral second ink, misregistered along the screen angle.
      float split=uSourceColor>.5?clamp(.5+(rgb.r-rgb.b)*.5,0.,1.):.5,r=side*min(.48,.44*sqrt(tone));
      float a=0.;vec3 col=rgb;
      lay(col,a,rgb,disc(local,c,r*sqrt(.35+(1.-split)*.65)));
      lay(col,a,SECOND,disc(local,c+DIR*.2*.38*side,r*sqrt(.3+split*.7)*(1.-ROUGH*hash(cell+SEED+13.)*.3)));
      rgb=col;coverage=a;
    } else coverage=0.;
  }
  return vec4(rgb*coverage+under.rgb*(1.-coverage),coverage+under.a*(1.-coverage));
}
void main(){
  vec2 frag=vec2(gl_FragCoord.x,uResolution.y-gl_FragCoord.y);
  if(uPost2.y>0.){
    // Curvature: the picture bows outward as on a tube, normalised so its corners stay near the frame; outside it is empty.
    vec2 q=frag/uResolution-.5;
    float k=uPost2.y*.5;
    q=q*(1.+k*dot(q,q)*vec2(1.,1.))/(1.+k*.5);
    frag=(q+.5)*uResolution;
    if(frag.x<0.||frag.y<0.||frag.x>=uResolution.x||frag.y>=uResolution.y){outColor=vec4(0.);return;}
  }
  vec4 c=drawAt(frag);
  if(uPost2.x>0.){
    // Chromatic split: red and blue drawn a little apart, more toward the edges.
    vec2 q=frag/uResolution-.5,d=q*dot(q,q)*uPost2.x*uResolution.y*.08+normalize(q+1e-5)*uPost2.x*1.5;
    vec4 r=drawAt(clamp(frag+d,vec2(0.),uResolution-1.)),b=drawAt(clamp(frag-d,vec2(0.),uResolution-1.));
    c=vec4(r.r,c.g,b.b,max(c.a,max(r.a,b.a)));
  }
  if(uPost.x>0.){
    // Bloom: the cells' light, blurred through its mip chain at two radii, laid over in screen-like fashion.
    vec2 uv=frag/uPitch/vec2(textureSize(uGlow,0));
    float l=log2(max(uPost.y,.5));
    vec3 g=textureLod(uGlow,uv,l).rgb*.55+textureLod(uGlow,uv,l+1.5).rgb*.45;
    vec3 add=g*uPost.x;
    c.rgb=c.rgb+add*(1.-c.rgb*.5);
    c.a=max(c.a,min(1.,max(add.r,max(add.g,add.b))));
  }
  if(uPost.z>0.){
    // Scanlines: two thin dark bands a text row, as on a tube.
    float s=.5-.5*cos(frag.y*6.2831853*uPost2.w/uPitch.y);
    c.rgb*=1.-uPost.z*.45*s;
  }
  if(uPost.w>0.){
    // Film grain, new each frame, in the drawn light only so a transparent ground stays clear.
    float n=hash(floor(frag)+fract(uPost2.z*7.13)*vec2(91.7,37.3))-.5;
    c.rgb=clamp(c.rgb+n*uPost.w*.22*c.a,0.,1.);
  }
  outColor=c;
}`,_i=new Map;An=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uTexel;
out vec4 outColor;
vec2 here(){return gl_FragCoord.xy*uTexel;}
`,ss=An+`
uniform sampler2D uVelocity;
uniform vec2 uFrom, uTo, uForce;
uniform float uAspect, uRadius;
float segment(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.);return length(pa-ba*h);}
void main(){
  vec2 uv=here(),scale=vec2(uAspect,1.);
  float d=segment(uv*scale,uFrom*scale,uTo*scale);
  outColor=vec4(texture(uVelocity,uv).xy+uForce*exp(-d*d/(uRadius*uRadius)),0.,1.);
}`,cs=An+`
uniform sampler2D uVelocity;
void main(){
  vec2 uv=here();
  float l=texture(uVelocity,uv-vec2(uTexel.x,0.)).y,r=texture(uVelocity,uv+vec2(uTexel.x,0.)).y;
  float t=texture(uVelocity,uv+vec2(0.,uTexel.y)).x,b=texture(uVelocity,uv-vec2(0.,uTexel.y)).x;
  outColor=vec4(.5*(r-l-t+b),0.,0.,1.);
}`,us=An+`
uniform sampler2D uVelocity, uCurl;
uniform float uStrength, uDt;
void main(){
  vec2 uv=here();
  float l=texture(uCurl,uv-vec2(uTexel.x,0.)).x,r=texture(uCurl,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uCurl,uv+vec2(0.,uTexel.y)).x,b=texture(uCurl,uv-vec2(0.,uTexel.y)).x,c=texture(uCurl,uv).x;
  vec2 force=.5*vec2(abs(t)-abs(b),abs(r)-abs(l));
  force=force/(length(force)+1e-4)*uStrength*c;
  force.y=-force.y;
  outColor=vec4(clamp(texture(uVelocity,uv).xy+force*uDt,-1000.,1000.),0.,1.);
}`,hs=An+`
uniform sampler2D uVelocity;
void main(){
  vec2 uv=here(),c=texture(uVelocity,uv).xy;
  float l=texture(uVelocity,uv-vec2(uTexel.x,0.)).x,r=texture(uVelocity,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uVelocity,uv+vec2(0.,uTexel.y)).y,b=texture(uVelocity,uv-vec2(0.,uTexel.y)).y;
  if(uv.x-uTexel.x<0.)l=-c.x;
  if(uv.x+uTexel.x>1.)r=-c.x;
  if(uv.y+uTexel.y>1.)t=-c.y;
  if(uv.y-uTexel.y<0.)b=-c.y;
  outColor=vec4(.5*(r-l+t-b),0.,0.,1.);
}`,fs=An+`
uniform sampler2D uSource;
uniform float uAmount;
void main(){outColor=vec4(texture(uSource,here()).x*uAmount,0.,0.,1.);}`,ds=An+`
uniform sampler2D uPressure, uDivergence;
void main(){
  vec2 uv=here();
  float l=texture(uPressure,uv-vec2(uTexel.x,0.)).x,r=texture(uPressure,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uPressure,uv+vec2(0.,uTexel.y)).x,b=texture(uPressure,uv-vec2(0.,uTexel.y)).x;
  outColor=vec4((l+r+b+t-texture(uDivergence,uv).x)*.25,0.,0.,1.);
}`,ms=An+`
uniform sampler2D uPressure, uVelocity;
void main(){
  vec2 uv=here();
  float l=texture(uPressure,uv-vec2(uTexel.x,0.)).x,r=texture(uPressure,uv+vec2(uTexel.x,0.)).x;
  float t=texture(uPressure,uv+vec2(0.,uTexel.y)).x,b=texture(uPressure,uv-vec2(0.,uTexel.y)).x;
  outColor=vec4(texture(uVelocity,uv).xy-vec2(r-l,t-b),0.,1.);
}`,ps=An+`
uniform sampler2D uVelocity;
uniform float uDt, uDissipation;
void main(){
  vec2 uv=here();
  vec2 back=uv-uDt*texture(uVelocity,uv).xy*uTexel;
  outColor=vec4(texture(uVelocity,back).xy/(1.+uDissipation*uDt),0.,1.);
}`;el=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uSource;
uniform int uLevel;
float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
`,gs=`${el}
uniform ivec2 uSize;
out vec4 o;
void main(){
  int ring=max(1,int(floor(float(min(uSize.x,uSize.y))*.03+.5)));
  float clear=0.,sum=0.,square=0.,count=0.;
  for(int y=0;y<128;y++){
    if(y>=uSize.y)break;
    for(int x=0;x<128;x++){
      if(x>=uSize.x)break;
      vec4 c=texelFetch(uSource,ivec2(x,y),uLevel);
      if(c.a*255.<249.5)clear+=1.;
      if(x>=ring&&y>=ring&&x<uSize.x-ring&&y<uSize.y-ring)continue;
      float l=lum(c.rgb);sum+=l;square+=l*l;count+=1.;
    }
  }
  float ground=sum/max(1.,count);
  o=vec4(clear/float(uSize.x*uSize.y),ground,sqrt(max(0.,square/max(1.,count)-ground*ground)),1.);
}`,vs=`${el}
uniform sampler2D uStats;
out vec4 o;
void main(){
  vec4 stats=texelFetch(uStats,ivec2(0),0);
  vec4 c=texelFetch(uSource,ivec2(gl_FragCoord.xy),uLevel);
  if(stats.x>.01){o=vec4(0.,0.,0.,c.a);return;}
  if(stats.z>=.07){o=vec4(1.,0.,0.,1.);return;}
  float t=clamp((abs(lum(c.rgb)-stats.y)-.035)/.12,0.,1.);
  o=vec4(0.,0.,0.,t*t*(3.-2.*t));
}`,lo=new WeakMap,Qn=new Set,Ci=new Set,Tn=0,xo=0,Pi=null,ca=120,tl=new Float64Array(ca),Jn=0,nl=(e=Jn)=>{let n=Math.min(e,Jn),t=new Array(n);for(let a=0;a<n;a++)t[a]=tl[(kr-n+a)%ca];return t},Yn=0,kr=0,Tr=1,Kr=0,Di=0;rl=()=>Tr;Ui=1e3/60,Ii=-1/0;Fr=new Set,yo=new Set,Mo=new Set,bo=new Set,wo=new Set,so=!1,Bi=null,Qr=null,Jr=null,vr=null,Oi=e=>{let n=null;for(let t of Fr){if(t.target===window){(!t.near||t.near()||t.inside)&&t.move(e);continue}n??(n=e.composedPath()),n.includes(t.target)?(t.inside=!0,t.move(e)):t.inside&&(t.inside=!1,t.leave())}},ys=()=>{for(let e of Fr)e.inside=!1,e.leave()},Ms=()=>{for(let e of[...yo])e()},bs=()=>{for(let e of[...Mo])e()},Ni=()=>{for(let e of[...bo])e()},ws=e=>{for(let n of[...wo])n(e)};Zn=(e,n)=>(e.add(n),Gi(),()=>{e.delete(n)&&Gi()});Eo=e=>Zn(yo,e),To=e=>Zn(Mo,e),fa=e=>Zn(bo,e),xr=new Map,jn=null,co=new Map,il=e=>n=>{for(let t of n)for(let a of[...e.get(t.target)??[]])a(t)},ll=(e,n,t)=>{let a=e.get(n);return a?(a.add(t),!1):(e.set(n,new Set([t])),!0)},sl=(e,n,t)=>{let a=e.get(n);return!(!a?.delete(t)||a.size)&&(e.delete(n),!0)};Xi=new WeakMap;Es=268435456,Zr=[1,.85,.7,.58,.5],hl=class{constructor(e,n){this.gl=e,this.onChange=n,this.level=0,this.overloaded=!1,this.queries=[],this.open=null,this.drew=!1,this.gpuMs=[],this.cpuMs=[],this.changedAt=0,this.checkedAt=-1/0,this.frameNo=0,this.timer=e.getExtension("EXT_disjoint_timer_query_webgl2")}begin(){if(!this.drew&&(this.drew=!0,this.timer&&!this.open&&this.queries.length<4&&!(7&this.frameNo++))){let e=this.gl.createQuery();e&&(this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT,e),this.open=e)}}end(e,n){let t=this.gl,a=this.timer;if(this.drew&&(this.cpuMs.push(n),this.cpuMs.length>60&&this.cpuMs.shift(),a&&this.open&&(t.endQuery(a.TIME_ELAPSED_EXT),this.queries.push({query:this.open,frame:e}),this.open=null)),this.drew=!1,a&&this.queries.length&&t.getQueryParameter(this.queries[0].query,t.QUERY_RESULT_AVAILABLE)){let o=t.getParameter(a.GPU_DISJOINT_EXT);for(;this.queries.length&&t.getQueryParameter(this.queries[0].query,t.QUERY_RESULT_AVAILABLE);){let{query:l}=this.queries.shift();o||(this.gpuMs.push(t.getQueryParameter(l,t.QUERY_RESULT)/1e6),this.gpuMs.length>60&&this.gpuMs.shift()),t.deleteQuery(l)}}this.adapt(e)}skip(){this.drew=!1}reset(){this.queries=[],this.open=null,this.gpuMs=[],this.cpuMs=[]}adapt(e){if(e-this.checkedAt<250)return;this.checkedAt=e;let n=al(),t=this.gpuMs.length>=5&&Math.min(...this.gpuMs.slice(-5))>1.5*n,a=this.gpuMs.length>=10||t?this.gpuMs:null,o;if(a)o=a.slice().sort((c,i)=>c-i)[Math.floor(.75*a.length)]/n;else{if(Jn<30||this.cpuMs.length<10)return;let c=nl(30).sort((u,m)=>u-m),i=this.cpuMs.slice().sort((u,m)=>u-m)[this.cpuMs.length>>1];o=c[Math.floor(.75*c.length)]/n>1.6&&i<.5*n?1:.5}if(this.overloaded=o>.8&&this.atMinimum,e-this.changedAt<(o>.8?800:4e3))return;let l=this.level;o>2?l=Zr.length-1:o>.8&&l<Zr.length-1?l++:o<.3&&l>0&&l--,l!==this.level&&(this.level=l,this.changedAt=e,this.gpuMs=[],this.cpuMs=[],this.onChange())}get scale(){return Zr[this.level]}get atMinimum(){return this.level===Zr.length-1}},Ts=class{constructor(){this.lost=!1,this.programs=new Map,this.atlases=new Map,this.vertex=null,this.vao=null,this.clients=new Set,this.parallel=null,this.lostTimer=0,this.renderer="",this.forgetState=()=>{},this.onLost=e=>{e.preventDefault(),this.lost=!0,this.forgetState(),this.reset();for(let n of[...this.clients])n.lost();clearTimeout(this.lostTimer),this.lostTimer=setTimeout(()=>{if(this.lost){this.canvas.removeEventListener?.("webglcontextlost",this.onLost),this.canvas.removeEventListener?.("webglcontextrestored",this.onRestored);try{this.create()}catch{return}this.restored()}},1e3)},this.onRestored=()=>{clearTimeout(this.lostTimer),this.lost=!1,this.forgetState(),this.restored()},this.idleTimer=0,this.create()}create(){let e=null,n=null,t={alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!0,powerPreference:"high-performance"};if(typeof document<"u"&&(e=document.createElement("canvas"),n=e.getContext("webgl2",t)),!n&&typeof OffscreenCanvas=="function")try{e=new OffscreenCanvas(1,1),n=e.getContext("webgl2",t)}catch{n=null}if(!n||!e)throw new Error("WebGL2 is not available for the glyph field.");this.canvas=e,this.gl=n,this.forgetState=ul(n),this.lost=!1,e.width=e.height=1,this.parallel=n.getExtension("KHR_parallel_shader_compile");let a=this.frames?.level??0;this.frames=new hl(n,()=>{for(let c of[...this.clients])c.rescale()}),this.frames.level=a;let o=n.getExtension("WEBGL_debug_renderer_info");this.renderer=String(n.getParameter(o?o.UNMASKED_RENDERER_WEBGL:n.RENDERER)??""),e.addEventListener?.("webglcontextlost",this.onLost),e.addEventListener?.("webglcontextrestored",this.onRestored);let l=!n.getExtension("EXT_color_buffer_float")&&!n.getExtension("EXT_color_buffer_half_float");this.program(Zi(l)),this.program(vo(0))}restored(){for(let e of[...this.clients])e.restored()}reset(){this.programs.clear(),this.atlases.clear(),this.vertex=null,this.vao=null,this.frames.reset()}join(e){this.clients.add(e),clearTimeout(this.idleTimer)}leave(e){this.clients.delete(e),this.clients.size?this.fit():(this.lost||(this.canvas.width=this.canvas.height=1,this.frames.level=0),clearTimeout(this.idleTimer),this.idleTimer=setTimeout(()=>{this.clients.size||this.dispose()},3e3))}dispose(){if(clearTimeout(this.lostTimer),this.canvas.removeEventListener?.("webglcontextlost",this.onLost),this.canvas.removeEventListener?.("webglcontextrestored",this.onRestored),!this.lost)try{this.gl.getExtension("WEBGL_lose_context")?.loseContext()}catch{}this.reset(),mn===this&&(mn=null)}program(e){let n=this.programs.get(e);if(n)return n;let t=this.gl,a=(i,u)=>{let m=t.createShader(i);return t.shaderSource(m,u),t.compileShader(m),m};this.vertex??(this.vertex=a(t.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`));let o=t.createProgram(),l=a(t.FRAGMENT_SHADER,e);t.attachShader(o,this.vertex),t.attachShader(o,l),t.linkProgram(o);let c={program:o,locations:null,fragment:l};return this.programs.set(e,c),c}linked(e,n=!1){if(e.locations)return!0;let t=this.gl;if(!n&&this.parallel&&!t.getProgramParameter(e.program,this.parallel.COMPLETION_STATUS_KHR))return!1;if(!t.getProgramParameter(e.program,t.LINK_STATUS)){if(t.isContextLost())return!1;throw new Error(e.fragment&&t.getShaderInfoLog(e.fragment)||t.getProgramInfoLog(e.program)||"Glyph field program failed to link.")}let a={};for(let o=t.getProgramParameter(e.program,t.ACTIVE_UNIFORMS)-1;o>=0;o--){let l=t.getActiveUniform(e.program,o).name.replace(/\[0\]$/,"");a[l]=t.getUniformLocation(e.program,l)}return e.locations=a,!0}get canCompileInParallel(){return!!this.parallel}vertexArray(){return this.vao??(this.vao=this.gl.createVertexArray())}atlas(e,n,t){let a=this.atlases.get(e);if(a)a.refs||(this.atlases.delete(e),this.atlases.set(e,a));else{let o=this.gl,l=o.createTexture();o.bindTexture(o.TEXTURE_2D,l);for(let[c,i]of[[o.TEXTURE_MIN_FILTER,o.NEAREST],[o.TEXTURE_MAG_FILTER,o.NEAREST],[o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE],[o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE]])o.texParameteri(o.TEXTURE_2D,c,i);a={key:e,texture:l,refs:0,final:!1,users:new Set,bytes:0},this.atlases.set(e,a),this.paintAtlas(a,n)}return a.refs++,a.users.add(t),a}hasAtlas(e){return this.atlases.has(e)}paintAtlas(e,n){let t=this.gl,{image:a,final:o}=n();t.bindTexture(t.TEXTURE_2D,e.texture),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,t.RGBA,t.UNSIGNED_BYTE,a),e.bytes=a.width*a.height*4,e.final=o;for(let l of[...e.users])l()}releaseAtlas(e,n){e&&e.users.delete(n)&&(--e.refs>0||this.evictAtlases())}evictAtlases(){let e=[...this.atlases.values()].filter(t=>!t.refs),n=e.length-32;for(let t of e){if(n<=0&&!this.overBudget)break;n--,this.atlases.delete(t.key),this.lost||this.gl.deleteTexture(t.texture)}}fit(){if(this.lost)return;let e=1,n=1;for(let o of this.clients){let[l,c]=o.size();e=Math.max(e,l),n=Math.max(n,c)}let t=this.canvas,a=o=>256*Math.ceil(o/256);t.width*t.height>a(e)*a(n)*2&&(t.width=a(e),t.height=a(n))}get bytes(){let e=this.canvas.width*this.canvas.height*4*2;for(let n of this.clients)e+=n.bytes();for(let n of this.atlases.values())e+=n.bytes;return e}get overBudget(){return this.bytes>Es}get roomy(){return this.bytes<2281701376e-1}begin(e,n){let t=this.canvas;if(t.width<e||t.height<n){let a=o=>256*Math.ceil(o/256);t.width=Math.max(t.width,a(e)),t.height=Math.max(t.height,a(n))}this.frames.begin()}present(e,n,t){e.globalCompositeOperation="copy",e.imageSmoothingEnabled=!1,e.drawImage(this.canvas,0,this.canvas.height-t,n,t,0,0,n,t)}endFrame(e){this.lost?this.frames.skip():this.frames.end(e,performance.now()-xo)}get level(){return this.frames.level}get overloaded(){return this.frames.overloaded}get scale(){return this.frames.scale}get atMinimum(){return this.frames.atMinimum}},mn=null,qi=!1;fl=()=>mn,dl=new WeakSet,ml=e=>dl.has(e),ks=/^[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]|^[\u{20000}-\u{3fffd}]/u,pl=e=>ks.test(e),Rs=class{constructor(e,n,t){this.previous=null,this.peak=0,this.width=e,this.height=n,this.span=t??Math.min(e,n);let a=e*n;this.pixels=new Uint8Array(4*a),this.signal=new Float32Array(a),this.offsetX=new Float32Array(a),this.offsetY=new Float32Array(a),this.driftX=new Float32Array(a),this.driftY=new Float32Array(a),this.u=new Float32Array(a),this.v=new Float32Array(a),this.ink=new Float32Array(a),this.a=new Float32Array(a),this.b=new Float32Array(a),this.c=new Float32Array(a),this.pressure=new Float32Array(a),this.pressureNext=new Float32Array(a),this.divergence=new Float32Array(a),this.curl=new Float32Array(a)}get active(){return this.peak>2e-4}clear(){for(let e of[this.u,this.v,this.ink,this.a,this.b,this.c,this.pressure,this.pressureNext,this.divergence,this.curl,this.signal,this.pixels,this.offsetX,this.offsetY,this.driftX,this.driftY])e.fill(0);this.previous=null,this.peak=0}leave(){this.previous=null}move(e,n,t,a=performance.now()){if(!Number.isFinite(e+n+t+a))return;e=Math.max(0,Math.min(1,e)),n=Math.max(0,Math.min(1,n)),t=Math.max(.1,Math.min(1,t));let o=this.previous;if(this.previous={x:e,y:n,time:a},!o)return;let l=(e-o.x)*(this.width-1),c=(n-o.y)*(this.height-1),i=Math.hypot(l,c);if(i<.001)return;let u=this.span,m=a>o.time?Math.max(1/240,(a-o.time)/1e3):1/60,h=Math.min(12,i/u/m),w=1-Math.exp(-h/2.2),E=u*(.022+.075*t)*(.65+.95*w),x=Math.min(128,Math.max(1,Math.ceil(i/(.4*E)))),d=i/E*(.32+.22*w)/x,g=l/i,O=c/i,r=-O,H=g,fe=i*(2+18*w)/x;for(let A=0;A<x;A++){let j=(A+.5)/x,Ae=(o.x+(e-o.x)*j)*(this.width-1),Ue=(o.y+(n-o.y)*j)*(this.height-1),Je=Math.max(1,Math.floor(Ae-3*E)),Ie=Math.min(this.width-2,Math.ceil(Ae+3*E)),z=Math.max(1,Math.floor(Ue-3*E)),He=Math.min(this.height-2,Math.ceil(Ue+3*E));for(let Se=z;Se<=He;Se++)for(let U=Je;U<=Ie;U++){let I=((U-Ae)*g+(Se-Ue)*O)/E,me=((U-Ae)*r+(Se-Ue)*H)/E,Ze=Math.exp(-I*I*.65-me*me*1.7),Ce=Se*this.width+U;this.ink[Ce]=1-(1-this.ink[Ce])*Math.exp(-Ze*d);let ze=1-me*me*.55,Ye=I*me*.7;this.u[Ce]=Math.max(-80,Math.min(80,this.u[Ce]+(g*ze+r*Ye)*Ze*fe)),this.v[Ce]=Math.max(-80,Math.min(80,this.v[Ce]+(O*ze+H*Ye)*Ze*fe))}}this.peak=1}read(e,n,t){let a=0|(n=Math.max(.5,Math.min(this.width-1.5,n))),o=0|(t=Math.max(.5,Math.min(this.height-1.5,t))),l=n-a,c=t-o,i=o*this.width+a;return(e[i]*(1-l)+e[i+1]*l)*(1-c)+(e[i+this.width]*(1-l)+e[i+this.width+1]*l)*c}sample(e,n){return this.read(this.signal,e*(this.width-1),n*(this.height-1))}displacement(e,n,t){t[0]=this.read(this.offsetX,e*(this.width-1),n*(this.height-1)),t[1]=this.read(this.offsetY,e*(this.width-1),n*(this.height-1))}step(e){if(!this.active||!Number.isFinite(e))return;let n=Math.max(0,Math.min(.05,e)),t=this.width,a=this.height;for(;n>1e-7;){let o=Math.min(.016666666666666666,n);n-=o;let l=Math.exp(-1.9*o),c=Math.exp(-3.2*o);for(let u=1;u<a-1;u++)for(let m=1;m<t-1;m++){let h=u*t+m,w=Math.max(.5,Math.min(t-1.5,m-this.u[h]*o)),E=Math.max(.5,Math.min(a-1.5,u-this.v[h]*o)),x=0|w,d=0|E,g=w-x,O=E-d,r=d*t+x,H=(1-g)*(1-O),fe=g*(1-O),A=(1-g)*O,j=g*O;this.a[h]=(this.u[r]*H+this.u[r+1]*fe+this.u[r+t]*A+this.u[r+t+1]*j)*l,this.b[h]=(this.v[r]*H+this.v[r+1]*fe+this.v[r+t]*A+this.v[r+t+1]*j)*l,this.c[h]=(this.ink[r]*H+this.ink[r+1]*fe+this.ink[r+t]*A+this.ink[r+t+1]*j)*c}[this.u,this.a]=[this.a,this.u],[this.v,this.b]=[this.b,this.v],[this.ink,this.c]=[this.c,this.ink];for(let u=1;u<a-1;u++)for(let m=1;m<t-1;m++){let h=u*t+m;this.curl[h]=.5*(this.v[h+1]-this.v[h-1]-this.u[h+t]+this.u[h-t])}for(let u=1;u<a-1;u++)for(let m=1;m<t-1;m++){let h=u*t+m,w=Math.abs(this.curl[h+1])-Math.abs(this.curl[h-1]),E=Math.abs(this.curl[h+t])-Math.abs(this.curl[h-t]),x=Math.hypot(w,E)+1e-4,d=this.curl[h]*o*10,g=Math.hypot(this.u[h],this.v[h]);this.u[h]+=E/x*d,this.v[h]-=w/x*d;let O=Math.min(1,g/(Math.hypot(this.u[h],this.v[h])+1e-6));this.u[h]*=O,this.v[h]*=O,this.divergence[h]=-.5*(this.u[h+1]-this.u[h-1]+this.v[h+t]-this.v[h-t])}this.pressure.fill(0);for(let u=0;u<4;u++){for(let m=1;m<a-1;m++)for(let h=1;h<t-1;h++){let w=m*t+h;this.pressureNext[w]=.25*(this.divergence[w]+this.pressure[w-1]+this.pressure[w+1]+this.pressure[w-t]+this.pressure[w+t])}[this.pressure,this.pressureNext]=[this.pressureNext,this.pressure]}let i=0;for(let u=1;u<a-1;u++)for(let m=1;m<t-1;m++){let h=u*t+m;this.u[h]=Math.max(-80,Math.min(80,this.u[h]-.5*(this.pressure[h+1]-this.pressure[h-1]))),this.v[h]=Math.max(-80,Math.min(80,this.v[h]-.5*(this.pressure[h+t]-this.pressure[h-t]))),this.driftX[h]+=(3.6*this.u[h]-58*this.offsetX[h]-12*this.driftX[h])*o,this.driftY[h]+=(3.6*this.v[h]-58*this.offsetY[h]-12*this.driftY[h])*o,this.offsetX[h]=Math.max(-2,Math.min(2,this.offsetX[h]+this.driftX[h]*o)),this.offsetY[h]=Math.max(-2,Math.min(2,this.offsetY[h]+this.driftY[h]*o)),this.signal[h]=1-Math.exp(.06*-Math.hypot(this.u[h],this.v[h])-.16*this.ink[h]),i=Math.max(i,this.signal[h])}this.peak=i}if(this.active)for(let o=0;o<this.ink.length;o++){let l=Math.round(65535*Math.min(1,this.signal[o]));this.pixels[4*o]=l>>>8,this.pixels[4*o+1]=255&l,this.pixels[4*o+2]=Math.round(128+63.5*this.offsetX[o]),this.pixels[4*o+3]=Math.round(128+63.5*this.offsetY[o])}else this.clear()}};uo=new Float32Array(0);yr=11,Vt=e=>Math.max(0,Math.min(1,e)),ve=(e,n,t)=>{let a=Vt((t-e)/(n-e));return a*a*(3-2*a)};As=class{constructor(e){this.n=e,this.arrays=[],this.next=0}take(e){this.next===this.arrays.length&&this.arrays.push(new Float32Array(this.n));let n=this.arrays[this.next++];return e?n.set(e):n.fill(0),n}reset(){this.next=0}},ea=null;$n=(e,n,t)=>{let a=Math.max(0,Math.min(1,(t-e)/(n-e)));return a*a*(3-2*a)},Ss=class{constructor(e,n){this.base=40,this.mass=0,this.calm=0,this.drift=[0,0],this.fade=3,this.age=0,this.peak=0,this.front=0,this.live=!1,this.bins=new Uint32Array(64),this.spare=new Float32Array(0),this.cols=Math.max(3,0|e),this.rows=Math.max(3,0|n);let t=this.cols*this.rows;this.h=new Float32Array(t),this.p=new Float32Array(t),this.speed=new Float32Array(t).fill(1),this.damp=new Float32Array(t).fill(1),this.wall=new Float32Array(t),this.trace=new Float32Array(t)}clear(){this.h.fill(0),this.p.fill(0),this.trace.fill(0),this.live=!1,this.peak=0}drop(e,n,t=1,a=3){let{cols:o,rows:l,h:c,p:i}=this,u=Math.max(1,a),m=Math.ceil(3*u);for(let h=Math.max(1,Math.floor(n-m));h<Math.min(l-1,Math.ceil(n+m));h++)for(let w=Math.max(1,Math.floor(e-m));w<Math.min(o-1,Math.ceil(e+m));w++){let E=w-e,x=h-n,d=(E*E+x*x)/(u*u),g=t*(1-d)*Math.exp(-d),O=h*o+w;c[O]+=g,i[O]+=g}this.age=0,this.live=!0,this.peak=Math.max(this.peak,t),this.front=Math.max(this.front,t)}step(e,n=1){if(!(this.live&&e>0))return this.live;e=Math.min(.05,e),this.age+=e;let{cols:t,rows:a,speed:o,damp:l,wall:c,trace:i}=this,u=Math.max(0,this.base*n),m=0;for(let z=0;z<o.length;z++)o[z]>m&&(m=o[z]);let h=Math.max(1,Math.min(8,Math.ceil(u*e*Math.sqrt(m)/.6))),w=this.calm,E=e/h,x=u*E*(u*E),d=this.mass*E*E,g=this.h,O=this.p;for(let z=0;z<h;z++){for(let Se=1;Se<a-1;Se++)for(let U=1,I=Se*t+1;U<t-1;U++,I++){let me=g[I],Ze=g[I-1]+g[I+1]+g[I-t]+g[I+t]-4*me,Ce=i[I],ze=Ce>.02?Math.max(0,1-Math.abs(me)/Ce):0,Ye=w*ze*ze*E,Ee=1-Math.min(.5,l[I]*E+Ye);O[I]=(me+(me-O[I])*Ee+x*o[I]*Ze-d*me)*(1-c[I])*(1-Math.min(.5,.5*Ye))}let He=g;g=O,O=He}this.h=g,this.p=O;let r=this.drift[0]*e,H=this.drift[1]*e;(r||H)&&(this.carry(g,r,H),this.carry(O,r,H));for(let z=0;z<t;z++)g[z]=.5*g[t+z],g[(a-1)*t+z]=.5*g[(a-2)*t+z];for(let z=0;z<a;z++)g[z*t]=.5*g[z*t+1],g[z*t+t-1]=.5*g[z*t+t-2];let fe=Math.exp(-e*this.fade),A=0;for(let z=0;z<g.length;z++){let He=Math.abs(g[z]);He>A&&(A=He);let Se=i[z]*fe;i[z]=He>=Se?He:Se<1e-4?0:Se}this.peak=A;let j=this.bins.fill(0),Ae=.05*A,Ue=0;for(let z=0;z<g.length;z++)g[z]>Ae&&(j[Math.min(63,g[z]/A*64|0)]++,Ue++);let Je=0,Ie=63;for(;Ie>0&&(Je+=j[Ie],!(Je>=.08*Ue));Ie--);return this.front=Math.max(.15*A,(Ie+1)/64*A),!(A<.004)||(this.clear(),!1)}carry(e,n,t){let{cols:a,rows:o}=this;this.spare.length!==e.length&&(this.spare=new Float32Array(e.length));let l=this.spare;for(let c=0,i=0;c<o;c++){let u=Math.min(o-1.001,Math.max(0,c-t)),m=0|u,h=u-m;for(let w=0;w<a;w++,i++){let E=Math.min(a-1.001,Math.max(0,w-n)),x=0|E,d=E-x,g=m*a+x;l[i]=(e[g]*(1-d)+e[g+1]*d)*(1-h)+(e[g+a]*(1-d)+e[g+a+1]*d)*h}}e.set(l)}slope(e,n){let{h:t,cols:a}=this,o=t.length;return n[0]=.5*(t[Math.min(o-1,e+1)]-t[Math.max(0,e-1)]),n[1]=.5*(t[Math.min(o-1,e+a)]-t[Math.max(0,e-a)]),n}};Ls=["none","flow","orb","drift","swell","caustics","contour","aurora","ripple","halo","interference","mesh","cascade","constellation"],Kn=["glyph","dot","pixel","mosaic","lego","voxel","disco","dither","hex","led","cmyk","stipple","engraving","crosshatch","woodblock","risograph","pointillism","inlay","tick","bayer"],_s=[{value:"fluid",label:"Fluid",description:"An ink-in-water wake that bends the image and swirls the characters."},{value:"lantern",label:"Lantern",description:"A soft light follows the pointer and lifts the characters it passes, without distortion."},{value:"trail",label:"Trail",description:"The Asciify Trail: in the wake, sparse characters fill in and dense ones open up, then settle. No distortion."},{value:"loupe",label:"Loupe",description:"A glass loupe glides after the pointer and magnifies the characters it covers."},{value:"reveal",label:"Reveal",description:"Under a soft spotlight the characters take the source image's own colours. Best over a photo or video in one ink."},{value:"none",label:"Off",description:"The field stays still under the pointer."}],Cs={radius:.13,strength:.5,trail:.45,follow:12},Ps={bloom:0,bloomRadius:2,scanlines:0,grain:0,chroma:0,curvature:0},Ds={strength:.55,radius:.45},dn={radius:.075,force:1,dissipation:1.6,refraction:.03,glow:.55,resolution:128,curl:24},Us={charset:" .,:-=+*#%@",cellSize:12,cellAspect:1,cellFit:"pixel",font:'ui-monospace, "SF Mono", Menlo, Consolas, monospace',fontWeight:500,glyphScale:.8,mark:"glyph",dotScale:.9,markAngle:-35,accents:0,shuffle:0,sample:"area",linePitch:.5,lineWeight:1,sparkle:0,textRepeat:"flow",glyphOrder:"tone",color:"ink",ink:"#f3ba32",highlight:"auto",background:"transparent",brightness:0,contrast:1,gamma:1,invert:!1,levels:"auto",blend:"auto",saturation:1.1,ramp:[],shade:.5,backdrop:0,fit:"cover",focus:{x:.5,y:.5},vignette:0,drift:0,scene:"flow",scale:1,clear:!1,speed:1,hover:"fluid",fluid:dn,lantern:Cs,trail:Ds,post:Ps,scope:"all",tap:"surface",maxPixelRatio:2,respectReducedMotion:!0},Le=(e,n,t,a)=>typeof e=="number"&&Number.isFinite(e)?Math.min(t,Math.max(n,e)):a,sa=(e,n)=>typeof e=="string"&&/^#([\da-f]{3}|[\da-f]{6})$/i.test(e.trim())?e.trim().toLowerCase():n,zi=/^[\u0020-\u007e\u00a0-\u02ff\u0370-\u0482\u048a-\u052f\u2010-\u20cf\u2100-\u2bff]*$/;Mr=new Map;Bs=(e,n,t)=>{let a=Kn.includes(e)?e:n;return(a==="glyph"||a==="inlay")&&Is(t)},Os=(e,n)=>{if(!Array.isArray(e))return n;let t=e.map(a=>sa(a,"")).filter(Boolean).slice(0,6);return t.length>=2?t:[]};br=e=>e.hover!=="fluid"||e.fluid?e.hover:"none";Gs=/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i,ji=/swiftshader|llvmpipe|softpipe|software|basic render/i;$i=new WeakMap;qs=[new Float64Array(1),new Float64Array(2),new Float64Array(3),new Float64Array(4)],Lr=(e,n,t,a)=>{let o=a!==void 0?4:t!==void 0?3:n!==void 0?2:1,l=qs[o-1];return l[0]=e,o>1&&(l[1]=n),o>2&&(l[2]=t),o>3&&(l[3]=a),l},Re=(e,n,t)=>{n&&Rn(n,Lr(t))&&e.uniform1f(n,t)},Ut=(e,n,t)=>{n&&Rn(n,Lr(t))&&e.uniform1i(n,t)},Wt=(e,n,t,a)=>{n&&Rn(n,Lr(t,a))&&e.uniform2f(n,t,a)},En=(e,n,t,a,o,l)=>{n&&Rn(n,Lr(t,a,o,l))&&e.uniform4f(n,t,a,o,l)},wr=(e,n,t)=>{n&&Rn(n,t)&&e.uniform3fv(n,t)},mo=(e,n,t)=>{n&&Rn(n,t)&&e.uniform4fv(n,t)},po=0,oa={alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance"},Ao=(e,n)=>`${e.fontWeight} ${Math.max(1,n.height*e.glyphScale)}px ${e.font}`,vl=(e,n)=>`${Ro(e.charset).join("")}\0${Ao(e,n)}\0${n.width}x${n.height}x${n.columns}`;Hs=(e,n,t)=>da(e,n,t),zs=e=>yl(e);Yi=()=>{};Ws=/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i,Ki=null;ia=e=>{let{source:n,onError:t,effects:a,interactionTarget:o,worker:l,label:c,...i}=e;return i};El={gravity:$s,ripple:Ys,scatter:Ks}});function Do(e){if(e)return Object.prototype.hasOwnProperty.call(_o,e)?_o[e].chars:e.startsWith(" ")?e:" "+e}function Ur(e,n){let t=Do(n);if(!t)return e;if(_r(e.mark))return{...e,charset:t,...Po(t,e)};let a={...e,...tc(e)};return{...a,mark:"glyph",charset:t,...Po(t,a)}}function wa(e,n=e.getBoundingClientRect()){if(e.isConnected===!1||typeof e.getClientRects=="function"&&e.getClientRects().length===0)return 1/0;let t=n.bottom<0?-n.bottom:n.top-Uo();return t>0?t:0}function rc(){try{let e=Pr?.querySelectorAll?.("dialog:modal");return e?.length?e[e.length-1]:null}catch{return null}}function Cl(e,n){if(e.eager)return void(e.wanted=!0);let t=Uo(),a=wa(e.host,n);!t||a<=2*t?e.wanted=!0:a>3*t&&(e.wanted=!1)}function oc(e){let n=!1;for(let t of e)if(t?.target)for(let a of Bt)a.host===t.target&&(Cl(a,t.boundingClientRect??void 0),n=!0);n&&nr()}function ic(e,n){return!n||!Ea||e.getBoundingClientRect().top>0==Ea>0?n:2*n}function Io(){er||typeof requestIdleCallback!="function"||(er=requestIdleCallback(lc,{timeout:2e3}))}function lc(e){er=0;let n=[...Bt].filter(t=>!t.live&&t.prewarm&&!Co.has(t)).sort((t,a)=>wa(t.host)-wa(a.host));for(let t of n){if(e.timeRemaining()<2&&!e.didTimeout)return void Io();Co.add(t);try{t.prewarm()}catch{}}}function sc(e){Pr!==e.doc&&(Pr=e.doc,Bt.clear(),xa=ya=Ma=Ea=0,Cr=-1e9,ba=typeof scrollY=="number"?scrollY:0),Pl(Pr),Bt.add(e);let n=(function(){let t=typeof IntersectionObserver=="function"?IntersectionObserver:null;if(!t)return null;if(pn?.ctor!==t){pn?.list.forEach(a=>a.disconnect()),pn={ctor:t,list:["200% 0px","300% 0px","0px"].map(a=>new t(oc,{rootMargin:a}))};for(let a of Bt)pn.list.forEach(o=>o.observe(a.host))}return pn.list})();n?.forEach(t=>t.observe(e.host)),n?Cl(e):e.wanted=!0,nr(),e.live||Io()}function nr(e=!1){if(Fo)So=!0;else{Fo=!0;try{do{So=!1;let n=Lo(),t=nc();(e||(t===null?n-Cr>16||n<Cr:t!==Cr))&&(Cr=t??n,ya=Ma=0);for(let d of Bt)d.host.isConnected===!1&&(d.wanted=!1);for(let d of Bt)d.live&&!d.wanted&&d.release();let a=[...Bt].filter(d=>d.live&&!d.shared),o=rc(),l=d=>!!o&&!o.contains(d.host),c=d=>wa(d.host)+(l(d)?ac:0),i=d=>d.eager&&!l(d),u=()=>a.filter(d=>d.live&&!d.shared).map(d=>[d,c(d)+(i(d)?0:1e9)]).sort((d,g)=>g[1]-d[1]);for(let d=a.length-kl,g=d>0?u():[];d>0;d--)g.shift()?.[0].release();let m=fl(),h=1*Uo(),w=()=>[...Bt].filter(d=>d.live&&d.shared&&c(d)>h).sort((d,g)=>c(g)-c(d));if(m?.overBudget)for(let d of w()){if(!m.overBudget)break;d.release()}let E=[...Bt].filter(d=>d.wanted&&!d.live).map(d=>[d,d.eager?-1:c(d)]).map(([d,g])=>[d,g,g>0?ic(d.host,g):g]).sort((d,g)=>d[2]-g[2]),x=0;for(let[d,g]of E){if(!Bt.has(d)||d.live)continue;if(m&&!m.roomy){let r=w()[0];if(!r||c(r)<=c(d)||(r.release(),!m.roomy))break}if(!d.eager&&(ya>=4||Ma>=2)&&(!e||x)){xa||(xa=requestAnimationFrame(()=>{xa=0,nr(!0)}));break}if(a.filter(r=>r.live&&!r.shared).length>=kl){let r=u()[0]?.[0];if(!r||(i(r)?!d.eager||c(r)<=c(d):!d.eager&&c(r)<=g))break;r.release()}let O=Lo();d.mount(),ya+=Lo()-O,x++,d.eager||Ma++,d.live&&!d.shared&&a.push(d)}}while(So)}finally{Fo=!1}}}function uc(e,n=Dl){let t=`${n}\0${e}`,a=Fl.get(t);if(a)return a;let o={max:1,mean:1};try{let l=typeof document>"u"?null:Object.assign(document.createElement("canvas"),{width:48,height:48}).getContext("2d",{willReadFrequently:!0});if(l&&typeof l.getImageData=="function"){l.font=`500 36px ${n}`,l.textAlign="center",l.textBaseline="middle";let c=E=>{l.clearRect(0,0,48,48),l.fillStyle="#000",l.fillText(E,24,25);let x=l.getImageData(0,0,48,48).data,d=0;for(let g=3;g<x.length;g+=4)d+=x[g];return d/255},i=E=>[...E].filter(x=>x.trim()).map(c),u=E=>E.reduce((x,d)=>x+d,0)/Math.max(1,E.length),m=i(e),h=i(cc),w=c("@");m.length&&w>0&&u(h)>0&&(o={max:Math.max(...m)/w,mean:u(m)/u(h)})}}catch{}return Fl.set(t,o),o}function Po(e,n){let{max:t,mean:a}=uc(e,n.font??Dl),o=n.glyphScale??.8,l=n.gamma??1,c=n.fontWeight??500;return t>1.15?{glyphScale:Math.max(.3,o*Math.max(.62,t**-.36)),gamma:l,fontWeight:c}:a>1.5?{glyphScale:Math.max(.3,o*a**-.25),gamma:l,fontWeight:c}:t<.85?{glyphScale:Math.min(1.6,o*Math.min(1.3,t**-.3)),gamma:l,fontWeight:t<.6?Math.max(c,700):c}:{glyphScale:o,gamma:l,fontWeight:c}}function Bo(e,n){for(let t of tr.get(e)?.keys()??[])t.getAttribute("src")!==n&&(t.src=n)}function Oo(e){let n=tr.get(e);tr.delete(e),n?.forEach(t=>t())}function No(e,n,t,a,o){let l=document.createElement("img");l.alt="",l.decoding="async",l.setAttribute("aria-hidden","true"),l.style.cssText=`${t};object-fit:cover`,l.style.opacity="1",l.dataset.asciiPoster="",l.src=n;let c=e.style.getPropertyValue("position"),i=typeof getComputedStyle=="function"&&getComputedStyle(e).position==="static";i&&e.style.setProperty("position","relative");let u=e.style.getPropertyValue("isolation"),m=/z-index:\s*-1/.test(t)&&typeof getComputedStyle=="function"&&getComputedStyle(e).isolation==="auto";m&&e.style.setProperty("isolation","isolate"),o?.parentElement===e?e.insertBefore(l,o):e.appendChild(l);let h=!1,w=()=>{h||(h=!0,l.remove(),tr.get(a)?.delete(l),i&&(c?e.style.setProperty("position",c):e.style.removeProperty("position")),m&&(u?e.style.setProperty("isolation",u):e.style.removeProperty("isolation")))},E=tr.get(a)??new Map;return E.set(l,w),tr.set(a,E),{show(x){l.style.opacity=x?"1":"0"},remove:w}}function Sl(e){let n=document.createElement("canvas");for(let t of e.getAttributeNames?.()??[])t!=="width"&&t!=="height"&&n.setAttribute(t,e.getAttribute(t));return n.style.cssText=e.style.cssText,Object.assign(n.dataset,e.dataset),e.replaceWith?e.replaceWith(n):e.parentElement&&(e.parentElement.insertBefore(n,e),e.remove()),n}function Ul(e){let{host:n,kit:t}=e,a,o=e.canvas,l=null,c=!1,i=!1,u=!1,m=!1,h={},w={},E=e.source,x=!1,d={},g=null,O=null,r=!1,H=null,fe=()=>{},A=!e.ownPoster&&t?.current.poster?No(n,t.current.poster,e.place,t,o):null,j=()=>{if(!ga||t?.current.globalLook===!1||t?.current.charset||!_r(w.mark)&&!e.glyphs||w.glyphOrder!=="scatter"&&!Zs.has(w.charset??"")&&Js.test(w.charset??""))return;let U=ga.style?Qs[ga.style]:void 0,I=U?.mark??(_r(w.mark)?w.mark??"glyph":"glyph"),me=_r(I)?ga.charset||(U&&"charset"in U?U.charset:void 0):void 0;return U||me?{mark:I,charset:me}:void 0},Ae=()=>({...e.glyphs?Object.fromEntries(Object.keys(e.glyphs()).map(U=>[U,w[U]]).filter(([,U])=>U!==void 0)):{},mark:w.mark??"glyph",charset:w.charset??" .,:-=+*#%@",glyphScale:w.glyphScale??.8,gamma:w.gamma??1,fontWeight:w.fontWeight??500}),Ue=U=>{if(!U.charset)return{...Ae(),mark:U.mark};let I=e.glyphs&&!_r(w.mark)?e.glyphs():{};return{...I,mark:U.mark,charset:U.charset,...Po(U.charset,{...w,...I})}},Je=()=>{let U=j(),I=U&&`${U.mark}\0${U.charset??""}`;return I===a?null:(a=I,U?Ue(U):Ae())},Ie={host:n,doc:document,eager:t?.current.lazy===!1,wanted:!1,live:!1,poster:!!A||!!e.ownPoster,mount(){if(i||l)return;c&&(o=e.canvas=Sl(o)),c=!0,w={...e.options(),...h},a=void 0;let U=Je(),I;try{I=wl(o,{...w,...U,...E===void 0?{}:{source:E},onError:()=>{l===I&&z()}})}catch{return void z()}l=I,Ie.live=!0,Ie.shared=ml(o);let me=o;if(Ie.shared)fe=()=>{};else{let Ze=0,Ce=()=>{l===I&&(A?.show(!0),clearTimeout(Ze),Ze=setTimeout(()=>{l===I&&o===me&&(Ie.release(),nr())},1e3))},ze=()=>{clearTimeout(Ze),requestAnimationFrame(()=>requestAnimationFrame(()=>{l===I&&A?.show(!1)}))};me.addEventListener?.("webglcontextlost",Ce),me.addEventListener?.("webglcontextrestored",ze),fe=()=>{clearTimeout(Ze),me.removeEventListener?.("webglcontextlost",Ce),me.removeEventListener?.("webglcontextrestored",ze)}}x&&I.pause(),I.ready.then(()=>{l===I&&(r=!0,A?.show(!1),g?.(),g=O=null)},()=>{}),e.onMount?.(I,o)},release(){if(!l)return;let U=l;l=null,Ie.live=!1,r=!1,fe(),H?.clear(),H=null,d=U.settings,U.destroy(),Ie.shared?i||(o.width=o.width,c=!1):((I=>{try{let me=I.getContext("webgl2");me&&!me.isContextLost?.()&&me.getExtension("WEBGL_lose_context")?.loseContext()}catch{}})(o),i||(o=e.canvas=Sl(o),c=!1)),A?.show(!0),e.onRelease?.()},prewarm(){if(i||l)return;w={...e.options(),...h};let U=j();Ml(o,{...w,...U?Ue(U):{}})}};function z(){u||(u=!0,He(),m||e.onFail())}function He(){i||(i=!0,Ie.release(),(function(U){Bt.delete(U)&&([...Bt].some(I=>I.host===U.host)||pn?.list.forEach(I=>I.unobserve(U.host)),!Bt.size&&pn&&(pn.list.forEach(I=>I.disconnect()),pn=null),Bt.size||(Pl(null),er&&typeof cancelIdleCallback=="function"&&cancelIdleCallback(er),er=0),nr())})(Ie),Tl.delete(Se),o.remove(),u?A?.show(!0):A?.remove())}let Se={relook(){l||(Ce=>{Co.delete(Ce),Bt.has(Ce)&&Io()})(Ie);let U=Je();if(!U||!l)return;let I=l,me=r&&!(t?.current.reducedMotion??(typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches));H?.clear(),H=null,me&&(I.redraw(),H=(function(Ce,ze){if(!Ce.width||!Ce.height||typeof document>"u")return null;let Ye=document.createElement("canvas");Ye.width=Ce.width,Ye.height=Ce.height;let Ee=Ye.getContext("2d");if(!Ee||typeof Ye.animate!="function")return null;try{Ee.drawImage(Ce,0,0)}catch{return null}Ye.setAttribute("aria-hidden","true"),Ye.dataset.asciiSweep="",Ye.style.cssText=ze;let it=document.createElement("span"),st,Pe;it.setAttribute("aria-hidden","true"),it.dataset.asciiSweep="",it.style.cssText=`${ze};right:auto;width:2px;margin-left:-1px;opacity:0;background:var(--ascii-sweep, #f3ba32);box-shadow:0 0 10px 1px color-mix(in srgb, var(--ascii-sweep, #f3ba32) 40%, transparent)`,Ce.after(Ye,it);let k=()=>{st?.cancel(),Pe?.cancel(),Ye.remove(),it.remove()};return{clear:k,reveal(){if(!Ye.isConnected)return;let se={duration:200,delay:40,easing:"cubic-bezier(.23,1,.32,1)",fill:"both"};st=Ye.animate([{clipPath:"inset(0% 0% 0% 0%)"},{clipPath:"inset(0% 0% 0% 100%)"}],se);let Ve=Ce.clientWidth||Ce.getBoundingClientRect().width;Pe=it.animate([{transform:"translateX(0px)",opacity:.35},{opacity:.35,offset:.7},{transform:`translateX(${Ve}px)`,opacity:0}],se),st.onfinish=k}}})(o,e.place)),I.update(U);let Ze=H;Ze&&requestAnimationFrame(()=>requestAnimationFrame(()=>{H===Ze&&l===I?Ze.reveal():Ze.clear()}))}};return{field:{get canvas(){return o},get ready(){return l?l.ready:O??(O=new Promise(U=>{g=U}))},get settings(){return l?.settings??d},update(U){if(h={...h,...U},w={...w,...U},!l)return;let I=Je(),me=j();l.update(me?{...U,...Ue(me)}:I?{...U,...I}:U)},setSource:U=>(E=U,l?l.setSource(U):Promise.resolve()),pointer(U,I){l?.pointer(U,I)},redraw(){l?.redraw()},pulse(U){l?.pulse(U)},play(){x=!1,l?.play()},pause(){x=!0,l?.pause()},resize(){l?.resize()},destroy(){He()}},get canvas(){return o},get live(){return!!l},get failed(){return u},start(){Tl.add(Se),m=!0;try{sc(Ie)}finally{m=!1}},destroy:He}}var _o,Qs,Js,Zs,ec,_r,tc,Ll,_l,Dr,ga,Tl,kl,Bt,pn,Pr,xa,Cr,ya,Ma,Fo,So,nc,Lo,Uo,ac,Rl,Ea,ba,Al,va,Pl,Co,er,Dl,Fl,cc,tr,Ta=wn(()=>{pa();_o={standard:{label:"Classic ASCII",chars:" .:-=+*#%@"},asciify:{label:"Asciify",chars:" .:-=+YCIFSA#@"},minimal:{label:"Minimal",chars:" .:+"},detailed:{label:"Detailed",chars:" .,:;-~=+*xX#%@"},letters:{label:"Letters",chars:" .liLTYCFSAWM"},technical:{label:"Technical",chars:" ._:;+/>=][{}*$#@"},blocks:{label:"Tonal blocks",chars:" \u2591\u2592\u2593\u2588"},braille:{label:"Braille",chars:" \u2801\u2803\u2807\u2847\u28C7\u28E7\u28F7\u28FF"},fish:{label:"Fish",chars:" .'-,:;txoSX%#8@"},kanji:{label:"Kanji (Japanese)",chars:" \u4E00\u4E8C\u4EBA\u5C0F\u5927\u4E2D\u65E5\u672C\u76EE\u7530\u9577\u9593\u8A9E\u66F8\u66DC\u9A5A\u9727"}};Qs={ascii:{mark:"glyph",charset:" .:-=+*#%@"},blocks:{mark:"glyph",charset:" \u2591\u2592\u2593\u2588"},braille:{mark:"glyph",charset:" \u2801\u2803\u2807\u2847\u28C7\u28E7\u28F7\u28FF"},dots:{mark:"dot"},lines:{mark:"glyph",charset:" -\u2550\u256A\u256C"},cross:{mark:"glyph",charset:" \xB7+xX#"},diagonal:{mark:"glyph",charset:" /\u2571\u2573"},diamond:{mark:"glyph",charset:" \xB7\u25C7\u25C8\u25C6"},mixed:{mark:"glyph",charset:" .:+/\u25C7#@"},pixel:{mark:"pixel"},mosaic:{mark:"mosaic"},lego:{mark:"lego"},voxel:{mark:"voxel"},disco:{mark:"disco"},dither:{mark:"dither"},hex:{mark:"hex"},led:{mark:"led"},cmyk:{mark:"cmyk"},stipple:{mark:"stipple"},engraving:{mark:"engraving"},crosshatch:{mark:"crosshatch"},woodblock:{mark:"woodblock"},risograph:{mark:"risograph"},pointillism:{mark:"pointillism"}},Js=/\p{L}/u,Zs=new Set(Object.values(_o).map(e=>e.chars)),ec=new Set(["glyph","inlay"]),_r=e=>ec.has(e??"glyph"),tc=e=>({cellSize:Math.max(7,e.cellSize??8),cellAspect:.62,glyphScale:.9}),Ll=new WeakSet,_l=e=>{Ll.add(e)},Dr=e=>e&&!Ll.has(e)?e.current.charset:void 0;ga=null,Tl=new Set,kl=12,Bt=new Set,pn=null,Pr=null,xa=0,Cr=-1e9,ya=0,Ma=0,Fo=!1,So=!1,nc=()=>{let e=Pr?.timeline?.currentTime;return typeof e=="number"?e:null},Lo=()=>typeof performance<"u"?performance.now():Date.now(),Uo=()=>typeof innerHeight=="number"?innerHeight:0;ac=1e8;Rl=()=>nr(),Ea=0,ba=0,Al=()=>{let e=typeof scrollY=="number"?scrollY:0;e!==ba&&(Ea=e>ba?1:-1),ba=e};va=null,Pl=e=>{va!==e&&(va?.removeEventListener?.("close",Rl,!0),va?.removeEventListener?.("scroll",Al,!0),e?.addEventListener?.("close",Rl,!0),e?.addEventListener?.("scroll",Al,{capture:!0,passive:!0}),va=e)},Co=new WeakSet,er=0;Dl='ui-monospace, "SF Mono", Menlo, Consolas, monospace',Fl=new Map,cc=".:-=+*#%@";tr=new WeakMap});function Ir(e,n,t,a){let o=(l,c,i)=>3*c*l*(1-l)**2+3*i*l*l*(1-l)+l**3;return l=>{if(l<=0)return 0;if(l>=1)return 1;let c=0,i=1,u=l;for(let m=0;m<22;m++)u=(c+i)/2,o(u,e,t)<l?c=u:i=u;return o(u,n,a)}}function Bn(e,n,t){let a=(e??"").trim(),o=/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(a);if(o?a=Il(n,o[1])||(o[2]??"").trim():a.startsWith("--")&&(a=Il(n,a)),!a)return t?Bn(t,n):null;if(/^#[\da-f]{6}$/i.test(a))return a.toLowerCase();if(/^#[\da-f]{3}$/i.test(a))return`#${[...a.slice(1)].map(m=>m+m).join("")}`.toLowerCase();let l=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(a);if(l)return Bl([+l[1],+l[2],+l[3]]);if(gn===void 0)try{gn=typeof document>"u"?null:Object.assign(document.createElement("canvas"),{width:1,height:1}).getContext("2d",{willReadFrequently:!0})}catch{gn=null}if(!gn)return t?Bn(t,n):null;gn.clearRect(0,0,1,1),gn.fillStyle="#000",gn.fillStyle=a,gn.fillRect(0,0,1,1);let[c,i,u]=gn.getImageData(0,0,1,1).data;return Bl([c,i,u])}function On(e){let n=typeof getComputedStyle=="function"?getComputedStyle(e):null,t=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?/i.exec(n?.backgroundColor??"");if(t&&(t[4]===void 0?1:t[4].endsWith("%")?parseFloat(t[4])/100:parseFloat(t[4]))>=.5)return .2126*+t[1]+.7152*+t[2]+.0722*+t[3]<128;let a=Bn(n?.color??"",e);if(!a)return typeof matchMedia=="function"&&matchMedia("(prefers-color-scheme: dark)").matches;let[o,l,c]=dc(a);return .2126*o+.7152*l+.0722*c>140}function ka(){let e=[];return{set(n,t,a){e.some(([o,l])=>o===n&&l===t)||e.push([n,t,n.style.getPropertyValue(t)]),n.style.setProperty(t,a)},restore(){for(let[n,t,a]of e.reverse())a?n.style.setProperty(t,a):n.style.removeProperty(t);e.length=0}}}function Ra(e,n){let t=e.getBoundingClientRect(),a=n.getBoundingClientRect(),o=t.width/(e.offsetWidth||t.width||1)||1;return{x:(a.left-t.left)/o,y:(a.top-t.top)/o,w:a.width/o,h:a.height/o}}function qo(e,n){let t={...e,...n},a=e.look,o=n.look;return o&&(t.look=Object.fromEntries(Object.entries({...a,...o}).filter(([,l])=>l!==void 0))),t}var Ol,Nl,Go,hc,fc,Ic,gn,rr,Xo,Il,Bl,dc,Aa=wn(()=>{pa();Ol=()=>ma(),Nl=e=>El[e](),Go=e=>e==="gravity"||e==="ripple"||e==="scatter",hc=(e,n=0,t=1)=>Math.min(t,Math.max(n,e));fc=Ir(.16,1,.3,1),Ic={linear:e=>e,house:fc,ease:Ir(.25,.1,.25,1),"ease-in":Ir(.42,0,1,1),"ease-out":Ir(0,0,.58,1),"ease-in-out":Ir(.42,0,.58,1)},rr=()=>typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches,Xo={scene:"none",background:"transparent",color:"ink",levels:"none",fit:"cover",focus:{x:.5,y:.5},vignette:0,drift:0,hover:"none",shade:0,contrast:1,brightness:0,gamma:1,maxPixelRatio:2,clear:!1};Il=(e,n)=>typeof getComputedStyle=="function"?getComputedStyle(e).getPropertyValue(n).trim():"",Bl=e=>`#${e.map(n=>Math.round(hc(n,0,255)).toString(16).padStart(2,"0")).join("")}`,dc=e=>{let n=parseInt(e.slice(1,7),16);return[n>>16&255,n>>8&255,255&n]}});function Gl(e){return e==="dots"?" \xB7\u2219\u2022\u25CF":Do(e)}function Ho(e,n){if(!n||!n.preset||typeof n.preset.mount!="function")throw new TypeError("background() needs a preset, such as `aurora` imported from asciify-engine/kit.");let t=n.preset,a=n.poster,o=A=>({...A,poster:A.preset===t?a:void 0}),l={current:o({...n})};_l(l);let c=null,i=!1,u=!1,m=new Set,h=()=>{let A=l.current,j=A.preset;return{speed:Nn(A.speed,j.speed,0,5),cellSize:Nn(A.cellSize,j.cellSize,3,96),charset:Gl(A.charset),cursor:A.look?.hover!=="none"&&(A.cursor??j.cursor),tap:A.tap===!1||A.tap==="ring"||A.tap==="surface"?A.tap:void 0,mark:A.mark==="glyph"||A.mark==="dot"?A.mark:void 0,texture:A.texture==="ramp"||A.texture==="letters"?A.texture:void 0,clear:A.clear??!1,clearMap:{padding:Nn(A.clearPadding,8,0,400),softness:Nn(A.clearSoftness,28,0,600),strength:Nn(A.clearStrength,.85,0,1)},dither:Nn(A.dither,0,0,1),accent:A.accent,text:A.text?.trim()||"ASCIIFY",look:A.look,cpuFallback:A.cpuFallback!==!1}},w=A=>{let j=l.current,Ae=j.palette;return(typeof Ae=="string"?Ae:Ae?.[A?"dark":"light"])??j.color??j.ink},E=()=>String(Nn(l.current.opacity,l.current.preset.opacity??1,0,1)),x=()=>!!(l.current.reducedMotion??rr()),d=A=>{let j=null;if(j=l.current.preset.mount({host:e,kit:l,settings:h,ink:w,reducedMotion:()=>l.current.reducedMotion,onFail:()=>{c===j&&(c=null)}}),!j)return null;let Ae=j.canvas.style;return A&&(Ae.opacity="0",Ae.transition="opacity 320ms cubic-bezier(.16, 1, .3, 1)",j.canvas.offsetWidth),Ae.opacity=E(),i&&j.pause(),j},g={position:e.style.getPropertyValue("position"),isolation:e.style.getPropertyValue("isolation")},O=(A,j)=>{j?e.style.setProperty(A,j):e.style.removeProperty(A)},r=!1,H=A=>{r=!0,A.destroy(),c&&!u&&(typeof getComputedStyle=="function"&&getComputedStyle(e).position==="static"&&e.style.setProperty("position","relative"),e.style.setProperty("isolation","isolate"))},fe=A=>{if(u||!A||typeof A.mount!="function"||A===l.current.preset)return;l.current=o({...l.current,preset:A});let j=c;c=d(!!j&&!x()),j&&(Ae=>{if(x())return void H(Ae);Ae.canvas.style.transition="opacity 320ms cubic-bezier(.16, 1, .3, 1)",Ae.canvas.style.opacity="0";let Ue={run:Ae,timer:setTimeout(()=>{m.delete(Ue),H(Ae)},340)};m.add(Ue)})(j)};return c=d(!1),{get supported(){return!!c&&!u},get field(){return u?null:c?.field??null},get preset(){return l.current.preset},update(A){if(u||!A)return;let{preset:j,...Ae}=A;"poster"in Ae&&(a=Ae.poster),l.current=o(qo(l.current,Ae)),Ae.poster&&l.current.poster&&Bo(l,Ae.poster),j&&j!==l.current.preset?fe(j):c&&(c.canvas.style.opacity=E(),c.refresh())},play(){!u&&i&&(i=!1,c?.play())},pause(){u||(i=!0,c?.pause())},setPreset:fe,destroy(){if(!u){u=!0;for(let A of m)clearTimeout(A.timer),A.run.destroy(),r=!0;m.clear(),c?.destroy(),c=null,r&&(O("position",g.position),O("isolation",g.isolation)),Oo(l)}}}}function Fa(e,n,t=!1){let a=e.clear;return typeof a=="function"||Array.isArray(a)?{rects:a,...e.clearMap}:a?{element:a,...n}:t}var Nn,Sa=wn(()=>{Aa();Ta();Nn=(e,n,t,a)=>typeof e=="number"&&Number.isFinite(e)?Math.min(a,Math.max(t,e)):n});function Xl(e){let{host:n,layer:t="under",kit:a}=e;if(typeof document>"u")return null;let o=`position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;z-index:${t==="under"?-1:"auto"}`;if(!ma())return a?.current.poster&&!e.ownPoster&&No(n,a.current.poster,o,a),null;let l=ka(),c=document.createElement("canvas");getComputedStyle(n).position==="static"&&l.set(n,"position","relative"),t==="under"&&l.set(n,"isolation","isolate"),c.dataset.asciiKit="",c.style.cssText=o,n.appendChild(c);let i=On(n),u=!1,m=()=>{let H=e.reducedMotion();return H===!0?{speed:0,drift:0,respectReducedMotion:!0}:{respectReducedMotion:H!==!1}},h=()=>Bn(e.ink(i),n,i?"#d8d6cf":"#1d1d1b")??"#888888",w=Ul({host:n,canvas:c,kit:a,place:o,ownPoster:e.ownPoster,glyphs:e.glyphs,source:e.source??null,options:()=>{return{...(H=Ur({...Xo,...e.look(i)},Dr(a)),fe=a?.current.timing?.speed,typeof fe=="number"&&Number.isFinite(fe)&&fe!==1?{...H,speed:(typeof H.speed=="number"?H.speed:1)*Math.min(8,Math.max(0,fe))}:H),...m(),ink:h(),interactionTarget:n,label:e.label??""};var H,fe},onMount:(H,fe)=>{e.label||(fe.removeAttribute("role"),fe.removeAttribute("aria-label"),fe.setAttribute("aria-hidden","true")),e.onMount?.()},onRelease:e.onRelease,onFail:()=>{r(),e.onFail?.()}}),E=w.field,x=!1,d=()=>{u||(i=On(n),E.update({...Ur({...Xo,...e.look(i)},Dr(a)),...m(),ink:h()}))},g=()=>{x=!1,d()},O=fa(()=>{x||u||(x=!0,Rr(g))});function r(){u||(u=!0,x&&Ar(g),O(),w.destroy(),l.restore())}return w.start(),w.failed?(r(),null):{field:E,get canvas(){return w.canvas},get live(){return w.live},dark:()=>i,still:()=>!!(e.reducedMotion()??rr()),refresh:d,destroy:r}}var ql=wn(()=>{Aa();Ta();pa()});function $t(e,n){let t=or(123.34*e),a=or(456.21*n),o=t*(t+45.32)+a*(a+45.32);return t+=o,a+=o,or(t*a)}function Gn(e,n){let t=Math.floor(e),a=Math.floor(n),o=e-t,l=n-a,c=o*o*(3-2*o),i=l*l*(3-2*l);return Br(Br($t(t,a),$t(t+1,a),c),Br($t(t,a+1),$t(t+1,a+1),c),i)}function ar(e,n){let t=0,a=.5;for(let o=0;o<5;o++)t+=a*Gn(e,n),e=2.03*e+1.7,n=2.03*n+9.2,a*=.5;return t}function Wo(e,n,t,a,o,l){let c=t+1<o?e[n+1]-e[n]:e[n]-e[n-1],i=a+1<l?e[n+o]-e[n]:e[n]-e[n-o];return Math.max(Math.abs(c||0)+Math.abs(i||0),1e-4)}function mc(e){return typeof document<"u"&&!Ol()&&e.settings().cpuFallback&&!e.kit.current.poster}function gc(e){if(typeof document>"u")return null;let{context:n,source:t}=e,{host:a}=n,o=document.createElement("canvas"),l=null;try{l=o.getContext("2d")}catch{l=null}if(!l)return null;let c=l,i=ka();getComputedStyle(a).position==="static"&&i.set(a,"position","relative"),i.set(a,"isolation","isolate"),o.dataset.asciiKit="",o.dataset.asciiCpu="",o.setAttribute("aria-hidden","true"),o.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;z-index:-1",a.appendChild(o);let u=t?document.createElement("canvas"):null,m=u?.getContext("2d",{willReadFrequently:!0})??null;if(t&&!m)return o.remove(),i.restore(),null;let h=On(a),w="#888888",E=()=>{let Qe=typeof e.graphite=="function"?e.graphite():e.graphite;w=Bn(n.ink(h),a,h?Qe.dark:Qe.light)??"#888888"};E();let x=1,d=1,g=1,O=1,r=1,H=8,fe=12,A=new Float32Array(1),j=new Float32Array(1),Ae=new Float32Array(1),Ue=null,Je=0,Ie=0,z=!0,He=!1,Se=!1,U=0,I=0,me=0,Ze=!0,Ce=()=>!!(n.reducedMotion()??rr()),ze=()=>Ur({...e.look(h)},Dr(n.kit)),Ye=Qe=>{let mt=performance.now(),tt=ze(),_t=Ce();(C=>{fe=vn(typeof C.cellSize=="number"&&Number.isFinite(C.cellSize)?C.cellSize:11,3,96),H=fe*vn(typeof C.cellAspect=="number"?C.cellAspect:1,.3,2);let te=Math.ceil(x/H)*Math.ceil(d/fe);if(te>9e3){let ie=Math.sqrt(te/9e3);H*=ie,fe*=ie}O=Math.max(1,Math.ceil(x/H)),r=Math.max(1,Math.ceil(d/fe)),A.length!==O*r&&(A=new Float32Array(O*r),j=new Float32Array(O*r),Ae=new Float32Array(O*r))})(tt);let Et=(C=>{let te=Array.from(typeof C.charset=="string"&&C.charset.length>1?C.charset:" .:-=+*#"),ie=C.mark==="dot"||C.mark!==void 0&&C.mark!=="glyph"&&typeof C.charset!="string",ee=ie?"dot":C.glyphOrder==="scatter"?"scatter":C.glyphOrder==="text"?"text":"tone",Q=Math.max(1,Math.round(H*g)),F=Math.max(1,Math.round(fe*g)),B=`${C.fontWeight??500} ${F*vn(C.glyphScale??.8,.2,1.4)}px ${C.font??'ui-monospace, "SF Mono", Menlo, Consolas, monospace'}`,ne=[w,B,Q,F,ee,ie?C.dotScale??.68:te.join("")].join("|");if(Ue?.key===ne)return Ue;let xe=ie?9:te.length,he=ee==="scatter"||ee==="text"?12:1,ke=Ue?.canvas??document.createElement("canvas");ke.width=Q*xe,ke.height=F*he;let D=ke.getContext("2d");D.clearRect(0,0,ke.width,ke.height),D.fillStyle=w,D.font=B,D.textAlign="center",D.textBaseline="middle";for(let G=0;G<he;G++){D.globalAlpha=he===1?1:(G+1)/he;for(let N=1;N<xe;N++){let Y=N*Q+Q/2,ge=G*F+F/2;ie?(D.beginPath(),D.arc(Y,ge,Math.sqrt(N/8)*Math.min(Q,F)*.5*(C.dotScale??.68),0,2*Math.PI),D.fill()):D.fillText(te[N],Y,ge)}}return Ue={key:ne,canvas:ke,order:ee,glyphs:xe,cw:Q,ch:F}})(tt),Ct=typeof tt.speed=="number"?vn(tt.speed,0,5):1,Qt=I?Math.min(.25,(Qe-I)/1e3):0;I=Qe,_t||(U+=Qt*Ct);let It=!1;if(t&&u&&m){let[C,te]=t.resolution(x,d);u.width===C&&u.height===te||(u.width=C,u.height=te),m.setTransform(1,0,0,1,0,0),m.globalAlpha=1,m.fillStyle="#000",m.fillRect(0,0,C,te),Ze=t.paint({pen:m,width:C,height:te,w:x,h:d,scale:C/x,now:Qe,still:_t,dark:h,box:ee=>Ra(o,ee)});let ie=m.getImageData(0,0,C,te).data;for(let ee=0,Q=0;ee<r;ee++){let F=Math.min(te-1,Math.floor((ee+.5)/r*te))*C;for(let B=0;B<O;B++,Q++)A[Q]=ie[4*(F+Math.min(C-1,Math.floor((B+.5)/O*C)))]/255}}else(function(C,te,ie,ee){let{cols:Q,rows:F,scale:B}=ie,ne=ie.width/Math.max(1,ie.height),xe=ie.cellHeight/Math.max(1,ie.height)*B,he=ee+40,ke=D=>{for(let G=0,N=0;G<F;G++){let Y=(G+.5)/F,ge=(Y-.5)*B;for(let ae=0;ae<Q;ae++,N++){let be=(ae+.5)/Q;te[N]=D((be-.5)*ne*B,ge,be,Y,ae,G)}}};switch(C){case"flow":{let D=.08*ee;return void ke((G,N)=>{let Y=ar(1.6*G+D,1.6*N+D),ge=ar(1.6*G-D+3.1,1.6*N-D+3.1);return Gt(.28,.86,ar(1.8*G+1.6*Y+.6*D,1.8*N+1.6*ge-.4*D))})}case"orb":{let G=.25*ee,N=.8*Math.cos(G),Y=.55,ge=.6*Math.sin(G)+.6,ae=Math.hypot(N,Y,ge);return N/=ae,Y/=ae,ge/=ae,void ke((be,Me)=>{let _e=Math.hypot(be,Me);if(_e>=.36)return .35*Math.exp(-((9*(_e-.36))**2));let Be=Math.sqrt(.36*.36-_e*_e),Ge=Math.hypot(be,Me,Be),pe=be/Ge,Xe=-Me/Ge,Ne=Be/Ge,We=Math.max(pe*N+Xe*Y+Ne*ge,0),dt=(1-Ne)**2.5,$=Math.atan2(pe,Ne)+.35*ee,$e=Math.asin(sn(Xe,-1,1));return sn(.85*We+.5*dt+.12*(.5+.25*Math.sin(14*$e)+.25*Math.sin(6*$)),0,1)})}case"drift":{let D=.045*ee;return void ke((G,N)=>{let Y=1.15*G,ge=1.15*N,ae=ar(.7*Y+D,.7*ge-.7*D),be=ar(.7*Y+4.3-.8*D,.7*ge+D+1.7);return Gt(.36,.74,ar(Y+1.3*ae+.4*D,ge+1.3*be+.25*D))})}case"swell":return void ke((D,G)=>{let N=Math.sin(((.94*D+.33*G)/.95-ee/9)*La),Y=Math.sin(((.6*D-.8*G)/.58-ee/13)*La+.9*N),ge=Math.sin(((-.29*D+.96*G)/.36+ee/17)*La);return Gt(.3,.9,.5+.5*(.5*N+.35*Y+.15*ge))});case"caustics":{let D=.12*he,G=Q*F,N=Hl(2*G);for(let ae=0;ae<2;ae++){let be=5.4+2.4*ae,Me=ae*G;for(let _e=0,Be=0;_e<F;_e++){let Ge=((_e+.5)/F-.5)*B;for(let pe=0;pe<Q;pe++,Be++){let Xe=((pe+.5)/Q-.5)*ne*B,Ne=(ae===0?Xe:.8*Xe+.6*Ge)*be,We=(ae===0?Ge:-.6*Xe+.8*Ge)*be,dt=1.3*Math.sin(.45*We+D*(1+.3*ae)),$=1.3*Math.cos(.4*Ne-D*(.8+.4*ae));Ne+=dt,We+=$,N[Me+Be]=Math.sin(Ne+1.4*Math.sin(.7*We+D))+.9*Math.sin(1.1*We+1.2*Math.sin(.8*Ne-1.3*D))}}}let Y=N.subarray(0,G),ge=N.subarray(G,2*G);return void ke((ae,be,Me,_e,Be,Ge)=>{let pe=Ge*Q+Be,Xe=Wo(Y,pe,Be,Ge,Q,F),Ne=Wo(ge,pe,Be,Ge,Q,F),We=.78*(1-Gt(.2,1.5,Math.abs(Y[pe])/Xe))+.16*Math.exp(-Math.abs(Y[pe])/(5*Xe)),dt=.62*(1-Gt(.2,1.5,Math.abs(ge[pe])/Ne))+.16*Math.exp(-Math.abs(ge[pe])/(5*Ne)),$=Math.max(We,dt)+.3*Math.min(We,dt);return sn($*$*(.85+.15*Math.sin(3*D+1.7*ae-1.1*be)),0,.78)})}case"contour":{let D=.02*he,G=Hl(Q*F);return ke((N,Y,ge,ae,be,Me)=>{let _e=1.15*N+D,Be=1.15*Y-.6*D,Ge=.62*Gn(_e,Be)+.27*Gn(2.07*_e+3.1,2.07*Be+3.1)+.11*Gn(4.3*_e-D+7,4.3*Be-D+7)+.08*Math.sin(2*D+.8*N);return G[Me*Q+be]=13*Ge,0}),void ke((N,Y,ge,ae,be,Me)=>{let _e=Me*Q+be,Be=G[_e],Ge=Math.abs(or(Be+.5)-.5)/Wo(G,_e,be,Me,Q,F),pe=(Math.floor(Be+.5)%5+5)%5<.5?1:0;return(1-Gt(.35,1.25-.25*pe,Ge))*Br(.55,1,pe)})}case"aurora":{let D=.05*he;return void ke((G,N,Y,ge,ae)=>{let be=0;for(let Me=0;Me<3;Me++){let _e=Me/2,Be=G*(1.3-.4*_e)+3.7*Me,Ge=.3*_e-.28+.16*Math.sin(1.3*Be+D*(.9+.25*Me)+2*Me)+.045*Math.sin(3.4*Be-1.5*D+Me)-N,pe=Ge>0?Math.exp(-Ge/(.14+.26*_e))*(.45+.55*Math.exp(-Ge/.03)):Math.exp(-Ge*Ge/2e-4),Xe=.5+.5*Math.sin(2.1*Be+.9*D+1.7*Me+.7*Math.sin(.8*Be-.6*D)),Ne=Br($t(ae,7.1*Me),Gn(.18*ae+9*Me,.7*D+Me),.55);be=1-(1-be)*(1-sn(pe*(.1+.9*Xe*Xe)*(.2+.8*Ne)*(.4+.6*_e)*4.2,0,1))}return Gt(.12,.9,be)})}case"ripple":return void ke((G,N)=>{let Y=Math.floor(G/.72),ge=Math.floor(N/.72),ae=0;for(let be=-1;be<=1;be++)for(let Me=-1;Me<=1;Me++){let _e=Y+Me,Be=ge+be,Ge=$t(_e,Be),pe=$t(_e+7.3,Be+7.3),Xe=or(.3*he/(5+5*Ge)*4+pe),Ne=Math.hypot(G-(_e+.2+.6*Ge)*.72,N-(Be+.2+.6*pe)*.72),We=.62*Xe;ae+=Math.max(0,Math.cos(34*(Ne-We)))*Math.exp(-(((Ne-We)/.11)**2))*(1-Xe)**1.8*Gt(0,.06,Xe)*(.7+.3*Ge)}return sn(1.25*ae,0,1)});case"halo":{let D=Math.min(.46,.4*ne),G=Math.min(.34,.36/Math.max(ne,.01)*.5+.2),N=Math.min(D,G),Y=.07*he,ge=1+.04*Math.sin(3.1*Y);return void ke((ae,be)=>{let Me=ae/D,_e=be/G,Be=Math.hypot(Me,_e),Ge=Math.atan2(_e,Me),pe=.5+.5*Gn(3.2*Ge+Y,.5*Y)*(.6+.4*Gn(7*Ge-1.2*Y,3+.4*Y)),Xe=(Be-ge)*N,Ne=Math.exp(-((Xe/.03)**2)),We=Math.exp(-Math.max(0,Xe)/(.1+.08*pe))*Gt(-.04,.015,Xe)*pe*Gt(.36,.12,Xe);return sn(Ne*(.55+.45*pe)+.85*We,0,1)})}case"interference":{let D=.05*he,G=.12*Math.sin(D)-.3,N=.07*Math.cos(1.3*D),Y=.3+.1*Math.cos(.8*D),ge=-.06*Math.sin(1.1*D),ae=La/Math.max(4.6*xe,.004);return void ke((be,Me)=>Gt(.7,2,Math.cos(Math.hypot(be-G,Me-N)*ae)+Math.cos(Math.hypot(be-Y,Me-ge)*ae)))}case"mesh":{let D=.07*he,G=[];for(let N=0;N<4;N++){let Y=1.7*N,ge=.3+.07*Math.sin(D+Y);G.push([.66*Math.sin(D*(.7+.13*Y)+Y),.34*Math.cos(D*(.9-.07*Y)+1.3*Y),ge*ge,.8-.1*N])}return void ke((N,Y)=>{let ge=0;for(let[ae,be,Me,_e]of G)ge+=Math.exp(-((N-ae)**2+(Y-be)**2)/Me)*_e;return Gt(.06,1.1,ge)})}case"cascade":{let D=1/F;return void ke((G,N,Y,ge,ae)=>{let be=0;for(let Me=0;Me<3;Me++)for(let _e=0;_e<2;_e++){let Be=13.1*Me+41.7*_e;if($t(ae,Be)<1-(.5-.15*Me))continue;let Ge=(.045+.07*Me)*(.75+.5*$t(ae,Be+2)),pe=.12+.16*Me,Xe=or(he*Ge+$t(ae,Be+5))*(1+2*pe)-pe-ge;Xe<0||Xe>pe||(be=Math.max(be,Xe<1.2*D?.55+.22*Me:0,(1-Xe/pe)**1.7*(.28+.3*Me)))}return sn(be,0,1)})}case"constellation":{let G=.18*he,N=Math.max(xe/.23,.02),Y=new Float64Array(18),ge=NaN,ae=NaN;return void ke((be,Me)=>{let _e=be/.23,Be=Me/.23,Ge=Math.floor(_e),pe=Math.floor(Be);if(Ge!==ge||pe!==ae){ge=Ge,ae=pe;for(let We=-1;We<=1;We++)for(let dt=-1;dt<=1;dt++){let $=Ge+dt,$e=pe+We,kt=$t($,$e),Mt=$t($+3.7,$e+3.7),yt=2*(3*(We+1)+dt+1);Y[yt]=$+.5+.36*Math.sin(G*(.6+kt)+6.28*kt),Y[yt+1]=$e+.5+.36*Math.cos(G*(.5+Mt)+6.28*Mt)}}let Xe=0,Ne=0;for(let We=0;We<9;We++){let dt=_e-Y[2*We],$=Be-Y[2*We+1],$e=dt*dt+$*$,kt=.8+.2*Math.sin(3*G+1.7*We);Ne=Math.max(Ne,Math.max(Math.exp(-$e/(N*N*1.6)),.38*Math.exp(-$e/(N*N*7)))*kt);for(let Mt=We+1;Mt<9;Mt++){let yt=Y[2*Mt]-Y[2*We],Ft=Y[2*Mt+1]-Y[2*We+1],Dt=Math.hypot(yt,Ft);if(Dt>1.35)continue;let nn=sn((dt*yt+$*Ft)/(yt*yt+Ft*Ft),0,1),rn=Math.hypot(dt-yt*nn,$-Ft*nn);Xe=Math.max(Xe,(1-Gt(.3*N,.75*N,rn))*Gt(1.35,.6,Dt)*.72)}}return sn(Math.max(Xe,Ne),0,1)})}default:te.fill(0,0,Q*F)}})(tt.scene??"none",A,{cols:O,rows:r,width:x,height:d,cellHeight:fe,scale:typeof tt.scale=="number"?vn(tt.scale,.2,6):1},U),It=!0,Ze=st(tt,Qe,_t)||Ct>0;(C=>{if(j.fill(1),!C)return;let te=(ee,Q,F,B,ne,xe)=>{if(!(F>0&&B>0))return;let he=ee+F/2,ke=Q+B/2,D=Math.max(1,ne*Math.min(x,d)),G=xe==="ellipse"?.71*F:F/2,N=xe==="ellipse"?.71*B:B/2;for(let Y=0,ge=0;Y<r;Y++)for(let ae=0;ae<O;ae++,ge++){let be=Math.abs((ae+.5)*H-he),Me=Math.abs((Y+.5)*fe-ke),_e=xe==="ellipse"?(Math.hypot(be/G,Me/N)-1)*Math.min(G,N):Math.max(be-G,Me-N);j[ge]*=zl(0,D,_e)}};if(typeof HTMLElement<"u"&&C instanceof HTMLElement){let ee=Ra(o,C);return void te(ee.x,ee.y,ee.w,ee.h,.3,"ellipse")}if(typeof C!="object")return;if("element"in C){let ee=C;if(!ee.element?.isConnected)return;let Q=Ra(o,ee.element),F=ee.padding??0;return void te(Q.x-F,Q.y-F,Q.w+2*F,Q.h+2*F,ee.feather??.3,ee.shape??"ellipse")}if("rects"in C){let ee=C,Q=typeof ee.rects=="function"?ee.rects():ee.rects,F=ee.padding??8,B=Math.max(1,ee.softness??28),ne=vn(ee.strength??.85,0,1),xe=F+B,he=o.getBoundingClientRect();for(let ke of Q){let D=ke.left-he.left,G=ke.top-he.top,N=D+ke.width,Y=G+ke.height;if(N<-xe||Y<-xe||D>x+xe||G>d+xe)continue;let ge=Math.max(0,Math.floor((D-xe)/H)),ae=Math.min(O-1,Math.floor((N+xe)/H)),be=Math.max(0,Math.floor((G-xe)/fe)),Me=Math.min(r-1,Math.floor((Y+xe)/fe));for(let _e=be;_e<=Me;_e++)for(let Be=ge;Be<=ae;Be++){let Ge=(Be+.5)*H,pe=(_e+.5)*fe,Xe=Math.hypot(Math.max(D-Ge,0,Ge-N),Math.max(G-pe,0,pe-Y)),Ne=_e*O+Be;j[Ne]=Math.min(j[Ne],1-ne*(1-zl(F,xe,Xe)))}}return}let ie=C;te(ie.x*x,ie.y*d,ie.width*x,ie.height*d,ie.feather??.3,ie.shape??"ellipse")})(tt.clear);let pt=tt.clear&&typeof tt.clear=="object"&&"pointer"in tt.clear?tt.clear.pointer:void 0,At=vn(typeof pt=="number"?pt:0,0,1),Pt=tt.contrast??1,Ke=tt.brightness??0,Tt=1/Math.max(.05,tt.gamma??1),gt=!!tt.invert,Ht=Pt===1&&Ke===0&&Tt===1&&!gt,{order:ft,glyphs:Jt,cw:f,ch:X}=Et,L=Jt-1;c.setTransform(1,0,0,1,0,0),c.clearRect(0,0,o.width,o.height);for(let C=0,te=0;C<r;C++){let ie=Math.round(C*fe*g);for(let ee=0;ee<O;ee++,te++){let Q=A[te];if(Ht||(Q=vn((Q-.5)*Pt+.5+Ke,0,1),Tt!==1&&(Q=Q**Tt),gt&&(Q=1-Q)),Q*=j[te],It&&(Q=Math.min(1,Q+Ae[te]*(j[te]+(1-j[te])*At))),Q<=.008)continue;let F=0,B=0;if(ft==="tone"||ft==="dot")F=Math.round(Math.min(1,Q)*L);else{let ne=pc(ee,C);if(ft==="text"){if(Q<.6*ne)continue;F=1+(ee+7*C)%L,B=Math.min(12,Math.ceil(12*Q*1.4))-1}else F=1+Math.min(L-1,Math.floor(ne*L)),B=Math.min(12,Math.ceil(12*Q))-1;if(B<0)continue}F<=0||c.drawImage(Et.canvas,F*f,B*X,f,X,Math.round(ee*H*g),ie,f,X)}}me=.8*me+.2*(performance.now()-mt),o.dataset.painted=""},Ee={x:0,y:0,tx:0,ty:0,on:!1,glow:0},it=[],st=(Qe,mt,tt)=>{if(Ae.fill(0),tt)return it.length=0,!1;let _t=n.settings().cursor!==!1&&(Qe.hover!=="none"||!!Qe.effects?.length);if(Ee.glow+=.3*((Ee.on&&_t?1:0)-Ee.glow),Ee.x+=.45*(Ee.tx-Ee.x),Ee.y+=.45*(Ee.ty-Ee.y),Ee.glow>.02){let Et=Math.max(40,.16*d),Ct=Math.max(0,Math.floor((Ee.x-2*Et)/H)),Qt=Math.min(O-1,Math.ceil((Ee.x+2*Et)/H)),It=Math.max(0,Math.floor((Ee.y-2*Et)/fe)),pt=Math.min(r-1,Math.ceil((Ee.y+2*Et)/fe));for(let At=It;At<=pt;At++)for(let Pt=Ct;Pt<=Qt;Pt++){let Ke=((Pt+.5)*H-Ee.x)**2+((At+.5)*fe-Ee.y)**2,Tt=Math.exp(-Ke/(Et*Et))*Ee.glow,gt=At*O+Pt;Ae[gt]+=Tt*(.14+.7*A[gt])}}for(let Et=it.length-1;Et>=0;Et--){let Ct=it[Et],Qt=(mt-Ct.at)/1600;if(Qt>=1){it.splice(Et,1);continue}let It=(1-(1-Qt)**3)*d*.44,pt=Math.max(1.2*fe,14),At=(1-Qt)**1.5,Pt=Math.max(0,Math.floor((Ct.x-It-2*pt)/H)),Ke=Math.min(O-1,Math.ceil((Ct.x+It+2*pt)/H)),Tt=Math.max(0,Math.floor((Ct.y-It-2*pt)/fe)),gt=Math.min(r-1,Math.ceil((Ct.y+It+2*pt)/fe));for(let Ht=Tt;Ht<=gt;Ht++)for(let ft=Pt;ft<=Ke;ft++){let Jt=Math.hypot((ft+.5)*H-Ct.x,(Ht+.5)*fe-Ct.y)-It,f=Math.exp(-((Jt/pt)**2))*At,X=Ht*O+ft;Ae[X]+=f*(.3+.6*A[X])}}return it.length>0||Math.abs((Ee.on&&_t?1:0)-Ee.glow)>.02},Pe=Qe=>{let mt=o.getBoundingClientRect();return{x:Qe.clientX-mt.left,y:Qe.clientY-mt.top}},k=Qe=>{let mt=Pe(Qe);Ee.tx=mt.x,Ee.ty=mt.y,Ee.on||(Ee.on=!0,Ee.x=mt.x,Ee.y=mt.y),nt()},se=()=>{Ee.on=!1,nt()},Ve=Qe=>{let mt=n.settings();if(Qe.button!==0||mt.tap===!1||mt.cursor===!1||Ce()||typeof Element<"u"&&Qe.target instanceof Element&&Qe.target.closest("button, a, input, select, summary, textarea, label"))return;let tt=Pe(Qe);it.push({x:tt.x,y:tt.y,at:performance.now()}),it.length>4&&it.shift(),nt()};t||(a.addEventListener("pointermove",k,{passive:!0}),a.addEventListener("pointerleave",se),a.addEventListener("pointercancel",se),a.addEventListener("pointerdown",Ve));let Fe=()=>Se||He||!z||document.hidden,et=Qe=>{Ie=0,Fe()?I=0:(Ye(Qe),!Ce()&&Ze&&(Je=setTimeout(()=>{Je=0,Fe()||(Ie=requestAnimationFrame(et))},Math.max(1e3/(t?20:12),5*me))))},nt=()=>{Ie||Je||Fe()||(Ie=requestAnimationFrame(et))},rt=()=>{Fe()||(Je&&(clearTimeout(Je),Je=0),Ie||(Ie=requestAnimationFrame(et)))},ht=()=>{Se||(g=Math.min(2,typeof devicePixelRatio=="number"&&devicePixelRatio||1),x=Math.max(1,o.clientWidth||a.clientWidth||1),d=Math.max(1,o.clientHeight||a.clientHeight||1),o.width=Math.round(x*g),o.height=Math.round(d*g),rt())};ht();let ue=typeof ResizeObserver=="function"?new ResizeObserver(ht):null;ue?.observe(a);let Yt=typeof IntersectionObserver=="function"?new IntersectionObserver(([Qe])=>{z=Qe.isIntersecting,I=0,z&&nt()},{rootMargin:"64px"}):null;Yt?.observe(a);let Xt=()=>{I=0,rt()};document.addEventListener("visibilitychange",Xt);let ct=typeof matchMedia=="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;ct?.addEventListener?.("change",Xt);let Lt=()=>{Se||(h=On(a),E(),rt())},Kt=typeof matchMedia=="function"?matchMedia("(prefers-color-scheme: dark)"):null;Kt?.addEventListener?.("change",Lt);let ut=typeof MutationObserver=="function"?new MutationObserver(Lt):null;for(let Qe of[document.documentElement,document.body])Qe&&ut?.observe(Qe,{attributes:!0,attributeFilter:["class","data-theme","data-mode","style"]});let qt=()=>{typeof ze().clear=="object"&&ze().clear&&"rects"in ze().clear&&rt()};addEventListener("scroll",qt,{passive:!0,capture:!0});let Ot=typeof document.fonts=="object"?document.fonts:null,xt=()=>{Ue=Ue&&{...Ue,key:""},rt()};return Ot?.addEventListener?.("loadingdone",xt),{field:null,canvas:o,kick:nt,still:Ce,refresh(){Se||(h=On(a),E(),rt())},play(){He&&(He=!1,I=0,rt())},pause(){He=!0,Je&&(clearTimeout(Je),Je=0),Ie&&(cancelAnimationFrame(Ie),Ie=0)},destroy(){Se||(Se=!0,Je&&clearTimeout(Je),Ie&&cancelAnimationFrame(Ie),ue?.disconnect(),Yt?.disconnect(),ut?.disconnect(),document.removeEventListener("visibilitychange",Xt),ct?.removeEventListener?.("change",Xt),Kt?.removeEventListener?.("change",Lt),removeEventListener("scroll",qt,{capture:!0}),Ot?.removeEventListener?.("loadingdone",xt),a.removeEventListener("pointermove",k),a.removeEventListener("pointerleave",se),a.removeEventListener("pointercancel",se),a.removeEventListener("pointerdown",Ve),o.remove(),i.restore())}}}function xc(e,n,t,a,o=Vo,l=!0){let c=(E,x)=>E.texture==="letters"&&x.mark!=="dot"&&x.glyphOrder!=="scatter",i=bc(l),u=(E,x)=>{let d=n(E,x),g=i(E);return{...d,...c(E,d)?yc(E,o):{},...g?{hover:"none",effects:[...d.effects??[],g]}:{},...E.look}},m=E=>{let x=e.settings(),d=c(x,n(x,E))?Mc:t;return E?d.dark:d.light};if(mc(e))return gc({context:e,look:E=>u(e.settings(),E),graphite:()=>({light:m(!1),dark:m(!0)})});let h=null;if(h=Xl({host:e.host,kit:e.kit,layer:"under",glyphs:a&&(()=>a(e.settings())),look:E=>u(e.settings(),E),ink:E=>e.ink(E)??m(E),reducedMotion:e.reducedMotion,onFail:()=>{h=null,e.onFail()}}),!h)return null;let w=h.canvas;return{get field(){return h?.field??null},get canvas(){return h?.canvas??w},refresh(){h?.refresh()},play(){h?.field.play()},pause(){h?.field.pause()},destroy(){h?.destroy(),h=null}}}function bc(e=!0){let n=new Map;return t=>{let a=t.cursor===!0||t.cursor===void 0?e:t.cursor;return a&&typeof a=="object"?a:Go(a)?(n.has(a)||n.set(a,Nl(a)),n.get(a)):null}}function $l(e){let{scene:n,charset:t,hover:a,middle:o=kc,feather:l=.3,graphite:c=wc}=e,i=e.mark??"glyph",u=typeof a=="string"&&!Go(a);return{id:e.id,name:e.name,description:e.description,cellSize:e.cellSize,speed:e.speed??1,cursor:e.cursor??!0,opacity:e.opacity,mount(m){let h=xc(m,(g,O)=>{let r=Ec(g,i);return{scene:n,color:"ink",shade:0,background:"transparent",vignette:0,speed:g.speed,maxPixelRatio:2,levels:"none",blend:"on",...r==="dot"?{mark:"dot",...Tc(g)}:{mark:"glyph",charset:g.charset??t,...Wl(g)},hover:vc(g,u?a:"lantern"),lantern:{radius:.16,strength:.75,trail:.9,follow:9},trail:{strength:1,radius:.42},fluid:{radius:.09,refraction:.03,glow:.6},clear:Fa(g,{padding:0,feather:l,shape:"ellipse",pointer:.8},o),...e.tune?.(g,O)}},c,i==="dot"?g=>({...Wl(g),charset:t}):void 0,Vo,!!u||a);if(!h)return h;let{host:w}=m,E=g=>{let O=m.settings();if(g.button!==0||O.tap===!1||O.cursor===!1||typeof Element<"u"&&g.target instanceof Element&&g.target.closest("button, a, input, select, summary, textarea, label"))return;let r=h.canvas.getBoundingClientRect();h.field?.pulse({x:g.clientX-r.left,y:g.clientY-r.top,strength:1})};w.addEventListener("pointerdown",E);let x=e.extra?.(m,h),d=h.destroy.bind(h);return Object.assign(h,{destroy(){w.removeEventListener("pointerdown",E),x?.(),d()}})}}}var or,sn,Gt,Br,La,zo,Hl,vn,zl,pc,vc,Vo,yc,Mc,Vl,wc,jl,Ec,Wl,Tc,kc,Yl=wn(()=>{Sa();ql();Aa();Ta();or=e=>e-Math.floor(e),sn=(e,n,t)=>e<n?n:e>t?t:e,Gt=(e,n,t)=>{let a=sn((t-e)/(n-e),0,1);return a*a*(3-2*a)},Br=(e,n,t)=>e+(n-e)*t,La=6.2831853;zo=new Float32Array(0),Hl=e=>zo.length>=e?zo:zo=new Float32Array(e);vn=(e,n,t)=>e<n?n:e>t?t:e,zl=(e,n,t)=>{let a=vn((t-e)/Math.max(n-e,1e-6),0,1);return a*a*(3-2*a)},pc=(e,n)=>{let t=43758.5453*Math.sin(127.1*e+311.7*n);return t-Math.floor(t)};vc=(e,n)=>e.cursor===!1?"none":e.cursor==="trail"||e.cursor==="fluid"||e.cursor==="lantern"?e.cursor:n;Vo=" abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",yc=(e,n=Vo)=>({glyphOrder:"scatter",cellAspect:.5,glyphScale:.78,blend:"off",...e.charset??n?{charset:e.charset??n}:{}}),Mc={light:"#3f3d39",dark:"#d2cfc8"};Vl=()=>typeof innerWidth=="number"&&innerWidth<760,wc={light:"#86847e",dark:"#7c7a74"},jl={light:"#8f8d86",dark:"#64625d"},Ec=(e,n)=>e.mark??(e.charset||e.look?.charset?"glyph":n),Wl=e=>({font:'"Geist Mono", ui-monospace, "SF Mono", Menlo, monospace',fontWeight:400,cellSize:e.cellSize,cellAspect:.62,glyphScale:.86}),Tc=e=>({cellSize:e.cellSize,cellAspect:1,dotScale:.68}),kc={x:.18,y:.2,width:.64,height:.6,feather:.3,shape:"ellipse",pointer:.8}});var jo,Kl=wn(()=>{Yl();Sa();jo=$l({id:"drift",name:"Drift",description:"Characters that drift slowly in broad lobes and stay clear around your content.",cellSize:11,scene:"drift",charset:" .:-=+*#",hover:"trail",graphite:jl,middle:!1,feather:.2,tune:e=>({scale:Vl()?e.mark==="dot"?1.8:1.6:1,brightness:e.mark==="dot"?0:.05,blend:"auto",lantern:{radius:.16,strength:.35,trail:.6,follow:9},trail:{strength:.9,radius:e.mark==="dot"?.4:.32},...e.clear?{clear:Fa(e,{padding:32,feather:.2,shape:"rect"})}:{}})})});Kl();Sa();var Ql=document.getElementById("chat-field"),$o=document.getElementById("pane-chat"),cn=null,Yo=null;if(Ql)try{cn=Ho(Ql,{preset:jo,cellSize:9,speed:1.65,mark:"dot",opacity:.55,palette:"var(--muted, #8b9188)",cursor:!1})}catch(e){console.warn("Asciify chat background unavailable:",e)}cn&&($o&&(Yo=new MutationObserver(()=>{cn&&($o.classList.contains("hidden")?cn.pause():cn.play())}),Yo.observe($o,{attributes:!0,attributeFilter:["class"]})),document.addEventListener("visibilitychange",()=>{cn&&(document.hidden?cn.pause():cn.play())}),window.addEventListener("pagehide",e=>{e.persisted||(Yo?.disconnect(),cn?.destroy(),cn=null)}));
