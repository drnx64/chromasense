# Builds chromasense-single.html from the source folder.
import base64, pathlib, re
root = pathlib.Path(__file__).parent
done, out = set(), []
def uri(path, kind): return f'data:{kind};base64,' + base64.b64encode(path.read_bytes()).decode()
def add(path):
    if path in done: return
    done.add(path)
    code = path.read_text()
    def use(m):
        dep = (path.parent / m[2]).resolve(); add(dep)
        return f'const {m[1]} = M["{dep.name}"];'
    code = re.sub(r"import (\{[^}]*\}) from '([^']+)';", use, code)
    names = re.findall(r'^export (?:async )?(?:const|function) (\w+)', code, re.M)
    code = re.sub(r'^export ', '', code, flags=re.M)
    head = f'M["{path.name}"] = ' + ('await (async' if path.name == 'main.js' else '(') 
    tail = ')()' if path.name != 'main.js' else ')()'
    out.append(f'{head}() => {{\n{code}\nreturn {{{", ".join(names)}}};\n}}{tail};')
add((root / 'js/main.js').resolve())
html = (root / 'index.html').read_text()
def css(m):
    text = (root / m[1]).read_text()
    text = re.sub(r'url\("\.\./([^"]+)"\)', lambda f: f'url("{uri(root / f[1], "font/woff")}")', text)
    return f'<style>\n{text}</style>'
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)
html = html.replace('assets/icons/favicon.svg', uri(root / 'assets/icons/favicon.svg', 'image/svg+xml'))
html = re.sub(r'<script>\s*if \(location.*?</script>\s*', '', html, flags=re.S)
script = '<script type="module">\nwindow.SINGLE_FILE = true;\nconst M = {};\n' + '\n'.join(out) + '\n</script>'
html = html.replace('<script type="module" src="js/main.js"></script>', script)
(root / 'chromasense-single.html').write_text(html)
