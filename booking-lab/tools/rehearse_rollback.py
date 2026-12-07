"""Preserve and verify two static lab artifacts; never deploy a public site."""

import argparse
import hashlib
import http.server
import json
import os
from pathlib import Path
import shutil
import threading
import time
import urllib.error
import urllib.request


def inventory(root):
    result = {}
    for file in sorted(root.rglob('*')):
        if file.is_symlink():
            raise ValueError('Artifact symlinks are not supported')
        if file.is_file():
            result[str(file.relative_to(root))] = hashlib.sha256(file.read_bytes()).hexdigest()
    return result


def run(dist, output):
    dist = dist.resolve(strict=True)
    output = output.absolute()
    if output.exists() or output.is_symlink():
        raise ValueError('Choose a new output directory; existing evidence is never replaced')
    if not (dist / 'index.html').is_file() or not (dist / 'foundation.html').is_file():
        raise ValueError('Build the supplied multi-page lab before rehearsing')
    source = inventory(dist)
    if 'release.json' in source:
        raise ValueError('Input already has a release marker; use a fresh build')
    # Do not create rehearsal output underneath its source tree.
    if dist == output.resolve() or dist in output.resolve().parents:
        raise ValueError('Output must be outside the build directory')
    output.mkdir(parents=True, exist_ok=False)
    artifacts = output / 'artifacts'
    artifacts.mkdir()
    expected = {}
    for version in ('baseline', 'candidate'):
        target = artifacts / version
        shutil.copytree(dist, target)
        (target / 'release.json').write_text(json.dumps({'version': version}) + '\n')
        expected[version] = inventory(target)
        assert {k: v for k, v in expected[version].items() if k != 'release.json'} == source
    current = output / 'current'
    current.symlink_to('artifacts/baseline', target_is_directory=True)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(current), **kwargs)

        def send_head(self):
            # Match only declared SPA routes; missing assets must stay 404.
            path = self.path.split('?', 1)[0]
            if path == '/bookings' or path.startswith('/bookings/'):
                self.path = '/index.html'
            return super().send_head()

        def end_headers(self):
            self.send_header('Cache-Control', 'no-store')
            super().end_headers()

        def log_message(self, *_args):
            pass

    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f'http://127.0.0.1:{server.server_port}'
    observations = []

    def get(path):
        with urllib.request.urlopen(base + path, timeout=5) as response:
            assert response.headers['Cache-Control'] == 'no-store'
            return response.read()

    def verify(version):
        assert json.loads(get('/release.json')) == {'version': version}
        assert get('/foundation.html') == (dist / 'foundation.html').read_bytes()
        assert get('/bookings/BK-101?q=Avery') == (dist / 'index.html').read_bytes()
        for name in source:
            if name.startswith('assets/'):
                assert hashlib.sha256(get('/' + name)).hexdigest() == source[name]
        try:
            get('/assets/does-not-exist.js')
        except urllib.error.HTTPError as error:
            assert error.code == 404
        else:
            raise AssertionError('Missing JS unexpectedly served as HTML')
        observations.append({'selected': version, 'marker': True, 'deepRouteHtml': True,
                             'allAssetBytes': True, 'missingAsset404': True})

    def select(version):
        staging = output / 'current.next'
        staging.symlink_to('artifacts/' + version, target_is_directory=True)
        os.replace(staging, current)

    try:
        verify('baseline')
        select('candidate')
        verify('candidate')
        started = time.perf_counter()
        select('baseline')
        verify('baseline')
        elapsed = time.perf_counter() - started
        assert inventory(dist) == source
        assert all(inventory(artifacts / v) == expected[v] for v in expected)
        report = {
            'scope': 'Local static HTTP rehearsal; same application bytes, distinct release markers. Not API, browser interaction, public deployment, or a performance benchmark.',
            'observations': observations, 'rollbackVerificationSeconds': elapsed,
            'sourceHashes': source, 'artifactHashes': expected,
            'sourceAndPreservedArtifactsUnchanged': True,
            'finalSelection': 'baseline',
        }
        with (output / 'rehearsal.json').open('x') as record:
            json.dump(report, record, indent=2)
        return report
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dist', type=Path)
    parser.add_argument('new_output_directory', type=Path)
    args = parser.parse_args()
    result = run(args.dist, args.new_output_directory)
    print(json.dumps({key: value for key, value in result.items() if not key.endswith('Hashes')}, indent=2))
