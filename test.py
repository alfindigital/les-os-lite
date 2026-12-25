from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':360,'height':800})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda d:d.accept())
 p.goto(sys.argv[1] if len(sys.argv)>1 else Path('index.html').resolve().as_uri())
 p.set_default_timeout(3000)
 assert p.locator('#agenda select').count()==3
 p.click('#mode')
 for k,v in [('alias','Test'),('subject','Math'),('quota','1'),('price','120000')]:p.fill('#'+k,v)
 p.click('#person button')
 p.click('#lesson button')
 p.click('#lesson button')
 sel=p.locator('#agenda select')
 assert sel.count()==1
 for status,left in [('1',0),('2',1),('0',1),('1',0)]:
  sel.select_option(status)
  assert p.inner_text('#people b')=='Sisa '+str(left)+' sesi'
 p.get_by_text('Perpanjang').click()
 p.reload()
 assert p.inner_text('#people b')=='Sisa 1 sesi'
 p.get_by_role('button',name='Draf tagihan').click()
 assert '120.000' in p.input_value('#message')
 assert p.get_attribute('#wa','href').startswith('https://wa.me/?text=')
 p.keyboard.press('Escape')
 with p.expect_download() as dl:p.click('#backup')
 path=dl.value.path()
 p.click('#mode')
 p.set_input_files('#file',path)
 p.wait_for_function("document.querySelectorAll('#agenda select').length===1")
 assert not p.evaluate('valid({students:[],sessions:[[2,"bad",1]]})')
 for size in [360,1280]:
  p.set_viewport_size({'width':size,'height':850})
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 print('PASS',p.url)
 b.close()
