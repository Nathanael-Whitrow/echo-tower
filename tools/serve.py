#!/usr/bin/env python3
"""Serve Echo Tower locally with browser caching turned off.

Python's plain `http.server` lets browsers cache files, so after an edit a
browser can run a mix of old and new JavaScript modules. This server tells the
browser never to cache, so a plain reload always picks up every edited file.

    python3 tools/serve.py          # http://localhost:8000
    python3 tools/serve.py 8765     # another port
"""
import http.server
import os
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
print(f'Echo Tower: http://localhost:{port}/  (caching off; Ctrl+C to stop)')
http.server.ThreadingHTTPServer(('', port), NoCache).serve_forever()
