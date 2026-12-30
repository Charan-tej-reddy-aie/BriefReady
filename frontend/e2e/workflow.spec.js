import { test, expect } from '@playwright/test';
test('paste / analyze / inspect exact evidence / edit / checklist / copy',async({page})=>{
 await page.goto('./');
 await expect(page.getByRole('heading',{name:'Make the brief clear.'})).toBeVisible();
 await page.getByRole('button',{name:'Conditional feature'}).click();
 await page.getByRole('button',{name:'Analyze request'}).click();
 await expect(page.locator('.card').first()).toBeVisible();
 await expect(page.getByText('Confirmed wording',{exact:true}).first()).toBeVisible();
 await expect(page.locator('.card').filter({hasText:'bookings'}).first()).toContainText('Needs clarification');
 await expect(page.locator('.excluded')).toContainText('No payments');
 let source=page.getByRole('button',{name:'Highlight source for Features'}).first();
 await source.click();
 await expect(page.locator('mark')).toContainText('menu and contact form');
 await page.locator('.card').filter({hasText:'menu and contact form'}).first().locator('textarea.value').fill('Build a site with a menu and contact form (client to confirm exact layout)');
 await expect(page.locator('.card').filter({hasText:'menu and contact form'}).first()).toContainText('USER EDITED');
 await page.locator('.check input').first().check();
 await page.getByRole('button',{name:'Preview brief'}).click();
 await expect(page.getByRole('textbox',{name:'Editable export brief'})).toHaveValue(/USER EDITED|user edited/);
 await page.getByRole('button',{name:'Copy full brief'}).click();
 await expect(page.getByRole('status')).toContainText('Brief copied');
 const clip=await page.evaluate(()=>navigator.clipboard.readText());
 expect(clip).toContain('No payments');
 expect(clip).toContain('[x]');
 expect(clip).toContain('Original evidence');
 expect(clip).toContain('CLIENT QUESTIONS');
 await page.screenshot({path:'test-results/workflow-desktop.png',fullPage:true});
});
test('edit input, conflict, empty state, reset and responsive viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('./');
 await expect(page.getByRole('button',{name:'Analyze request'})).toBeDisabled();
 await page.getByRole('button',{name:'Conflicting requirements'}).click();
 await page.getByRole('button',{name:'Analyze request'}).click();
 await expect(page.locator('.card').filter({hasText:'A feature appears both requested and excluded'})).toHaveCount(2);
 await expect(page.locator('.card').filter({hasText:'Multiple different explicit values'})).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:'test-results/workflow-mobile.png',fullPage:true});
 await page.getByRole('textbox',{name:'Client project request'}).fill('Build a new website');
 await expect(page.getByText('Input changed. Analyze again')).toBeVisible();
 await page.getByRole('button',{name:'Clear',exact:true}).click();
 await expect(page.getByText('Your draft will appear here')).toBeVisible();
 await expect(page.getByRole('button',{name:'Analyze request'})).toBeDisabled();
});
test('pasted HTML remains text; Unicode evidence highlighting uses code points',async({page})=>{
 await page.goto('./');
 await page.getByRole('textbox',{name:'Client project request'}).fill('Need a website with 🐈 icon. <img src=x onerror=alert(1)> No payments.');
 await page.getByRole('button',{name:'Analyze request'}).click();
 await expect(page.locator('.card').first()).toBeVisible();
 expect(await page.locator('img[src="x"]').count()).toBe(0);
 await page.getByRole('button',{name:'Highlight source for Project scope'}).first().click();
 const q=await page.locator('mark').textContent();
 expect(q).toContain('🐈');
});

test('long request avoids confirming tentative integration and competing values',async({page})=>{
 const {readFileSync}=await import('node:fs');
 const input=readFileSync(new URL('../../tests/long_request.txt',import.meta.url),'utf8');
 await page.goto('./');
 await page.getByRole('textbox',{name:'Client project request'}).fill(input);
 await page.getByRole('button',{name:'Analyze request'}).click();
 await expect(page.locator('.card').filter({hasText:'identity provider'}).first()).toContainText('Needs clarification');
 for(const text of ['INR 50,000','INR 35,000','January 25, 2027','January 15, 2027']){
    await expect(page.locator('.card').filter({hasText:text}).first()).toContainText('Needs clarification');
 }
 await expect(page.locator('.excluded').filter({hasText:'No online payments'})).toBeVisible();
 await expect(page.locator('.card').filter({hasText:'Use React'}).first()).toContainText('Confirmed wording');
 await expect(page.getByRole('button',{name:'20 Confirmed wording'})).toBeVisible();
 await expect(page.getByRole('button',{name:'16 Needs clarification'})).toBeVisible();
});
