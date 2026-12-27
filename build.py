"""[INPUT]: model.json, vendor/, src/ and attribution files
[OUTPUT]: docs/index.html for GitHub Pages and offline viewing
[POS]: Repository build entry
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
"""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
VENDOR = ('three.min', 'OrbitControls', 'RoomEnvironment', 'LineSegmentsGeometry',
          'LineGeometry', 'LineMaterial', 'LineSegments2', 'Line2')
CODE = ('locale', 'icons', 'studio', 'scene', 'motion', 'inspector', 'lab', 'drive', 'component-kit', 'strain-wave', 'roller-screw', 'transducers', 'component-library', 'routes', 'path-player', 'motion-path', 'workbench', 'mission', 'knee-evidence', 'knee-review', 'knee-study',
        'mechanisms', 'manufacturing', 'comparison', 'catalog', 'supply-gear', 'supply-linear', 'supply-motor', 'supply-map', 'market-gear', 'market-motor', 'market-linear', 'sourcing', 'supplier-facts', 'market', 'supply-art', 'supply-review', 'supply', 'bom', 'loads', 'engineering', 'robot-cost', 'selection', 'budget', 'frontier', 'risk', 'projects', 'history', 'chain', 'desk', 'sheet', 'app')


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def script(code, module=False):
    if '</script' in code.lower():
        raise ValueError('Unexpected script end tag')
    tag = '<script type="module">' if module else '<script>'
    return tag + code + '</script>'


def assemble():
    data = read('model.json')
    model = json.loads(data)
    if len(model['meshes']) != 34 or sum(j['type'] == 'revolute' for j in model['joints']) != 29:
        raise ValueError('Expected G1 29-DOF mode 15 with 34 meshes')
    notices = read('LICENSE') + '\n' + read('THIRD_PARTY_NOTICES.md')
    scripts = [script(read(f'vendor/{name}.js')) for name in VENDOR]
    scripts.append(script('window.G1_DATA=' + data + ';'))
    scripts.extend(script(read('src/' + name + '.js')) for name in ['info','info-zh','strings'])
    scripts.append(script('\n'.join(read(f'src/{name}.js') for name in CODE), module=True))
    return '\n'.join([
        '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
        read('src/head.html'), '<style>', read('src/lab.css'), read('src/workbench.css'), read('src/component-library.css'), read('src/path-player.css'),
        read('src/comparison.css'), read('src/chain.css'), read('src/market.css'), read('src/bom.css'), read('src/risk.css'), read('src/history.css'), read('src/selection.css'), read('src/robot-cost.css'), read('src/budget.css'), read('src/tradeoffs.css'), read('src/desk.css'),
        read('src/sheet.css'), read('src/knee-study.css'), read('src/motion-chart.css'), read('src/motion-path.css'), '</style></head><body>',
        read('src/body.html'), *scripts, '<!--', notices, '-->', '</body></html>\n'
    ])


def check_maps():
    marker = '[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md'
    for name in ('src', 'docs', 'vendor'):
        directory = ROOT / name
        index = (directory / 'CLAUDE.md').read_text(encoding='utf-8')
        expected = {f.name for f in directory.iterdir() if f.is_file() and f.name != 'CLAUDE.md'}
        mapped = {line.strip().split(':', 1)[0] for line in index.splitlines() if line.startswith('  ')}
        if mapped != expected or marker not in index or 'parent: ../CLAUDE.md' not in index:
            raise ValueError(f'{name}/CLAUDE.md mismatch: {mapped ^ expected}')
    for path in [ROOT/'check.cjs', ROOT/'check-supply.cjs', ROOT/'build.py', *(ROOT/'src').iterdir()]:
        if path.suffix not in {'.js','.py','.cjs','.css','.html'}:
            continue
        header = path.read_text(encoding='utf-8')[:400]
        for field in ['[INPUT]', '[OUTPUT]', '[POS]', marker]:
            if field not in header:
                raise ValueError(f'{path.name} missing {field}')


if __name__ == '__main__':
    output = ROOT / 'docs/index.html'
    html = assemble()
    if '--check' in sys.argv:
        check_maps()
        if not output.exists() or read('docs/index.html') != html:
            sys.exit('Rebuild docs/index.html with python3 build.py')
    else:
        output.parent.mkdir(exist_ok=True)
        output.write_text(html, encoding='utf-8')
