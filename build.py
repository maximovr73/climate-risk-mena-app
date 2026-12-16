import re
st=open('style.css').read()
st+="\n.hit{width:100%;text-align:left;margin-bottom:4px}details{margin-top:8px}summary{cursor:pointer}ul{margin:0}\n"
html=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Climate Risk Intelligence — MENA</title>
<meta name="claude:search" content="Climate risk scoring for farm and greenhouse plots in the Middle East and North Africa. Find a plot on a map by place, coordinates or plot number and get an A to D rating, expected loss in US dollars, 45 years of NASA climate history and automated data checks.">
<style>{st}</style></head><body>
{open('body.html').read()}
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"></script>
<script>{open('data.js').read()}</script>
<script id="core">{open('core.js').read().replace("if(typeof module!=='undefined')module.exports","if(typeof module!=='undefined')module.exports")}</script>
<script id="ui">{open('ui.js').read()}</script></body></html>'''
open('index.html','w').write(html);print(len(html)//1024,'KB')
