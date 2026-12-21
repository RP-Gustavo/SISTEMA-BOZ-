"""Check reachable Git blobs for common private credential formats; never print credentials."""
import base64
import json
import re
import subprocess
import sys

def git(*args):
    return subprocess.check_output(['git', *args])

patterns = {
    'private key': r'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----',
    'Supabase secret': r'sb_secret_[A-Za-z0-9_-]{14,}',
    'GitHub token': r'(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})',
    'AWS access key': r'(?:AKIA|ASIA)[A-Z0-9]{16}',
    'database password URL': r'postgres(?:ql)?://[^\s:@/]+:[^\s@/]+@',
    'Stripe secret': r'(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}',
    'OpenAI key': r'sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{30,}',
    'secret assignment': r'(?:VERCEL_TOKEN|SUPABASE_ACCESS_TOKEN|SERVICE_ROLE_KEY|DB_PASSWORD)\s*[:=]\s*["\x27][A-Za-z0-9._-]{8,}',
}
findings = set()
checked = 0
for line in git('rev-list', '--objects', '--all', 'HEAD').decode().splitlines():
    sha, sep, path = line.partition(' ')
    if not sep or git('cat-file', '-t', sha).strip() != b'blob':
        continue
    data = git('cat-file', 'blob', sha)
    checked += 1
    if b'\x00' in data[:8000]:
        continue
    content = data.decode(errors='replace')
    for label, pattern in patterns.items():
        if re.search(pattern, content):
            findings.add((label, path, sha[:12]))
    for token in re.findall(r'eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+', content):
        try:
            payload = token.split('.')[1]
            claims = json.loads(base64.urlsafe_b64decode(payload + '=' * (-len(payload) % 4)))
            if claims.get('role') == 'service_role':
                findings.add(('Supabase service role JWT', path, sha[:12]))
        except (ValueError, UnicodeError):
            findings.add(('unclassified JWT', path, sha[:12]))
print(f'{checked} reachable blobs scanned; {len(findings)} potential secret findings.')
for label, path, sha in sorted(findings):
    print(f'{label}: {path} ({sha})')
sys.exit(bool(findings))
