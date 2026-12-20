"""Offline regression checks for the quiz publication and the weekly link decisions."""
import json
from pathlib import Path
import runpy
import shutil
import tempfile
import unittest
from unittest import mock

core = runpy.run_path(str(Path(__file__).with_name('quiz-sources.py')))
change = core['transition']
ok = (200, '')
day = '2026-12-20'


class SourceChecks(unittest.TestCase):
    def test_success_and_ambiguous_results(self):
        previous = change({}, day, ok)
        self.assertEqual(previous['lastOk'], day)
        for code in (0, 301, 401, 403, 404, 410, 429, 500, 502, 503, 504):
            state = change(previous, '2026-12-27', (code,''), (503,''))
            self.assertFalse(state.get('paused'))
            self.assertEqual(state['lastOk'],day)
            self.assertEqual(state['result'],'review')
        self.assertFalse(change(previous,day,(404,''),ok).get('paused'))

    def test_confirm_and_restore(self):
        for first in (404,410):
            for second in (404,410):
                paused = change({},day,(first,''),(second,''))
                self.assertTrue(paused['paused'])
                for pending in [(403,''),(0,'timeout'),(200,'redirect to home'),(200,'check page title')]:
                    self.assertTrue(change(paused,day,pending)['paused'])
                self.assertFalse(change(paused,day,ok).get('paused'))

    def test_redirect_restrictions(self):
        self.assertEqual(core['checked_url']('https://www.example.com:443/path'), 'www.example.com')
        for url in ('https://example.com:444/path', 'https://example.com:443:443/',
                    'https://example.local:443/', 'https://example.com@invalid.com:443/',
                    'https://127.0.0.1:443/path', 'http://example.com:443/', 'http://example.com', 'https://127.0.0.1/a', 'https://example.com@invalid.com',
                    'https://localhost/', 'ftp://example.com/file'):
            with self.assertRaises(ValueError):
                core['checked_url'](url)

    def test_full_bank_and_publication_without_network(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)/'game-quiz'
            folder.mkdir()
            for name in ['questions.js','library.html','about.html','source-status.json']:
                shutil.copyfile(core['ROOT']/'game-quiz'/name,folder/name)
            bank=core['questions'](folder)
            inventory=core['inventory'](bank)
            total=sum(map(len,inventory.values()))
            url=bank[0]['source']['url']
            data=json.loads((folder/core['STATUS']).read_text(encoding='utf-8'))
            self.assertTrue(set(inventory).issubset(data))
            self.assertTrue(set(core['policy_urls'](folder)).issubset(data))
            self.assertEqual(len({q['question'] for q in bank}),len(bank))
            for q in bank:
                self.assertEqual(len(q['options']),4)
                self.assertEqual(len(set(q['options'])),4)
                self.assertIn(q['answer'],range(4))
                self.assertTrue(q['explanation'].strip())
            data[url]=change({},day,(404,''),(410,''))
            (folder/core['STATUS']).write_text(json.dumps(data),encoding='utf-8')
            core['publish'](Path(tmp))
            copy=core['questions'](folder)
            self.assertTrue(copy[0]['source']['paused'])
            text=(folder/'library.html').read_text(encoding='utf-8')
            self.assertNotIn('href="'+core['escape'](url)+'"',text)
            self.assertIn(core['escape'](copy[0]['source']['title']),text)
            self.assertEqual(text.count('class="report-source"'),total)
            self.assertEqual(text.count('class="link-info"'),total)
            core['publish'](Path(tmp))
            self.assertEqual(text,(folder/'library.html').read_text(encoding='utf-8'))
            self.assertEqual(copy,core['questions'](folder))

    def test_failed_run_does_not_replace_status(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            bank=[{'id':'sample','source':{'url':'https://example.com/p#q1'},
                   'additionalSources':[{'url':'https://example.com/p#q2'}]}]
            (folder/'questions.js').write_text(core['PREFIX']+json.dumps(bank)+';',encoding='utf-8')
            (folder/'about.html').write_text('',encoding='utf-8')
            status=folder/core['STATUS']
            status.write_text('{}',encoding='utf-8')
            scanner=core['scan']
            def offline(urls):
                return {url:(0,'timeout') for url in urls}
            with mock.patch.dict(scanner.__globals__,{'scan_many':offline}), self.assertRaises(SystemExit):
                scanner(folder,folder/'log.json')
            self.assertEqual(status.read_text(encoding='utf-8'),'{}')
            summary=json.loads((folder/'log.json').read_text(encoding='utf-8'))['summary']
            self.assertEqual(summary['urls'],2)
            self.assertEqual(summary['requests'],1)


if __name__=='__main__':
    unittest.main()
