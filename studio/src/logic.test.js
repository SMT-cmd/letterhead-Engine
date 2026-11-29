import assert from 'node:assert/strict';
import {parseSlot,extractFields,makeBlocks,positionOptions,normalizeImportedText,canVisitStage} from './logic.js';
const text='Subject: Example\nReference: TEST-1\nDate: 1 January 2026\nThe director Jane Doe is authorized.\n[SIGNATURE: Jane Doe | Director]\n[SIGNATURE: Other Person | Director]';
const sign={id:'1',name:'Jane Doe',role:'Director',src:'data:image/png;base64,test',position:'slot:4'};
assert.equal(parseSlot('Normal sentence'),null);
assert.equal(parseSlot('[SIGNATURE: Jane Doe | Director]').role,'Director');
assert.deepEqual(extractFields(text),{subject:'Example',reference:'TEST-1',date:'1 January 2026'});
assert.equal(makeBlocks(text,[])[4].src,'');
assert.equal(makeBlocks(text,[sign])[4].src,sign.src);
assert.equal(makeBlocks(text,[sign])[5].src,'');
assert.equal(makeBlocks(text,[{...sign,name:'Wrong signer'}])[4].src,'');
assert.equal(makeBlocks(text,[sign])[3].text,'The director Jane Doe is authorized.');
assert.equal(makeBlocks(text,[{...sign,position:'end'}]).at(-1).src,sign.src);
assert.ok(positionOptions(text,'Jane Doe').some(x=>x.value==='slot:4'));
assert.ok(!positionOptions(text,'Jane Doe').some(x=>x.value==='slot:5'));
console.log('11 document-model checks passed');

assert.equal(normalizeImportedText('[SIGNATURE: Jane\nDoe | Director]'),'[SIGNATURE: Jane Doe | Director]');
assert.equal(makeBlocks(text,[])[4].position,'slot:4');

assert.equal(canVisitStage('import',''),true);
assert.equal(canVisitStage('edit',''),true);
assert.equal(canVisitStage('sign',''),false);
assert.equal(canVisitStage('export','   '),false);
assert.equal(canVisitStage('sign','letter'),true);
assert.equal(canVisitStage('export','letter'),true);
assert.equal(canVisitStage('unknown','letter'),false);
console.log('20 document model and navigation assertions passed');
