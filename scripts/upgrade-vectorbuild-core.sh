#!/bin/sh
set -eu
[ "$#" -eq 1 ] || { echo "Usage: sh upgrade-vectorbuild-core.sh /path/to/vectorbuild-core" >&2; exit 2; }
exec python3 - "$1" <<'PYTHON'
import hashlib, os, pathlib, platform, shutil, subprocess, sys, time, uuid
expected = {
    ('Darwin', 'arm64'): 'b8d3fa0410515e31ea5f3ec672d6305d263a2d406b3f2e679b458d0a3e480de7',
    ('Linux', 'aarch64'): '8a2a9c38ff452bdb56941afed097767b2d8d1d5190a02246797d1db24304a465',
}
key = (platform.system(), platform.machine())
if key not in expected:
    raise SystemExit('This update supports macOS arm64 and Linux arm64.')
candidate = pathlib.Path(sys.argv[1]).expanduser().resolve()
def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()
if not candidate.is_file() or digest(candidate) != expected[key]:
    raise SystemExit('Candidate checksum or platform mismatch; nothing changed.')
install_bin = pathlib.Path(os.environ.get('VECTORBUILD_INSTALL_BIN', str(pathlib.Path.home() / '.local/bin'))).expanduser().resolve()
target = install_bin / 'vectorbuild-core'
if not target.is_file() or target.is_symlink():
    raise SystemExit('An existing regular vectorbuild-core installation is required.')
if candidate == target.resolve():
    raise SystemExit('Extract the update in a separate directory before upgrading.')
candidate.chmod(candidate.stat().st_mode | 0o111)
version = subprocess.check_output([str(candidate), '--version'], text=True).strip()
if 'v1.2.0-vectorbuild.20' not in version:
    raise SystemExit('Candidate version mismatch; nothing changed.')
suffix = time.strftime('%Y%m%dT%H%M%S', time.gmtime()) + '-' + uuid.uuid4().hex[:8]
backup = install_bin / ('vectorbuild-core.before-v20-' + suffix)
staged = install_bin / ('.vectorbuild-core.v20-' + suffix)
shutil.copy2(target, backup)
try:
    shutil.copyfile(candidate, staged)
    staged.chmod(0o755)
    if digest(staged) != expected[key]:
        raise RuntimeError('Staged binary checksum mismatch')
    with staged.open('rb') as stream:
        os.fsync(stream.fileno())
    os.replace(staged, target)
finally:
    staged.unlink(missing_ok=True)
print(version)
print('Previous core retained at: ' + str(backup))
print('Configuration, authentication, gateways and running sessions were preserved.')
PYTHON
