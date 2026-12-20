// The first four objects live in every parlour. The remaining pair changes
// with each set. The host can change sets without redealing private roles.
export const rooms=[
 ['Music room','A guest killed the pianist at midnight.','rose','watch'],
 ['Dressing room','A guest stabbed the magician backstage.','comb','ticket'],
 ['Opera house','A guest poisoned the tenor before his high note.','fan','rose'],
 ['Observatory','The astronomer died before she could name the new star.','glass','watch'],
 ['Glasshouse','The botanist was found under the night-blooming orchid.','apple','cup'],
 ['Dead letter office','The postmaster died with an unmailed confession in his hand.','pencil','letter']
]
export const filmProps={
 verona:['letter','rose'],train:['ticket','pencil'],lighthouse:['cup','watch'],observatory:['apple','glass'],
 salon:['bag','ticket'],heath:['cup','knife'],window:['ticket','pencil'],
 shop:['watch','cup'],ship:['letter','watch'],customs:['apple','glass']
}
export const common=['hat','pipe','lens','knife']
export const objects=[...new Set([...common,...rooms.flatMap(r=>r.slice(2)),...Object.values(filmProps).flat()])]
export function roomIndex(s){
 if(Number.isInteger(s.setting)&&rooms[s.setting])return s.setting
 if(s.format==='murder')return Math.max(0,s.round-1)%rooms.length
 return ['show','jam','radio'].includes(s.format)?2:s.format==='shoulder'?1:0
}
