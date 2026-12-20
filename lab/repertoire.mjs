export const book=[
 ['specimen','Exquisite Assembly','face','Cut out five expressions. Make them act.','After 3, 2, 1 hold the pose until the bar fills. Or tap the cue to print it.'],
 ['twins','Countermouth','face','One mouth opens as its twin shuts. Trade the note without breathing together.','Hold Open or open your mouth. Release to close. Odd and even seats alternate.'],
 ['shutter','Blink Heist','face','Steal a pearl while the witness blinks. Get caught and it slips back.','The thief holds Steal during a blink and releases before the eye opens. Everyone else closes their eyes or holds Blink.'],
 ['past','The Third Yesterday','hand','Plant three ghosts. The next player has to remember where they lived.','Point or drag to a spot, then Stamp. Your partner repeats the order from memory.'],
 ['knots','Borrowed Limbs','pose','A red disk asks for somebody else’s elbow. Pass the pose around the room.','Move the named joint to the disk. For seated play, drag a dot with your finger.'],
 ['worm','Through the Fold','hand','A seed goes through a wormhole. Catch it on the other side of time.','Move vertically with a finger or drag. Match the height as the seed exits. The next player catches.'],
 ['slit','Two Slits','face','Two shutter choices make one pattern. In a group, everyone follows the lead seat. Solo, the mirror plays Dark then Light.','Choose Light or Dark in secret. Match or differ as directed. Your choice locks until both commit.'],
 ['echo','Missing Beat','hand','A pulse vanishes mid-bar. Put it back in exactly the right place.','Pinch or tap Beat when the moving needle should cross the red line. Listen across the gap.'],
 ['forgery','The Forgery','face','Study the five prints. One detail changes under cover of darkness.','Remember the ornament on each print. After the cut, press the number of the altered one.'],
 ['spirit','Automatic Writing','hand','A roomful of hands becomes a single pen drawing an impossible knot.','Steer with an index finger or drag. Each hand inks one arc, then passes it on.'],
 ['carbon','Double Exposure','face','Several translucent portraits. One nose. Get everyone into register.','Move your nose to the cross. Drag to move your print. Hold the overlap together.'],
 ['class','The Understudy','none','A pocket improv school. Trade offers with an understudy or improvise with friends.','Choose an exercise below. Read the rule, take the stage and play the next offer.']
].map(([id,name,kind,tag,how])=>({id,name,kind,tag,how}))
export const acts=['Yes','No','Suspicion','Laugh','Aria']
export const countIn=s=>Math.max(0,Math.ceil(3-(s.t-s.a)))
export const parts=['brow','left eye','right eye','nose','mouth']
export const cutOrder=[0,2,4,1,3]
export const verbs=['brow','blink','blink','smile','jaw']
export const words={brow:'Raise brows',blink:'Blink',smile:'Smile',jaw:'Open mouth'}
export const limb=['nose','left wrist','right wrist','left elbow','right elbow','left knee','right knee','left ankle','right ankle']
export const clamp=x=>Math.min(1,Math.max(0,x))
export const distance=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*.6)
export const loop=t=>[.5+.32*Math.sin(t*2),.5+.34*Math.cos(t*3+.4)]
export const beat=t=>t%1
const pick=n=>Math.floor(Math.random()*n)
const spot=()=>[.2+Math.random()*.6,.2+Math.random()*.6]
export function fresh(game=0,n=1,slow=false){
 return {game,n,slow,turn:0,points:0,t:0,a:0,fill:0,target:spot(),stamps:[],choices:[],marks:[],log:[],event:0,feedback:'',phase:'',k:game===0?0:pick(5),result:null,ready:[],joint:1,trail:[],held:[],ink:0,round:1,offset:game===0?pick(n):0}
}
export function role(s){
 const {game,turn,n,k}=s
 if(game===0)return (k+s.offset)%n
 if(game===3)return (s.stamps.length===3?turn+1:turn)%n
 return turn%n
}
const seat=i=>'Seat '+(i+1)
export function instruction(s,me=0){
 const i=role(s),own=me===i,call=own?'You':seat(i),d=s.t-s.a
 switch(s.game){
  case 0:return s.awake?(s.act==null?'Direct the face':acts[s.act]):call+' · '+words[verbs[s.k]]+' / '+parts[s.k]
  case 1:return (me+s.turn)%2?'Close · leave the other mouth open':'Open · your turn to sing'
  case 2:return !own?'Blink to let the thief pass':s.blind?'Steal now':'Wait for a blink'
  case 3:return call+(s.stamps.length<3?' · Stamp '+(s.stamps.length+1)+' of 3':' · Find ghost '+(s.step+1))
  case 4:return call+' · '+limb[s.joint]+' to red'
  case 5:return call+' · Catch at the '+(s.turn%2?'left':'right')+' gate'
  case 6:return s.result?s.feedback:s.ready.includes(me)?'Locked · waiting for others':(s.k%2?'Opposite shutters':'Matching shutters')+' · '+(s.n===1?(s.turn%2?'mirror plays Light':'mirror plays Dark'):'pair with '+seat(i))
  case 7:return call+' · '+(d<1.8?'Listen':'Put the beat back')
  case 8:return d<3?'Remember the prints':d<3.6?'Close your eyes':call+' · Which print changed?'
  case 9:return call+' · ink the red dot'
  case 10:return 'All noses to the cross'
  default:return 'Take the stage'
 }
}
function advance(s,success=true,label=''){
 s.turn++;s.a=s.t;s.event++;s.fill=0;s.points+=Number(success);s.feedback=label||(success?'Together':'Try again');s.target=spot()
 s.k=s.game===0?cutOrder[s.turn%5]:pick(5)
 if(s.game===0&&s.turn===5){s.awake=true;s.center=[.5,.5]}
 if(s.game===4)s.joint=(s.joint+1)%(s.slow?5:9)
 if(s.game===8)s.marks=[]
 s.held=[]
}
function check(s,ok,dt,len){
 s.fill=clamp(s.fill+dt*(ok?1:-1.25)/len)
 if(s.fill>=1)advance(s)
}
export function action(s,inputs,i,type,value){
 if(i<0||i>=s.n||s.waiting||s.over)return
 const d=s.t-s.a,own=i===role(s)
 if(s.game===0){
   if(s.awake){
     if(type==='act'&&Number.isInteger(value)&&acts[value]){
       s.act=value;s.a=s.t;s.event++
     }
     if(type==='move'&&Array.isArray(value)&&value.length===2&&value.every(Number.isFinite))s.center=value.map(clamp)
   }else if(own&&type==='pose'&&value===s.k&&!countIn(s))advance(s)
   return
 }
 if(s.game===3&&own&&type==='stamp'){
   const p=inputs[i].p.slice()
   if(s.stamps.length<3){
     s.stamps.push(p);s.step=0;s.a=s.t
   }else if(distance(s.stamps[s.step],p)<(s.slow?.145:.096)){
     if(++s.step===3){s.stamps=[];advance(s,true,'Three found')}
   }else{s.step=0;s.a=s.t;s.feedback='Look again';s.event++}
 }
 if(s.game===6&&type==='choice'&&[0,1].includes(value)&&!s.result&&!s.ready.includes(i)){
   s.choices[i]=value;s.ready.push(i)
   if(s.n===1)s.choices[1]=s.turn%2
   if(s.ready.length===s.n){
     const lead=role(s)
     const ok=s.choices.every((v,j)=>v===(s.choices[lead]^((j!==lead&&s.k%2)?1:0)))
     s.result=s.choices.slice();s.feedback=(ok?'Aligned':'Split')+' · '+s.result.map(v=>v?'Light':'Dark').join(' / ')
     s.won=ok;s.a=s.t
   }
 }
 if(s.game===7&&type==='beat'&&own&&d>1.3){
   const ok=Math.abs(d-2.4)<(s.slow?.34:.22)
   advance(s,ok,ok?'On time':d<2.4?'Early':'Late')
 }
 if(s.game===8&&type==='guess'&&own&&Number.isInteger(value)&&value>=0&&value<5&&d>=3.6){
   advance(s,value===s.k,'It was print '+(s.k+1))
 }
}
export function tick(s,inputs,dt){
 if(s.over||s.waiting||s.game===11)return
 dt=Math.min(.16,dt)*(s.slow?.68:1)
 s.t+=dt
 const i=role(s),v=inputs[i],d=s.t-s.a
 switch(s.game){
  case 0:
   if(s.awake){
     if(d>2.2)s.act=null
   }else if(!countIn(s))check(s,v[verbs[s.k]],dt,verbs[s.k]==='blink'?.09:.36)
   break
  case 1:check(s,inputs.every((q,j)=>q.seen&&q.jaw===((j+s.turn)%2===0)),dt,.53);break
  case 2:{
    s.blind=s.n===1?d%2.1>1.23:inputs.some((p,j)=>j!==i&&p.blink)
    if(v.pinch)s.fill=clamp(s.fill+(s.blind?1:-.7)*dt/1.45)
    if(s.fill>=1)advance(s,true,'Pearl stolen')
    break
  }
  case 4:{
    const p=v.manual?v.p:v.pose?.[s.joint]
    check(s,p&&distance(p,s.target)<(s.slow?.125:.085),dt,.36);break
  }
  case 5:
   if(d>=2.75){
     const ok=v.seen&&Math.abs(v.p[1]-s.target[1])<(s.slow?.21:.135)
     advance(s,ok,ok?'Caught':'Lost in transit')
   }break
  case 6:
   if(s.result&&d>1.55){
     s.choices=[];s.ready=[];s.result=null;advance(s,s.won,s.feedback)
   }break
  case 7:
   if(v.pinch&&!s.held[i])action(s,inputs,i,'beat')
   s.held[i]=v.pinch
   if(d>2.84)advance(s,false,'Missed')
   break
  case 8:
   if(!s.marks.length)s.marks=Array.from({length:5},()=>pick(4))
   break
  case 9:
   s.target=loop(s.ink/60*Math.PI*2)
   if(v.seen&&distance(v.p,s.target)<(s.slow?.16:.115)){
     s.ink++;s.trail.push(s.target)
     if(s.ink%10===0)advance(s,true,'Pass the pen')
   }break
  case 10:check(s,inputs.every(v=>v.seen&&distance(v.p,s.target)<(s.slow?.15:.092)),dt,.72);break
 }
 const limit=[5,8,3,3,6,7,5,6,4,6,5][s.game]
 if(s.game!==0&&s.turn>=limit)s.over=true
}
// The leader's memory holds sealed decisions. A guest gets only shared marks.
export function visible(s){
 const {choices,k,...rest}=s
 if(s.game===8){
   if(s.waiting)rest.marks=[1,2,3,0,2]
   if(s.t-s.a>=3.6)rest.marks=s.marks.map((v,i)=>i===k?(v+1)%4:v)
   return rest
 }
 return {...rest,k}
}
