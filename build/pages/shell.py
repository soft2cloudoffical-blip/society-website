import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
def page(title, desc, body, script, active, mapcss=False, extra_js=""):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<link rel="icon" type="image/svg+xml" href="img/brand/propzoria-logo.svg">
<link rel="icon" type="image/png" sizes="32x32" href="img/brand/icon-32.png">
<link rel="apple-touch-icon" href="img/brand/icon-180.png">
<meta name="theme-color" content="#0b2447">
<meta property="og:site_name" content="Propzoria">
<meta property="og:image" content="https://propzoria.vercel.app/img/brand/og.jpg">
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
{'<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maplibre-gl@5/dist/maplibre-gl.css">' if mapcss else ''}
<link rel="stylesheet" href="style.css">
</head>
<body>
{body}
<script src="data.js"></script>
<script src="rates.js"></script>
<script src="app.js"></script>
<script src="herofx.js"></script>
<script src="portal.js"></script>
{'<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5/dist/maplibre-gl.js"></script>' if mapcss else ''}
<script src="data/directory.js"></script>
<script src="global.js"></script>
{extra_js}
<script>
layout("{active}");
{script}
</script>
</body>
</html>
'''
