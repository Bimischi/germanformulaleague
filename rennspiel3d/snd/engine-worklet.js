// GFL Motor-Synthesizer (eigene Arbeit, keine Aufnahmen).
// Jeder Zylinder erzeugt einen Abgasimpuls nach Zuendfolge (Kurbelwinkel 0..720 Grad).
// Danach: Auspuffresonanz je Bank (Kammfilter), Daempfer (Tiefpass), Verzerrung, Turbo, Hybrid, Elektro.
class GflEngine extends AudioWorkletProcessor{
  static get parameterDescriptors(){return [{name:'rpm',defaultValue:1000,minValue:0,maxValue:20000,automationRate:'k-rate'},{name:'load',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},
    {name:'ind',defaultValue:.4,minValue:0,maxValue:2,automationRate:'k-rate'}];}   // ind: Ansauggeraeusch/Mechanik (Cockpit lauter)
  constructor(o){super();this.c=null;this.sr=sampleRate;this.port.onmessage=e=>{try{this.set(e.data);}catch(x){this.port.postMessage(String(x));}};if(o&&o.processorOptions&&o.processorOptions.cfg)this.set(o.processorOptions.cfg);}
  rnd(){this.sd=(this.sd*16807)%2147483647;return this.sd/2147483647;}
  reset(){var c=this.c;this.t=new Float32Array(this.n).fill(1e9);this.amp=new Float32Array(this.n);this.ph=0;
    this.B=[new Float32Array(8192),new Float32Array(8192)];this.wi=0;this.f1=[0,0];this.f2=[0,0];this.hp=[0,0];this.hx=[0,0];
    this.boost=0;this.bo=0;this.tph=0;this.hph=0;this.eph=[0,0,0,0];this.rpm=c.idle;this.load=0;this.lastLoad=0;this.sv=[0,0];this.pls=0;this.ind=.4;}
  set(c){this.c=c;this.n=c.ev?0:c.ang.length;this.sd=c.seed||12345;this.pa=new Float32Array(this.n);
    for(var i=0;i<this.n;i++)this.pa[i]=1+(c.unev||.1)*(this.rnd()*2-1);
    this.dl=[Math.min(8000,Math.round(this.sr/c.res[0])),Math.min(8000,Math.round(this.sr/c.res[1]))];
    this.norm=1;this.reset();var s=0,N=12000,r=c.idle+(c.max-c.idle)*.65;for(var k=0;k<N;k++){var o=this.tick(r,1,true);s+=o*o;}
    this.norm=.3/Math.sqrt(s/N+1e-9);this.reset();}
  tick(rpm,load,cal){var c=this.c,sr=this.sr,o0=0,o1=0;
    if(!c.ev){var dph=rpm*6/sr,p0=this.ph,p1=p0+dph,iv=(720/this.n)/(rpm*6),tau=Math.max(.00009,iv*c.tw),lim=tau*9,crk=!cal&&load<.05&&rpm>c.max*.4;
      for(var i=0;i<this.n;i++){var a=c.ang[i];
        if((p0<=a&&p1>a)||(p1>=720&&a<p1-720)){this.t[i]=0;var m=this.pa[i]*(1+.07*(Math.random()*2-1))*(.16+.84*load);
          if(crk){m=Math.random()<c.pop?1.3+Math.random()*1.2:m*.6;}this.amp[i]=m;}
        var tt=this.t[i];if(tt<lim){var x=tt/tau,v=this.amp[i]*x*Math.exp(1-x)*(1-c.nz+c.nz*(Math.random()*2-1));if(c.bank[i])o1+=v;else o0+=v;this.pls+=Math.abs(v);}
        this.t[i]=tt+1/sr;}
      this.ph=p1>=720?p1-720:p1;
      var wi=this.wi;for(var b=0;b<2;b++){var B=this.B[b],x2=b?o1:o0,y=x2+c.fb*B[(wi-this.dl[b]+8192)&8191];B[wi]=y;if(b)o1=y;else o0=y;}this.wi=(wi+1)&8191;
      var fc=Math.min(16000,c.lp*(.4+.6*load)*(.55+.45*rpm/c.max)),a1=1-Math.exp(-6.2832*fc/sr),ah=1-Math.exp(-6.2832*35/sr);
      var ch=[o0,o1];for(var b2=0;b2<2;b2++){var z=ch[b2];this.f1[b2]+=a1*(z-this.f1[b2]);this.f2[b2]+=a1*(this.f1[b2]-this.f2[b2]);z=this.f2[b2]*.75+this.f1[b2]*.25;
        this.hx[b2]+=ah*(z-this.hx[b2]);z-=this.hx[b2];ch[b2]=z*this.norm;}
      o0=ch[0];o1=ch[1];if(cal)return (o0+o1)*.5;
      var d=c.dr;o0=Math.tanh(d*o0)/Math.tanh(d)*.8;o1=Math.tanh(d*o1)/Math.tanh(d)*.8;
      // Ansaugung: resonantes Rauschen (Airbox/Drosselklappe), folgt Drehzahl, unter Last lauter; Mechanik: Ventiltrieb-Klackern im Takt der Zuendungen
      var rn0=rpm/c.max,fi=Math.min(.45,6.2832*(350+2600*rn0)/sr*.5),q=.18,nzs=Math.random()*2-1,pl=this.pls;this.pls=0;
      var hp=nzs*(.25+.75*load)-this.sv[0]-q*this.sv[1];this.sv[1]+=fi*hp;this.sv[0]+=fi*this.sv[1];
      var ia=this.ind*(.012+.05*load)*(.25+rn0)*this.norm*2,mech=this.ind*.02*(Math.random()*2-1)*Math.min(1,pl*.6)*rn0;
      o0+=this.sv[1]*ia+mech;o1+=this.sv[1]*ia+mech;}
    else if(cal)return 0;
    var ex=0,rn=rpm/c.max;
    if(c.tb){var tgt=load*Math.min(1,rn*1.4);this.boost+=(tgt-this.boost)*(tgt>this.boost?1/(sr*.7):1/(sr*.12));
      if(this.lastLoad-load>.5&&this.boost>.4)this.bo=this.boost;this.lastLoad=load;
      this.tph+=6.2832*(1800+7500*this.boost)/sr;if(this.tph>6.2832)this.tph-=6.2832;ex+=c.tb*.05*this.boost*this.boost*Math.sin(this.tph);
      if(this.bo>.01){ex+=this.bo*.12*(Math.random()*2-1);this.bo*=Math.exp(-1/(sr*.09));}}
    if(c.hy){this.hph+=6.2832*(rpm/60*c.hyr)/sr;if(this.hph>6.2832)this.hph-=6.2832;ex+=c.hy*.03*(.35+.65*load)*(Math.sin(this.hph)+.35*Math.sin(2*this.hph));}
    if(c.ev){var f=rpm/60*c.evr,s=0,h=[1,2,3,6],w=[.5,.25,.18,.12];for(var j=0;j<4;j++){this.eph[j]+=6.2832*f*h[j]/sr;if(this.eph[j]>6.2832)this.eph[j]-=6.2832;s+=w[j]*Math.sin(this.eph[j]);}
      ex+=s*(.24+.55*load)*(.4+.6*rn)+(Math.random()*2-1)*.02*rn;}
    return [o0+ex,o1+ex];}
  process(inp,out,par){var o=out[0];if(!this.c){return true;}var L=o[0],R=o[1]||o[0],n=L.length,r0=this.rpm,r1=par.rpm[0],l0=this.load,l1=par.load[0];this.ind=par.ind[0];
    for(var i=0;i<n;i++){var f=(i+1)/n,v=this.tick(r0+(r1-r0)*f,l0+(l1-l0)*f,false);L[i]=v[0]*.72+v[1]*.28;R[i]=v[1]*.72+v[0]*.28;}
    this.rpm=r1;this.load=l1;return true;}
}
registerProcessor('gfl-engine',GflEngine);
