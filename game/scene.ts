import Phaser from 'phaser';

type Hero = 'pulse' | 'rivet' | 'prism';
type Mission = 'relay' | 'broker' | 'buffer' | 'rover' | 'crane' | 'control' | 'network' | 'tokens' | 'denoise' | 'finale';
type Frame = { values: number[], label: string, pose: number };
const colors = { pulse: 0x51f5de, rivet: 0xffc449, prism: 0xe2a2ff };
const rows = { pulse: 0, rivet: 1, prism: 2 };
const navy = 0x091628;

class Harbour extends Phaser.Scene {
  frame: Frame = { values: [], label: '', pose: 0 };
  private actor!: Phaser.GameObjects.Image;
  private display!: Phaser.GameObjects.Graphics;
  private caption!: Phaser.GameObjects.Text;
  private tracer!: Phaser.GameObjects.Arc;
  private particles: Phaser.GameObjects.Rectangle[] = [];
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private path: number[][] = [];
  private start = 0;
  private ferry?: Phaser.GameObjects.Container;
  private cable?: Phaser.GameObjects.Graphics;

  constructor(private hero: Hero, private mission: Mission) { super('Harbour'); }

  preload() {
    this.load.image('coast', new URL('assets/story/chapters.png', document.baseURI).href);
    this.load.image('crew', new URL('assets/story/crew.png', document.baseURI).href);
  }

  create() {
    const row = rows[this.hero], tone = colors[this.hero];
    const coast = this.textures.get('coast');
    const {width, height} = coast.getSourceImage();
    coast.add('view', 0, Math.floor(width*.43), Math.floor(row*height/3)+4,
      Math.floor(width*.57), Math.floor(height/3)-8);
    this.add.image(360,170,'coast','view').setDisplaySize(720,340);
    this.add.rectangle(360,170,720,340,navy,.28);
    const crew = this.textures.get('crew');
    const source = crew.getSourceImage();
    const w = Math.floor(source.width/3), h = Math.floor(source.height/3);
    for (let i=0; i<9; i++) crew.add('pose'+i,0,(i%3)*w+3,Math.floor(i/3)*h+3,w-6,h-10);
    this.actor = this.add.image(-8,342,'crew','pose'+row*3).setOrigin(0,1).setDisplaySize(337,337);
    this.add.rectangle(512,172,381,254,navy,.92).setStrokeStyle(2,tone,.8);
    this.add.rectangle(512,252,375,2,tone,.35);
    this.display = this.add.graphics();
    this.caption = this.add.text(512,276,'',{fontFamily:'sans-serif',fontSize:'22px',fontStyle:'bold',color:'#ffffff'}).setOrigin(.5);
    this.tracer = this.add.circle(0,0,8,0xffffff).setStrokeStyle(4,tone);
    if (this.mission === 'finale') {
      this.cable = this.add.graphics();
      const hull = this.add.graphics();
      hull.fillStyle(0xffb637).fillRoundedRect(-24,-40,48,30,4);
      hull.fillStyle(0x14253d).fillRect(-18,-35,14,11).fillRect(3,-35,14,11);
      hull.fillStyle(0xeaf4ff).fillPoints([{x:-40,y:-14},{x:40,y:-14},{x:29,y:4},{x:-26,y:4}],true);
      hull.lineStyle(4,0xeaf4ff).lineBetween(-13,-40,-13,-56);
      hull.fillStyle(0xff6655).fillCircle(-13,-56,6);
      this.ferry = this.add.container(642,170,[hull]);
    }
    if (!this.reduced) {
      for (let i=0; i<18; i++) {
        const rain = this.hero === 'pulse';
        this.particles.push(this.add.rectangle(Math.random()*720,Math.random()*340,2,rain ? 18 : 4,tone,.55).setAngle(20));
      }
    }
    this.paint(this.frame);
    this.game.canvas.dataset.ready = 'true';
  }

  paint(frame: Frame) {
    this.frame = frame;
    if (!this.actor) return;
    const row = this.mission === 'finale' ? frame.values[0] : rows[this.hero];
    this.actor.setFrame('pose'+(row*3+frame.pose));
    this.caption.setText(frame.label);
    this.caption.setScale(Math.min(1,354 / Math.max(this.caption.width,1)));
    this.start = this.time.now;
    const g = this.display.clear(), tone = colors[this.hero];
    const v = frame.values;
    const line = (x:number,y:number,X:number,Y:number,c=tone,size=5) =>
      g.lineStyle(size,c).lineBetween(x,y,X,Y);
    const node = (x:number,y:number,active=true,r=13) =>
      g.fillStyle(active ? tone : 0x364761).fillCircle(x,y,r).lineStyle(3,0xffffff,.65).strokeCircle(x,y,r);
    this.path = [];
    if (this.ferry) {
      const [pilot,distance,signal,verified] = v;
      g.fillStyle(0x226488).fillRect(325,174,374,72);
      g.fillStyle(0xe6a43c).fillRect(326,148,60,94);
      for (let i=0;i<11;i++) line(343+i*30,198+i%3*13,363+i*30,198+i%3*13,0x78cdee,3);
      this.tweens.killTweensOf(this.ferry);
      this.tweens.add({targets:this.ferry,x:426+distance*2.16,duration:this.reduced ? 0 : 540,ease:'Sine.easeInOut'});
      node(361,111,true);
      if (signal) this.path = [[361,111],[500,75],[640,111]];
      if (!verified && signal) node(499,140,true,12);
      if (verified) line(361,111,361,148,0x6affb4,6);
      if (pilot === 1) this.path = [];
    } else if (this.mission === 'relay' && v.length > 1) {
      const y = 234 - v[1]*2.2;
      for (let x=345; x<685; x+=4) {
        const wave = y + 9*Math.sin((x-515)/23);
        g.fillStyle(tone,.24).fillRect(x,wave,4,245-wave);
        g.fillStyle(tone).fillRect(x,wave,4,4);
      }
      for (let i=0;i<8;i++) line(361,234-i*22,376,234-i*22,0xc4fff8,3);
      g.fillStyle(0xfcae36).fillRoundedRect(490,y-11,50,20,8);
      line(515,y-13,515,y-47,0xffffff,5);
      node(515,y-48,true,7);
    } else if (this.mission === 'relay' || this.mission === 'broker') {
      const branches = this.mission === 'relay' ? [147] : [83,147,211];
      const live = v[0] || 0;
      line(360,147,495,147,live ? tone : 0x46546f);
      branches.forEach((y,i) => {
        const on = this.mission === 'relay' ? live >= 2 : !!(live & (1<<i));
        line(495,147,657,y,on ? tone : 0x46546f);
        node(657,y,on);
        if (on) this.path = [[360,147],[495,147],[657,y]];
      });
      if (!this.path.length && live) this.path = [[360,147],[495,147]];
      node(360,147,true,17); node(495,147,!!live,21);
      for (let i=0;i<3;i++) g.lineStyle(3,tone,.8-i*.2).beginPath().arc(360,147,26+i*9,-1.1,1.1).strokePath();
    } else if (this.mission === 'buffer') {
      for (let i=0; i<3; i++) {
        g.fillStyle(i<v[0] ? tone : 0x354865).fillRoundedRect(356+i*64,110,53,77,7);
        if (i<v[0]) for (let k=0;k<3;k++) line(366+i*64,130+k*14,397+i*64,130+k*14,navy,4);
      }
      node(650,147,!!v[1],22);
      if (v[1]) this.path = [[546,147],[650,147]];
    } else if (this.mission === 'crane') {
      const a = Phaser.Math.DegToRad(v[0] || 0), b = a+Phaser.Math.DegToRad(v[1] || 0);
      const x = 471+76*Math.sin(a), y = 222-76*Math.cos(a);
      const X = x+76*Math.sin(b), Y = y-76*Math.cos(b);
      line(407,230,534,230,0x7093a8,9);
      line(471,222,x,y,tone,19); line(x,y,X,Y,tone,14);
      node(471,222,false); node(x,y,false); node(X,Y,true,9);
      g.lineStyle(4,0xffffff).strokeCircle(525,129,17);
    } else if (this.mission === 'rover' || this.mission === 'control') {
      const moving = this.mission === 'rover';
      const x = moving ? 380 + (v[0] || 0)*65 : 361+Math.min(305, (v[0] || 0)*1.65);
      const y = moving ? 87+(v[1] || 0)*33 : 166;
      if (moving) {
        for (let i=0;i<5;i++) for (let j=0;j<5;j++) g.fillStyle(0x44607d).fillCircle(380+i*65,87+j*33,4);
      } else {
        line(350,190,678,190,0x6d879b);
        line(526,82,526,213,0x50e6b8,4);
      }
      g.fillStyle(tone).fillRoundedRect(x-23,y-13,46,25,6);
      node(x-14,y+12,false,7); node(x+14,y+12,false,7);
      const angle = (v[2] || 0)*Math.PI/2;
      line(x,y,x+31*Math.cos(angle),y+31*Math.sin(angle),0xffffff,5);
    } else if (this.mission === 'network') {
      const columns = [[102,187],[102,187],[147],[147]];
      columns.forEach((ys,i) => {
        const x = 367+i*96;
        ys.forEach((y,j) => {
          for (const next of columns[i+1] || []) line(x,y,x+96,next,0x815caa,3);
          const layers = [v,[v[0]+v[1],Math.max(0,v[0]-v[1])],[v[0]+v[1]-Math.max(0,v[0]-v[1])],[v[2]]];
          node(x,y,!!layers[i][j]);
        });
      });
      if (v[0] || v[1]) this.path = [[367,v[0]?102:187],[463,102],[559,147],[655,147]];
    } else if (this.mission === 'tokens') {
      const north = v[0] ?? 50;
      [north,100-north].forEach((p,i) => {
        g.fillStyle(0x354865).fillRoundedRect(354,97+i*67,317,38,6);
        if (p) g.fillStyle(i ? tone : 0x72bafa).fillRect(354,97+i*67,317*p/100,38);
      });
    } else {
      v.forEach((bit,i) => g.fillStyle(bit ? tone : 0x293956).fillRect(419+i%7*27,55+Math.floor(i/7)*27,24,24));
    }
    this.tracer.setVisible(!!this.path.length);
  }

  update(time:number, delta:number) {
    if (!this.actor) return;
    if (this.ferry && this.cable) {
      this.ferry.y = 170 + (this.reduced ? 0 : Math.sin(time*.003)*4);
      this.cable.clear();
      if (this.frame.values[3]) this.cable.lineStyle(4,0xffd35f).lineBetween(360,148,this.ferry.x-25,this.ferry.y-8);
    }
    for (const p of this.particles) {
      p.y = (340 + p.y + delta*(this.hero === 'pulse' ? .21 : -.023))%340;
      p.x = (720 + p.x - delta*.018)%720;
    }
    if (this.path.length) {
      const t = (this.reduced ? .999 : (Math.max(0,time-this.start)%1200)/1200)*(this.path.length-1);
      const i = Math.max(0,Math.floor(t)), a = this.path[i], b = this.path[i+1];
      this.tracer.setPosition(Phaser.Math.Linear(a[0],b[0],t-i), Phaser.Math.Linear(a[1],b[1],t-i));
    }
  }
}

export function mount(parent:HTMLElement, hero:Hero, mission:Mission) {
  const scene = new Harbour(hero,mission);
  const game = new Phaser.Game({
    type:Phaser.CANVAS, parent, width:720, height:340, scene, banner:false,
    fps:{target:30,forceSetTimeOut:true}, audio:{noAudio:true}, loader:{imageLoadType:'HTMLImageElement'},
    input:{keyboard:false,mouse:false,touch:false,gamepad:false}, autoFocus:false
  });
  return {
    paint: (values:number[],label:string,pose=1) => scene.paint({values,label,pose}),
    destroy: () => game.destroy(true)
  };
}
