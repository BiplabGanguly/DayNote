import {test,expect} from '@playwright/test';
test('create, edit, categorize, drag, search and persist',async({page})=>{
 await page.goto('/'); await expect(page.getByRole('heading',{name:'Today',exact:true})).toBeVisible();
 await page.locator('.top-new').click(); const editor=page.getByRole('textbox',{name:'Note title',exact:true});await expect(editor).toBeVisible();
 await editor.fill('E2E notebook');await page.getByRole('textbox',{name:'Note content',exact:true}).fill('A persistent note');await page.getByRole('button',{name:'Done',exact:true}).click();
 const card=page.getByTestId('note-card').filter({hasText:'E2E notebook'});await expect(card).toBeVisible();
 await card.getByRole('button',{name:'Note options'}).click();await page.getByRole('button',{name:'Assign categories',exact:true}).click();
 await page.getByRole('checkbox',{name:'Office'}).check();await page.getByRole('checkbox',{name:'SQL Server'}).check();
 await page.getByRole('button',{name:'Close dialog'}).click();await expect(card.getByRole('button',{name:'Office',exact:true})).toBeVisible();
 const drag=card.getByRole('button',{name:'Drag note'});const target=page.locator('.cat-row').filter({hasText:'Personal'});await target.scrollIntoViewIfNeeded();await drag.scrollIntoViewIfNeeded();const a=await drag.boundingBox(),b=await target.boundingBox();await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:18});await expect(target).toHaveClass(/drop-active/);await page.mouse.up();
 await expect(card.getByRole('button',{name:'Personal',exact:true})).toBeVisible();
 await page.getByRole('textbox',{name:'Search notes'}).fill('E2E notebook');await expect(page.getByTestId('note-card')).toHaveCount(1);
 await page.waitForTimeout(500);await page.reload();await expect(page.getByTestId('note-card').filter({hasText:'E2E notebook'})).toBeVisible();
});
test('calendar, dark theme and mobile sidebar',async({page})=>{
 await page.goto('/'); await page.getByRole('button',{name:'Calendar',exact:true}).click();await expect(page.locator('.calendar-day')).toHaveCount(42);
 await page.getByRole('button',{name:'Toggle theme'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Toggle sidebar'}).click();await expect(page.locator('.sidebar')).toHaveClass(/mobile-open/);
 await page.getByRole('button',{name:'Close sidebar'}).click();await expect(page.locator('.sidebar')).not.toHaveClass(/mobile-open/);
});
