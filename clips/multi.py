"""Run several clip jobs in one workflow run, in order (names in clips/multi.txt)."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
for name in open(os.path.join(HERE, 'multi.txt')).read().split():
    print('== job', name, flush=True)
    r = subprocess.run([sys.executable, os.path.join(HERE, name + '.py')])
    if r.returncode: print('job failed', name, r.returncode, flush=True)
