import {test,expect,type Page} from '@playwright/test';
async function menu(page:Page){await page.getByRole('button',{name:'World menu',exact:true}).click();}
async function exportState(page:Page){
  await menu(page);
  const downloaded=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export world file',exact:true}).click();
  const download=await downloaded;
  const stream=await download.createReadStream();let json='';for await(const chunk of stream!)json+=chunk.toString();return JSON.parse(json);
}
test('playable world, real dashboard, creator commands and persistent saves',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',dialog=>dialog.accept());
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Pause simulation',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Pause simulation',exact:true}).click();
  await expect(page.getByRole('button',{name:'Resume simulation',exact:true})).toBeVisible();
  const initial=await exportState(page);expect(initial.world.agents).toHaveLength(50);
  await page.getByRole('button',{name:'Advance one tick',exact:true}).click();
  const stepped=await exportState(page);expect(stepped.world.tick).toBe(initial.world.tick+1);
  await page.getByRole('button',{name:'Observatory',exact:true}).click();
  await expect(page.getByRole('heading',{name:'A civilization, in motion.'})).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(50);
  await page.getByRole('button',{name:'World',exact:true}).click();
  await page.getByRole('button',{name:'New settler',exact:true}).click();
  const map=page.locator('canvas');const box=await map.boundingBox();
  await map.click({position:{x:box!.width/2,y:box!.height/2}});
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Advance one tick',exact:true}).click();
  const spawned=await exportState(page);expect(spawned.world.agents).toHaveLength(51);expect(spawned.world.commands.at(-1).kind).toBe('spawn');
  await menu(page);await page.getByRole('button',{name:'Save world',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('saved');
  await page.getByRole('button',{name:'Advance one tick',exact:true}).click();
  await menu(page);await page.getByRole('button',{name:'Load saved world',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('restored');
  const restored=await exportState(page);expect(restored.world.tick).toBe(spawned.world.tick);expect(restored.world.agents).toHaveLength(51);
  await page.locator('input[type=file]').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{"format":"genesis-save","schema":1,"world":null,"pendingCommands":[]}')});
  await expect(page.getByRole('alert')).toBeVisible();
  const afterBad=await exportState(page);expect(afterBad.world).toEqual(restored.world);
  expect(errors).toEqual([]);
});
test('local build room shows actual swarm assignments',async({page})=>{
  await page.goto('/build.html');await expect(page.getByText('Simulation architect',{exact:true})).toBeVisible();await expect(page.locator('.card')).toHaveCount(4);await expect(page.locator('#updated')).toContainText('Last agent update');
});
test('mobile layout remains usable without horizontal page overflow',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('button',{name:'Pause simulation',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  await page.getByRole('button',{name:'Observatory',exact:true}).click();await expect(page.getByRole('heading',{name:'A civilization, in motion.'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
