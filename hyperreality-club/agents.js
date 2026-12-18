// The people on the switchboard play from a fixed, local repertoire.
// Only authored lines are spoken. Guest messages never enter the voice bank.
export const agentNames=['Midge','Hector','Pixel','Lulu','Dizzy','Moss','Moth','Coil']
const roles=[
 ['Midge speaking. Is this the applause department?', 'One day I clapped so hard I answered myself.', 'Show me a face that deserves a standing ovation.'],
 ['Hector here. I have sealed the other end of the wire.', 'I suspect someone has been polishing the shadows.', 'Look innocent. Now try the other eyebrow.'],
 ['Pixel online. You sound almost three dimensional.', 'I collect the little squares that fall off bad connections.', 'Freeze for a moment. I want to remember you at this resolution.'],
 ['Lulu here. We have the whole balcony to ourselves.', 'I used to sing the high notes for a flock of chandeliers.', 'Give me the smallest possible opera. One breath.'],
 ['Dizzy here. Is the room still spinning on your end?', 'I went out for a walk and came back as a revolving door.', 'Can you turn your head without taking the room with you?'],
 ['Moss here. Lean in. The carpet is listening.', 'Under this table there is a very small forest.', 'Hold still for three seconds. See what grows.'],
 ['Moth speaking. You found my favourite light.', 'Up close, every window is an invitation.', 'Wave to me as if we met in a dream.'],
 ['Coil here. I was just thinking of you. Tomorrow.', 'The last person on this line was my own echo.', 'Draw a circle in the air. Can you find the beginning?']
]
// Moon, Star, Eye, Key, Flame, Heart, Crown, Spiral, clockwise.
const riddles=[
 'A silver crescent. Something took a bite out of the night.',
 'Five sharp points. Make a wish before it falls.',
 'It has a pupil but it never goes to school.',
 'It has teeth and turns inside a lock.',
 'It dances when you light a match.',
 'Two lobes, one point. It beats under your ribs.',
 'A little palace of points, fit for a queen’s head.',
 'A curling line. Follow it in and you get dizzy.'
]
const leads=['Take a bow.','Evidence.','Zoom in.','Picture this.','Hold tight.','Listen closely.','In the light.','Here it comes.']
export const linesFor=name=>{
 const i=Math.max(0,agentNames.indexOf(name))
 const [hello,story,dare]=roles[i]
 return {
  hello,story,dare,
  blind:'I can’t see behind you. Move your seat a little farther from mine.',
  right:'That’s the one. Now, what’s behind you?',
  wrong:'Try another one. Look just above my head.',
  solved:'We make a good pair. Let’s try another spot.',
  ...Object.fromEntries(riddles.map((r,j)=>['hint'+j,leads[i]+' '+r+' What’s behind me?']))
 }
}
export const agentLines=name=>Object.values(linesFor(name))
export function reply(name,message,n){
 const lines=linesFor(name)
 if(/\b(hello|hi|hey|who|name)\b/i.test(message))return lines.hello
 if(/\b(dare|ask|game|perform|sing|dance|question)\b/i.test(message))return lines.dare
 if(/\b(why|what|tell|secret|story|truth)\b/i.test(message))return lines.story
 return [lines.story,lines.dare,lines.hello][n%3]
}
