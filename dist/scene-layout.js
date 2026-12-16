// IDs are stable across changes to the scene editor's list.
export const sceneDefaults=Object.fromEntries([18,19,20,21,22].map(id=>[id,{x:0,y:0,z:0}]));
export function prepareLayout(THREE,entries){
 for(const e of entries){
  e.node=new THREE.Group();
  e.object.parent.add(e.node);
  e.node.add(e.object);
 }
}
export function applyLayout(entries,state,i){
 const s=state[i];
 for(const axis of ['x','y','z']){
  s[axis]=Math.max(-12,Math.min(12,Number(s[axis])||0));
  entries[i].node.position[axis]=s[axis];
 }
}
