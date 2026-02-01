```markdown
# The Clover STL — Floorplans Extractor

Purpose
- Quickly extract available apartment listings from https://www.thecloverstl.com/floorplans and produce TSV you can paste into Google Sheets.

Quick steps
1. Open this page in your browser: https://www.thecloverstl.com/floorplans
2. Open Developer Tools → Console (macOS: Cmd+Option+J).
3. Copy the extractor script into the console and press Enter. You can use the script saved in `src/scripts/TheCloverStlExtractor.js` in this repository, or paste the console script you were given earlier.
4. After the script runs it will:
   - Print the TSV in the console between "--- TSV START ---" and "--- TSV END ---".
   - Attempt to copy the TSV to your clipboard (so you can paste directly into Google Sheets).
5. Switch to Google Sheets and paste (Cmd+V). The TSV columns map to: Floor, Unit, Beds, Baths, SqFt, Rent, Available, Link.

If copy fails
- The script falls back to printing the TSV. Select the TSV text between the markers, copy manually, then paste into Google Sheets.

Notes & tips
- Best run while viewing the live unit list UI (ensure floors/units are expanded if collapsed).
- If you want more precise extraction (exact bed/bath fields or use of the page's internal data model), I can update the script to read the site's store/JS state instead of using DOM heuristics.

File references
- Script (optional): `src/scripts/TheCloverStlExtractor.js`

Want me to paste the final console script into this README as well, or update `src/scripts/TheCloverStlExtractor.js` with a runnable bookmarklet version? Reply with preference.

Bookmarklet — quick install

- The repository contains a helper that prints a ready-to-copy bookmarklet URL. To generate the bookmarklet URL:
   1. Open the page: https://www.thecloverstl.com/floorplans
   2. Open Developer Tools → Console (macOS: Cmd+Option+J).
   3. Paste the contents of `src/scripts/TheCloverStlExtractor.js` into the console and press Enter. The script will run and also log a bookmarklet URL.
   4. The console will print a line labelled `Bookmarklet (copy the full line and use as bookmark URL):` followed by the `javascript:...` URL. Copy that full URL.
   5. Create a new bookmark in your browser and paste the URL into the bookmark's Location/URL field. Give it a name like "Clover Floorplans Extractor".

Notes
- When clicked on thecloverstl floorplans page the bookmarklet will inject and run the extractor and copy TSV to your clipboard (same output as running the script manually).
- If your browser blocks the bookmarklet for security reasons, run the extractor by pasting the script into the console instead.

If you want, I can also paste the bookmarklet URL directly here — tell me if you'd like that and I will generate it and append it into this file.

### Bookmarklet (one-line — copy into Firefox bookmark URL)

Copy the full single-line URL below into a new bookmark's Location/URL field in Firefox. Open https://www.thecloverstl.com/floorplans and click the bookmark to run the extractor and copy TSV to the clipboard.

javascript:(function(){function t(v){return v?String(v).trim().replace(/\s+/g,' '):'';}function maybe(n,rx){if(!n)return'';const m=String(n).match(rx);return m?(m[1]||m[0]):'';}const floorLis=Array.from(document.querySelectorAll('li')).filter(li=>{return li.querySelector('h2')&&li.querySelector('ul');});let floors=floorLis;if(floors.length===0){const unitList=document.querySelector('ul[data-testid="unit-list"]')||document.querySelector('ul[data-testid="unitList"]')||document.querySelector('ul.unit-list')||document.querySelector('ul');if(unitList){floors=[{headerText:document.title||'',unitsContainer:unitList}];}else{floors=[{headerText:document.title||'',unitsContainer:document.body}];}}else{floors=floors.map(li=>{return{headerEl:li.querySelector('h2'),unitsContainer:li.querySelector('ul')};});}function parseUnit(unitLi,floorName){const out={Floor:floorName||'',Unit:'',Beds:'',Baths:'',SqFt:'',Rent:'',Available:'',Link:''};const unitNumberEl=unitLi.querySelector('span,div')&&Array.from(unitLi.querySelectorAll('span,div')).find(el=>/\d/.test(el.textContent||'')&&/\b(unit|apt|#|\.)/i.test((el.textContent||''))===false&&(el.textContent||'').trim().length<=8);const candidateText=(unitLi.textContent||'').replace(/\s+/g,' ');out.Unit=t(unitLi.querySelector('[data-unit], [data-unit-number], [data-unitid]')?.getAttribute('data-unit')||unitLi.querySelector('[data-unit-number]')?.getAttribute('data-unit-number')||(unitNumberEl&&unitNumberEl.textContent)||maybe(candidateText,/(?:Unit|Apt|Apartment|#|Unit Number|Unit#|Unit\s#)\s*[:#]?\s*([A-Za-z0-9-]+)/i)||maybe(candidateText,/^([A-Za-z0-9-]{1,6})\b/));out.Beds=t(unitLi.querySelector('[data-beds]')?.getAttribute('data-beds')||maybe(candidateText,/(\d+)\s*(?:br|bedrooms?|beds?)/i)||maybe(candidateText,/([0-9]+)\s*br\b/i));out.Baths=t(unitLi.querySelector('[data-baths]')?.getAttribute('data-baths')||maybe(candidateText,/(\d+(?:\.\d+)?)\s*(?:ba|bathrooms?|baths?)/i));out.SqFt=t(unitLi.querySelector('[data-sqft]')?.getAttribute('data-sqft')||maybe(candidateText,/([0-9,]{3,6})\s*(?:sqft|ft²|ft2|sq ft)/i).replace(/,/g,''));out.Rent=t(unitLi.querySelector('[data-rent]')?.getAttribute('data-rent')||maybe(candidateText,/\$\s?([0-9,]+(?:\.\d{2})?)/i));if(out.Rent&&!out.Rent.startsWith('$'))out.Rent='$'+out.Rent;const availTxt=maybe(candidateText,/(available on|available|now available|move in|available:?)\s*([A-Za-z0-9 \-\/,,]+)/i)||maybe(candidateText,/(leased|leased on|unavailable|occupied|waitlist)/i);out.Available=availTxt?t(availTxt):(maybe(candidateText,/available/i)?'Available':'');const a=unitLi.querySelector('a[href]')||unitLi.closest('a[href]')||unitLi.querySelector('button[data-href]');out.Link=a?(a.href||a.getAttribute('data-href')||'') :'';if(!out.Unit){out.Unit=t(maybe(candidateText,/(?:Unit|Apt|Apartment|#)\s*[:#]?\s*([A-Za-z0-9-]{1,8})/i)||maybe(candidateText,/^([A-Za-z0-9-]{1,6})\b/));}if(!out.Available){out.Available=/\$/.test(out.Rent)?'Yes':'';}return out;}const rows=[];const seen=new Set();for(const floor of floors){let floorName='';if(floor.headerEl)floorName=t(floor.headerEl.textContent);if(!floorName&&floor.headerText)floorName=t(floor.headerText);const container=floor.unitsContainer||(floor.unitsContainer===undefined?document.body:floor.unitsContainer);const unitLis=Array.from(container.querySelectorAll('li')).filter(li=>{return!li.querySelector('h2')&&(li.textContent||'').trim().length>0;});for(const ul of unitLis){const data=parseUnit(ul,floorName);if(!data.Unit&&!data.Link)continue;const key=[data.Floor,data.Unit,data.Rent,data.SqFt].join('|');if(seen.has(key))continue;seen.add(key);rows.push(data);}}if(rows.length===0){const fallbackUnits=Array.from(document.querySelectorAll('li,div,span')).filter(el=>{const txt=(el.textContent||'');return(/\b(unit|apt|apartment)\b/i.test(txt)||/\$\s*\d+/.test(txt))&&/\d/.test(txt);}).slice(0,200);for(const el of fallbackUnits){const parsed=(function(el){const txt=t(el.textContent||'');return{Floor:'',Unit:t(maybe(txt,/(?:Unit|Apt|Apartment|#)\s*[:#]?\s*([A-Za-z0-9-]{1,8})/i)||maybe(txt,/^([A-Za-z0-9-]{1,6})\b/)),Beds:t(maybe(txt,/(\d+)\s*(?:br|bedrooms?|beds?)/i)),Baths:t(maybe(txt,/(\d+(?:\.\d+)?)\s*(?:ba|bathrooms?|baths?)/i)),SqFt:t(maybe(txt,/([0-9,]{3,6})\s*(?:sqft|ft2|ft²)/i).replace(/,/g,'')),Rent:(function(){const m=txt.match(/\$\s?([0-9,]+(?:\.\d{2})?)/);return m? '$'+m[1] : '';})(),Available:t(maybe(txt,/(available on|available|leased|unavailable|occupied)/i)),Link:el.querySelector&&el.querySelector('a[href]')?el.querySelector('a[href]').href:''};})(el);if(parsed.Unit||parsed.Rent)rows.push(parsed);} }const header=['Floor','Unit','Beds','Baths','SqFt','Rent','Available','Link'];const tsv=[header.join('\t'),...rows.map(r=>[r.Floor||'',r.Unit||'',r.Beds||'',r.Baths||'',r.SqFt||'',r.Rent||'',r.Available||'',r.Link||''].map(x=>String(x).replace(/\t/g,' ').replace(/\r?\n/g,' ')).join('\t'))].join('\n');(function copyText(text){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(()=>console.log('TSV copied to clipboard — rows:',rows.length));}else{const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');console.log('TSV copied (fallback) — rows:',rows.length);}catch(e){console.warn('Copy failed',e);}ta.remove();}})(tsv);console.log('--- TSV START ---\n'+tsv+'\n--- TSV END ---');return{tsv,rowsCount:rows.length,rows};})();

```
# The Clover STL — Floorplans Extractor

Purpose
- Quickly extract available apartment listings from https://www.thecloverstl.com/floorplans and produce TSV you can paste into Google Sheets.

Quick steps
1. Open this page in your browser: https://www.thecloverstl.com/floorplans
2. Open Developer Tools → Console (macOS: Cmd+Option+J).
3. Copy the extractor script into the console and press Enter. You can use the script saved in `src/scripts/TheCloverStlExtractor.js` in this repository, or paste the console script you were given earlier.
4. After the script runs it will:
   - Print the TSV in the console between "--- TSV START ---" and "--- TSV END ---".
   - Attempt to copy the TSV to your clipboard (so you can paste directly into Google Sheets).
5. Switch to Google Sheets and paste (Cmd+V). The TSV columns map to: Floor, Unit, Beds, Baths, SqFt, Rent, Available, Link.

If copy fails
- The script falls back to printing the TSV. Select the TSV text between the markers, copy manually, then paste into Google Sheets.

Notes & tips
- Best run while viewing the live unit list UI (ensure floors/units are expanded if collapsed).
- If you want more precise extraction (exact bed/bath fields or use of the page's internal data model), I can update the script to read the site's store/JS state instead of using DOM heuristics.

File references
- Script (optional): `src/scripts/TheCloverStlExtractor.js`

Want me to paste the final console script into this README as well, or update `src/scripts/TheCloverStlExtractor.js` with a runnable bookmarklet version? Reply with preference.

Bookmarklet — quick install

- The repository contains a helper that prints a ready-to-copy bookmarklet URL. To generate the bookmarklet URL:
   1. Open the page: https://www.thecloverstl.com/floorplans
   2. Open Developer Tools → Console (macOS: Cmd+Option+J).
   3. Paste the contents of `src/scripts/TheCloverStlExtractor.js` into the console and press Enter. The script will run and also log a bookmarklet URL.
   4. The console will print a line labelled `Bookmarklet (copy the full line and use as bookmark URL):` followed by the `javascript:...` URL. Copy that full URL.
   5. Create a new bookmark in your browser and paste the URL into the bookmark's Location/URL field. Give it a name like "Clover Floorplans Extractor".

Notes
- When clicked on thecloverstl floorplans page the bookmarklet will inject and run the extractor and copy TSV to your clipboard (same output as running the script manually).
- If your browser blocks the bookmarklet for security reasons, run the extractor by pasting the script into the console instead.

If you want, I can also paste the bookmarklet URL directly here — tell me if you'd like that and I will generate it and append it into this file.