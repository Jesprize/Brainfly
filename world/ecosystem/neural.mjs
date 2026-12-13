import data from './flywire.json' with {type:'json'};
export const anatomy=data;
const scale=new Float64Array(data.cells.length);
for(const [,post,count] of data.edges)scale[post]+=count;

// Rate units integrate bounded synthetic sensory drive and the measured
// directed graph. Transmitter probabilities are a simplified sign estimate.
export function neuralStep(previous,senses,dt){
  const incoming=new Float64Array(previous.length);
  for(const [pre,post,count,sign] of data.edges)
    incoming[post]+=previous[pre]*sign*count/scale[post];
  const blend=1-Math.exp(-dt/.65);
  return previous.map((activity,i)=>{
    const sensory=senses[i%senses.length];
    const target=1/(1+Math.exp(-(3*sensory+2*incoming[i]-1.5)));
    return activity+blend*(target-activity);
  });
}
