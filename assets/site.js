(()=>{
const CFG=window.VIHARA||{};
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger);
const E='expo.out';

/* smooth scroll */
let lenis=null;
if(!reduce && window.Lenis){
  lenis=new Lenis({lerp:.085,wheelMultiplier:.9});
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(t=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0);
}
const scrollTo=(t)=>lenis?lenis.scrollTo(t,{duration:1.6}):document.querySelector(t)?.scrollIntoView({behavior:'smooth'});
$$('a[href^="#"]:not([data-drawer])').forEach(a=>a.addEventListener('click',e=>{const h=a.getAttribute('href');if(h.length>1){e.preventDefault();closeMenu();scrollTo(h)}}));
const lg=$('.logo');if(lg&&lg.getAttribute('href')==='#top')lg.addEventListener('click',e=>{e.preventDefault();lenis?lenis.scrollTo(0,{duration:2}):scrollTo('#top')});

/* preloader: pick the right film size, wait for it (max 4s), then reveal */
const film=$('#film');
const small=innerWidth<900||(navigator.connection&&(navigator.connection.saveData||/2g/.test(navigator.connection.effectiveType||'')));
film.src=small?CFG.film.small:CFG.film.large;film.preload='auto';film.load();
const lbar=$('#lbar'),lpct=$('#lpct');let shown=0,target=.15,done=false;
const setP=v=>{target=Math.max(target,Math.min(1,v))};
document.fonts&&document.fonts.ready.then(()=>setP(.35));
const posterImg=new Image();posterImg.onload=()=>setP(.5);posterImg.src=CFG.film.poster;
film.addEventListener('progress',()=>{try{const b=film.buffered;if(b.length&&film.duration)setP(.5+.5*Math.min(1,b.end(0)/Math.min(8,film.duration)))}catch(e){}});
film.addEventListener('canplaythrough',()=>setP(1));film.addEventListener('canplay',()=>setP(.9));
const tick=()=>{shown+=(target-shown)*.08;lbar.style.transform='scaleX('+shown+')';lpct.textContent=Math.round(shown*100)+'%';if(shown>.985&&!done)finish();else if(!done)requestAnimationFrame(tick)};requestAnimationFrame(tick);
setTimeout(()=>setP(1),4000);
lenis&&lenis.stop();window.scrollTo(0,0);
function finish(){done=true;lbar.style.transform='scaleX(1)';lpct.textContent='100%';
  setTimeout(()=>{$('#loader').classList.add('done');lenis&&lenis.start();film.play().catch(()=>{});
    gsap.to(film,{opacity:1,duration:2,ease:'power2.out',delay:.3});
    gsap.to('.hdr .anim',{opacity:1,y:0,duration:1.4,ease:E,stagger:.06,delay:.7});
    setTimeout(()=>{$('#loader').style.display='none'},1400)},250)}

/* timed captions (founder voice) */
const cues=CFG.cues||[];
const cap=$('#cap'); let cur=-1;
film.addEventListener('timeupdate',()=>{
  const t=film.currentTime; const i=cues.findIndex(c=>t>=c[0]&&t<c[1]);
  if(i!==cur){cur=i;cap.classList.add('out');if(i>-1){setTimeout(()=>{cap.textContent=cues[i][2];cap.classList.remove('out')},380)}}
});

/* sound toggle */
const sb=$('#sound');
sb.addEventListener('click',()=>{film.muted=!film.muted;if(!film.muted){film.volume=.7;film.play()}sb.classList.toggle('on',!film.muted);sb.setAttribute('aria-pressed',!film.muted);$('#soundLabel').textContent=film.muted?'Sound on':'Sound off'});

/* hero is covered by the letter: push back + dim */
if($('#letter'))gsap.timeline({scrollTrigger:{trigger:'#letter',start:'top bottom',end:'top top',scrub:true}})
  .to(film,{scale:1.08,ease:'none'},0).to('#heroDim',{opacity:.55,ease:'none'},0);
if($('#letter')){ScrollTrigger.create({trigger:'#letter',start:'top top',onEnter:()=>film.pause(),onLeaveBack:()=>film.play()});
ScrollTrigger.create({trigger:'#letter',start:'top 40px',onEnter:()=>{if(!film.muted){film.muted=true;sb.classList.remove('on');$('#soundLabel').textContent='Sound on'}}});}
/* header ink: light over film/dark/full-bleed media, dark over cream */
const hdr=$('#hdr');
function lightAt(y){
  const inR=(el)=>{if(!el)return false;const r=el.getBoundingClientRect();return r.top<=y&&r.bottom>=y};
  const L0=$('#letter');if(L0&&L0.getBoundingClientRect().top>y)return true;
  if(inR($('#world'))||inR($('.hero-dark')))return true;
  if(inR($('.quote .box')))return true;
  for(const s of ['#backwards','#contact']){const m=$(s+' .media');if(inR(m)){const c=getComputedStyle(m).clipPath.match(/[\d.]+%/g);if(c&&parseFloat(c[0])<3)return true}}
  return false;
}
let lastY=0;
const updHdr=()=>{const y=scrollY,menuOpen=document.querySelector('.menu.open,.drawer.open');
  hdr.classList.toggle('dark',!lightAt(30));
  const L=$('#letter');const past=L?L.getBoundingClientRect().top<=0:scrollY>innerHeight;
  hdr.classList.toggle('solid',past);
  if(!menuOpen&&Math.abs(y-lastY)>4){hdr.classList.toggle('hide',past&&y>lastY);lastY=y}};
ScrollTrigger.addEventListener('refresh',updHdr);gsap.ticker.add(updHdr);

/* handwritten letter: each line "writes" in */
$$('.letter .w').forEach((w,i)=>{
  gsap.to(w,{clipPath:'inset(0 0% 0 0)',duration:1.6,ease:'power2.inOut',scrollTrigger:{trigger:'.letter .note',start:'top 70%'},delay:i*.55});
});

/* WORLD: parallax columns + sticky lines */
if($('#world')){gsap.to('[data-col="a"]',{yPercent:-38,ease:'none',scrollTrigger:{trigger:'#world',start:'top bottom',end:'bottom top',scrub:true}});
gsap.to('[data-col="b"]',{yPercent:-62,ease:'none',scrollTrigger:{trigger:'#world',start:'top bottom',end:'bottom top',scrub:true}});
const say=$$('.world .say span');
const wt=gsap.timeline({scrollTrigger:{trigger:'#world',start:'top top',end:'bottom bottom',scrub:.6}});
say.forEach((s,i)=>wt.fromTo(s,{opacity:0,y:18,filter:'blur(8px)'},{opacity:1,y:0,filter:'blur(0px)',duration:1,ease:'power2.out'},i*1.1));
wt.to({},{duration:.8});}

/* line-mask heading reveals */
$$('[data-lines]').forEach(h=>{
  gsap.from($$('.ln>span',h),{yPercent:110,duration:1.5,ease:E,stagger:.09,scrollTrigger:{trigger:h,start:'top 85%'}});
});
/* fades */
$$('[data-fade]').forEach(el=>{
  const kids=[...el.children].filter(c=>!c.matches('[data-lines]'));
  gsap.from(kids,{y:30,opacity:0,duration:1.4,ease:E,stagger:.12,scrollTrigger:{trigger:el,start:'top 85%'}});
});
/* image reveals: wipe up + settle */
$$('.reveal').forEach(r=>{
  const m=r.querySelector('img,video');
  gsap.fromTo(r,{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.6,ease:E,scrollTrigger:{trigger:r,start:'top 90%'}});
  if(m&&!m.hasAttribute('data-parallax'))gsap.fromTo(m,{scale:1.25},{scale:1,duration:2,ease:E,scrollTrigger:{trigger:r,start:'top 90%'}});
});
/* parallax speeds */
$$('[data-speed]').forEach(el=>{const s=+el.dataset.speed;gsap.to(el,{yPercent:-s,ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:true}})});
$$('[data-parallax]').forEach(m=>{gsap.fromTo(m,{yPercent:-8,scale:1.2},{yPercent:8,scale:1.2,ease:'none',scrollTrigger:{trigger:m.parentElement,start:'top bottom',end:'bottom top',scrub:true}})});

/* word-by-word scrubbed text */
function splitWords(el){
  const walk=(node)=>{[...node.childNodes].forEach(n=>{
    if(n.nodeType===3){const frag=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(p=>{if(!p)return;if(/^\s+$/.test(p))frag.appendChild(document.createTextNode(p));else{const s=document.createElement('span');s.className='wd';s.textContent=p;frag.appendChild(s)}});n.replaceWith(frag)}
    else if(n.nodeType===1&&n.tagName!=='CITE')walk(n);
  })};walk(el);return $$('.wd',el);
}
$$('[data-words]').forEach(el=>{
  const w=splitWords(el);
  const ex=el.closest('.expand');
  if(ex){gsap.timeline({scrollTrigger:{trigger:ex,start:'top top',end:'bottom bottom',scrub:true}}).to(el,{opacity:1,duration:.05},.56).to(w,{opacity:1,stagger:.012,duration:.08,ease:'none'},.58);}
  else gsap.to(w,{opacity:1,stagger:.1,ease:'none',scrollTrigger:{trigger:el,start:'top 85%',end:'top 40%',scrub:true}});
});

/* expanding media (template's growing frame) */
const mob=matchMedia('(max-width:900px)').matches;
[['#backwards','.media'],['#contact','.media']].forEach(([s,m])=>{
  const media=$(s+' '+m);if(!media)return;
  gsap.timeline({scrollTrigger:{trigger:s,start:'top top',end:'bottom bottom',scrub:true}})
    .to(media,{clipPath:'inset(0% 0% 0% 0%)',ease:'power2.inOut',duration:.55},0)
    .to(media.querySelector('video,img'),{scale:1,ease:'power2.inOut',duration:.55},0)
    .to({},{duration:.45});
});
gsap.from('#contact .in>*',{y:40,opacity:0,stagger:.12,duration:1.4,ease:E,scrollTrigger:{trigger:'#contact',start:'35% top'}});

/* footer slides up from beneath */
gsap.from('#foot .site, #foot .bot',{yPercent:-12,opacity:.3,ease:'none',scrollTrigger:{trigger:'#foot',start:'top bottom',end:'bottom bottom',scrub:true}});

/* FAQ accordion */
$$('.qa button').forEach(b=>b.addEventListener('click',()=>{
  const q=b.parentElement,a=q.querySelector('.a'),open=q.classList.toggle('open');
  a.style.height=open?a.scrollHeight+'px':'0px';setTimeout(()=>ScrollTrigger.refresh(),750);
}));

/* menu */
const menu=$('#menu');
function openMenu(){menu.classList.add('open');menu.setAttribute('aria-hidden','false');$$('nav a',menu).forEach((a,i)=>a.style.transitionDelay=(.25+i*.04)+'s');lenis&&lenis.stop()}
function closeMenu(){if(!menu.classList.contains('open'))return;menu.classList.remove('open');menu.setAttribute('aria-hidden','true');$$('nav a',menu).forEach(a=>a.style.transitionDelay='0s');lenis&&lenis.start()}
$('#openMenu').addEventListener('click',openMenu);
$$('a[href]:not([href^="#"])',menu).forEach(a=>a.addEventListener('click',closeMenu));
$$('[data-close]',menu).forEach(b=>b.addEventListener('click',closeMenu));

/* drawers */
const dr=$('#drawer'),labels=CFG.labels||{};
function openDrawer(k){const t=$('#t-'+k);if(!t)return;$('#dBody').innerHTML=t.innerHTML;$('#dLabel').textContent=labels[k];dr.querySelector('.panel').scrollTop=0;dr.classList.add('open');dr.setAttribute('aria-hidden','false');lenis&&lenis.stop();
  gsap.from($$('#dBody>*'),{y:24,opacity:0,stagger:.04,duration:1.1,ease:E,delay:.35})}
function closeDrawer(){if(!dr)return;dr.classList.remove('open');dr.setAttribute('aria-hidden','true');lenis&&lenis.start()}
$$('[data-drawer]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();const k=b.dataset.drawer;if(menu.classList.contains('open')){closeMenu();setTimeout(()=>openDrawer(k),450)}else openDrawer(k)}));
$$('[data-dclose]',dr).forEach(b=>b.addEventListener('click',closeDrawer));

/* testimonial video modal */
const vm=$('#vmodal'),vp=$('#vplayer');if(vm){
const openV=()=>{vm.classList.add('open');vp.currentTime=0;vp.play();film.pause();lenis&&lenis.stop()};
const closeV=()=>{vm.classList.remove('open');vp.pause();film.play();lenis&&lenis.start()};
$('#playTestimonial').addEventListener('click',openV);
$('#playTestimonial').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openV()}});
$('#vclose').addEventListener('click',closeV);
vm.addEventListener('click',e=>{if(e.target===vm)closeV()});}
addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();closeDrawer();if(vm&&vm.classList.contains('open'))closeV()}});

/* lazy-load section videos shortly before they arrive; pause when offscreen */
const io=new IntersectionObserver(es=>es.forEach(en=>{const v=en.target;
  if(en.isIntersecting){if(v.dataset.src){v.src=v.dataset.src;v.removeAttribute('data-src');v.preload='auto'}v.play().catch(()=>{})}else v.pause()}),{rootMargin:'600px 0px'});
$$('video[data-src]').forEach(v=>io.observe(v));

addEventListener('load',()=>ScrollTrigger.refresh());
})();
