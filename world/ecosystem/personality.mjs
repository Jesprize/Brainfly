export const personalities={curious:'Curious',social:'Social',habit:'Creature of habit'};
export function applyPersonality(f,choice){
 if(!Object.hasOwn(personalities,choice))return;
 f.personality=choice;
 if(choice==='curious')f.traits.curiosity=.42+.52*f.traits.curiosity;
 if(choice==='social')f.traits.sociability=.42+.52*f.traits.sociability;
 if(choice==='habit'){f.traits.caution=.42+.52*f.traits.caution;f.traits.curiosity*=.7}
}
