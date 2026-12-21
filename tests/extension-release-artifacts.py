from pathlib import Path
import hashlib,json,zipfile
paths=[Path('frontend/jobxapply-extension.zip'),Path('backend/jobxapply-extension.zip'),Path('backend/jobxapply-edge-extension.zip')]
expected_hash = "c90e250068b07ea5f3bfebfdd8254d5786c609856410987673c212af199477a0"
for p in paths:
 assert hashlib.sha256(p.read_bytes()).hexdigest() == expected_hash, p
 with zipfile.ZipFile(p) as z:
  assert z.testzip() is None
  assert json.loads(z.read('manifest.json'))['version']=='0.2.16'
  for n in z.namelist():
   if n.endswith('/'):continue
   assert 'mock' not in n.lower()
   archived, source = z.read(n), (Path('extension')/n).read_bytes()
   if Path(n).suffix in {'.html', '.js', '.css', '.json'}:
    # Git checkouts can normalize CRLF. The archive itself is pinned byte for byte above.
    archived, source = archived.replace(b'\r\n', b'\n'), source.replace(b'\r\n', b'\n')
   assert archived == source, n
  assert b'loadMockProfile' not in z.read('background.js')
print('PASS: all three ZIPs match intended source and omit mock module and handler')
