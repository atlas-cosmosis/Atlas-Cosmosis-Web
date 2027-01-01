"""Browser regressions required by the Pages release gate."""
import json
import re
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import expect

EDITION = "ATLAS101:base:2027"

def open_offline(page, open_supply):
    open_supply(page)
    page.locator('[data-offline]:visible').first.click()
    dialog = page.get_by_role('dialog').filter(has=page.get_by_role('heading', name='Offline app'))
    dialog.get_by_role('button', name='Check download size').click()
    return dialog

def progress(page):
    # Exercise the profile persistence boundary with an earned fragment and a note.
    return page.evaluate("""edition=>{
        const lesson=catalog.find(book=>book.id===edition).pages[0].id;
        snapshots[edition]={...snapshots[edition],id:edition,format:'atlas-cosmosis-progress-v2',
            ids:[lesson],notes:{[lesson]:'UAT note'},updatedAt:Date.now()};
        return lesson;
    }""", EDITION)

def preserves_backup(page, dialog, lesson):
    with page.expect_download() as result:
        dialog.get_by_role('button', name='Export backup').click()
    backup = json.loads(result.value.path().read_text())
    snapshot = backup['snapshots'][EDITION]
    assert lesson in snapshot['ids'] and snapshot['notes'][lesson] == 'UAT note'

def verify_imports(browser, url, site, cases, complete_setup, open_supply, root):
    p = browser.new_context().new_page()
    p.goto(url)
    complete_setup(p)
    open_supply(p)
    p.locator('[data-add]:visible').first.click()
    status = p.locator('#supplyStatus')
    for item, archive, manifest, _ in cases:
        p.locator('#zipInput').set_input_files(archive)
        expect(status).to_have_text('Expedition installed.', timeout=60000)
        assert p.evaluate("id=>knownPackage5(id).trustedOfficial", manifest["id"])
        print('Manual ZIP verified', item['id'], flush=True)

    old = next(archive for _, archive, manifest, _ in cases if manifest['id']=='DINO101')
    altered = root/'altered-dino.zip'
    with ZipFile(old) as source, ZipFile(altered,'w') as dest:
        for info in source.infolist():
            data = source.read(info)
            if info.filename.endswith('/Exclusive/dino-roam.html'):
                data += b'\n'
            dest.writestr(info, data)
    p.locator('#zipInput').set_input_files(altered)
    expect(status).to_contain_text(re.compile(r'differ|invalid package file', re.I), timeout=30000)
    print('Modified ZIP rejected', flush=True)
    p.keyboard.press("Escape")
    p.locator('#folder').dispatch_event('cancel')
    assert p.evaluate("()=>catalog.some(book=>book.systemId==='DINO101')")
    p.locator('#folder').set_input_files(site.resolve())
    p.wait_for_function("()=>document.querySelector('#notice').textContent.includes('registered') || document.querySelector('#notice').textContent.includes('expedition(s) found')")
    empty = root/'empty-folder'
    empty.mkdir(exist_ok=True)
    (empty/'Atlas.html').write_text('')
    p.locator('#folder').set_input_files(empty.resolve())
    p.wait_for_function("()=>scanRegistry5.lastError==='No compatible expedition package found'")
    dialog = open_offline(p, open_supply)
    dialog.get_by_role('button', name='Save offline').click()
    expect(dialog.get_by_role('status')).to_contain_text('Ready offline.', timeout=90000)
    p.context.set_offline(True)
    with p.expect_navigation():
        dialog.get_by_role('button', name='Reopen Atlas Cosmosis').click()
    for _, _, manifest, _ in cases:
        code = manifest['id']
        result = p.evaluate("id=>AtlasLocalPackages.ensureReady(id)", code)
        assert result['ok'], (code, result)
        assert p.evaluate("id=>catalog.filter(book=>book.systemId===id).length===2 && knownPackage5(id).trustedOfficial", code)
    print('Folder scan merged, cancel and invalid selection preserved packages, and all official packages restored offline', flush=True)
    p.context.close()


def verify_save_recovery(browser, url, complete_setup, open_supply):
    for cause in ('conflict','quota','quota-before-reopen'):
        p = browser.new_context().new_page()
        p.goto(url)
        complete_setup(p)
        if cause == 'conflict':
            other = p.context.new_page()
            other.goto(url)
            assert other.evaluate("()=>{state.prefs.fxVolume=41;return save()}")
            other.close()
        lesson = progress(p)
        dialog = open_offline(p, open_supply)
        if cause == 'quota-before-reopen':
            dialog.get_by_role('button', name='Save offline').click()
            expect(dialog.get_by_role('status')).to_contain_text('Ready offline.', timeout=90000)
            lesson = progress(p)
            p.evaluate("id=>{snapshots[id].notes[Object.keys(snapshots[id].notes)[0]]='UAT note';snapshots[id].updatedAt+=1}", EDITION)
        if cause.startswith('quota'):
            p.evaluate("""()=>{window.originalSetItem = Storage.prototype.setItem;
            Storage.prototype.setItem = function(){throw new DOMException('Full','QuotaExceededError')};}""")
        action = dialog.get_by_role('button', name='Reopen Atlas Cosmosis' if cause == 'quota-before-reopen' else 'Save offline')
        action.click()
        expect(dialog.get_by_role('status')).to_contain_text('newer profile' if cause == 'conflict' else 'could not be saved')
        preserves_backup(p, dialog, lesson)
        if cause.startswith('quota'):
            p.evaluate("()=>{Storage.prototype.setItem=window.originalSetItem}")
            if cause == 'quota':
                action.click()
                expect(dialog.get_by_role('status')).to_contain_text('Ready offline.', timeout=90000)
                action = dialog.get_by_role('button', name='Reopen Atlas Cosmosis')
            with p.expect_navigation():
                action.click()
            p.wait_for_function("([edition,lesson])=>typeof snapshots!=='undefined' && snapshots[edition]?.notes?.[lesson]==='UAT note'", arg=[EDITION,lesson])
        print('Offline save recovery verified', cause, flush=True)
        p.context.close()

def verify_critical_flows(browser, url, site, cases, complete_setup, open_supply):
    with TemporaryDirectory(prefix="atlas-uat-") as tmp:
        verify_imports(browser, url, site, cases, complete_setup, open_supply, Path(tmp))
    verify_save_recovery(browser, url, complete_setup, open_supply)


def open_medi_game(page, game):
    page.evaluate("navigate('arcade')")
    page.locator(f'[data-custom="MEDI101:{game}"]:visible').first.click()
    frame = page.frame_locator("#customFrame")
    page.locator("#exclusiveLoadingMask").wait_for(state="detached")
    start = frame.locator("#missionBriefStart:visible")
    if start.count():
        start.click()
    return frame


def verify_medi_evidence(page, archive):
    with ZipFile(archive) as package:
        source = package.read("MEDI101/Exclusive/cwn-verify-desk.html").decode()
    headlines = set(re.findall(r'headline: "([^"]+)"', source))
    assert len(headlines) == 12
    page.context.set_offline(True)
    try:
        page.set_viewport_size({"width":390,"height":844})
        frame = open_medi_game(page, "cwn-verify-desk")
        plates = set()
        for seed in range(1,9):
            for _ in range(8):
                image = frame.locator(".cwn-evidence-img")
                assert image.evaluate("async img=>{await img.decode();return img.naturalWidth>0}")
                plates.add(image.get_attribute("alt"))
                frame.get_by_role('button',name='Enlarge').click()
                zoomed = frame.locator('#cwnZoomImg')
                assert zoomed.evaluate("async img=>{await img.decode();return img.naturalWidth>0}")
                frame.locator('#cwnZoomClose').click()
                frame.locator('.cwn-choice-btn').first.click()
                frame.locator('#cwnNextBtn').click()
            if plates == headlines:
                break
            frame.locator('html').evaluate("""(el,seed)=>{
                let state=seed*120983;
                el.ownerDocument.defaultView.Math.random=()=>{
                    state=(Math.imul(state,1664525)+1013904223)>>>0;
                    return state/4294967296;
                };
            }""",seed)
            frame.locator('#cwnReplayBtn').click()
        assert plates==headlines, headlines-plates
        frame.locator('#cwnSummaryExitBtn').click()
        page.locator("#customFrame").wait_for(state="detached")
        print("All 12 Verification Desk evidence plates decoded and enlarged offline, then exited to Arcade",flush=True)

        page.set_viewport_size({"width": 1366, "height": 768})
        with ZipFile(archive) as package:
            lateral = package.read("MEDI101/Exclusive/lateral-lab.html").decode()
            forensic = package.read("MEDI101/Exclusive/frame-forensics.html").decode()
        frame = open_medi_game(page, "lateral-lab")
        expect(frame.get_by_text("Simulated cases.", exact=False)).to_be_visible()
        verdicts = re.findall(r'answer: "(reliable|advocacy|imposter)"', lateral)
        assert len(verdicts) == 6
        for verdict in verdicts:
            frame.locator('.tab-btn').nth(1).click()
            frame.locator('.tab-btn').nth(2).click()
            frame.locator(f'[data-verdict="{verdict}"]').click()
            frame.locator('#nextBtn').click()
        finish_medi_game(page, frame, '100%')

        frame = open_medi_game(page, "frame-forensics")
        exhibits = re.findall(r'choices:\s*\[\s*"([^"]+)"[\s\S]*?answer: 0,', forensic)
        assert len(exhibits) == 6
        for answer in exhibits:
            frame.get_by_role("button", name=answer, exact=True).click()
            frame.locator('#nextBtn').click()
        finish_medi_game(page, frame, '100%')

        frame = open_medi_game(page, "feed-architect")
        for control, value in (("slOutrage", "0"), ("slLocal", "100"), ("slDiverse", "100"), ("slRecency", "100")):
            frame.locator("#"+control).fill(value)
        for _ in range(7):
            frame.locator('#runDayBtn').click()
        finish_medi_game(page, frame, '4/4 targets hit')
        print("Completed all four MEDI101 games offline and returned to Arcade", flush=True)
    finally:
        page.context.set_offline(False)



def finish_medi_game(page, frame, result):
    expect(frame.locator('#sumText')).to_contain_text(result)
    frame.locator('#sumExitBtn').click()
    page.locator("#customFrame").wait_for(state="detached")
