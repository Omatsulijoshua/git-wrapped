import test from 'node:test';
import assert from 'node:assert/strict';
import {storyLayout} from '../src/lib/story-layout.mjs';
test('story canvas fits phone, safe-area, tablet, and short landscape content boxes',()=>{
 for(const [width,height] of [[320,508],[360,640],[375,575],[390,740],[430,820],[768,940],[844,300],[1024,680],[1440,820]]){
  const {baseH,scale}=storyLayout(width,height);
  assert.ok(scale>0&&Number.isFinite(scale));
  assert.ok(390*scale<=width+.01,`${width}×${height}: horizontal fit`);
  assert.ok(baseH*scale<=height+.01,`${width}×${height}: vertical fit`);
 }
 assert.equal(storyLayout(844,300).mobile,true);
 assert.equal(storyLayout(375,700).mobile,true);
 assert.equal(storyLayout(1440,1000).scale,1);
});
