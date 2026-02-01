function extractTheCloverTSV(){
  function t(v){return v?String(v).trim().replace(/\s+/g,' '):'';}
  function maybe(n, rx){ if(!n) return ''; const m = String(n).match(rx); return m? (m[1]||m[0]) : ''; }

  // Find floor containers: <li> with an <h2> header and nested <ul> of units
  const floorLis = Array.from(document.querySelectorAll('li')).filter(li=>{
    return li.querySelector('h2') && li.querySelector('ul');
  });

  // If none found, fallback to unit list only
  let floors = floorLis;
  if(floors.length === 0){
    const unitList = document.querySelector('ul[data-testid="unit-list"]') || document.querySelector('ul[data-testid="unitList"]') || document.querySelector('ul.unit-list') || document.querySelector('ul');
    if(unitList){
      floors = [{ headerText: document.title || '', unitsContainer: unitList }];
    } else {
      floors = [{ headerText: document.title || '', unitsContainer: document.body }];
    }
  } else {
    floors = floors.map(li=>{
      return { headerEl: li.querySelector('h2'), unitsContainer: li.querySelector('ul') };
    });
  }

  // Parse a single unit <li> element
  function parseUnit(unitLi, floorName){
    const out = { Floor: floorName||'', Unit: '', Beds: '', Baths: '', SqFt: '', Rent: '', Available: '', Link: '' };
    // Try to find obvious elements
    const unitNumberEl = unitLi.querySelector('span,div') && Array.from(unitLi.querySelectorAll('span,div')).find(el=>/\d/.test(el.textContent||'') && /\b(unit|apt|#|\.)/i.test((el.textContent||'') )===false && (el.textContent||'').trim().length<=8);
    const candidateText = (unitLi.textContent || '').replace(/\s+/g,' ');
    // Unit: prefer explicit unit-number-like text near start
    out.Unit = t(
      unitLi.querySelector('[data-unit], [data-unit-number], [data-unitid]')?.getAttribute('data-unit') ||
      unitLi.querySelector('[data-unit-number]')?.getAttribute('data-unit-number') ||
      (unitNumberEl && unitNumberEl.textContent) ||
      maybe(candidateText, /(?:Unit|Apt|Apartment|#|Unit Number|Unit#|Unit\s#)\s*[:#]?\s*([A-Za-z0-9-]+)/i) ||
      maybe(candidateText, /^([A-Za-z0-9-]{1,6})\b/)
    );

    // Beds
    out.Beds = t(
      unitLi.querySelector('[data-beds]')?.getAttribute('data-beds') ||
      maybe(candidateText, /(\d+)\s*(?:br|bedrooms?|beds?)/i) ||
      maybe(candidateText, /([0-9]+)\s*br\b/i)
    );

    // Baths
    out.Baths = t(
      unitLi.querySelector('[data-baths]')?.getAttribute('data-baths') ||
      maybe(candidateText, /(\d+(?:\.\d+)?)\s*(?:ba|bathrooms?|baths?)/i)
    );

    // SqFt
    out.SqFt = t(
      unitLi.querySelector('[data-sqft]')?.getAttribute('data-sqft') ||
      maybe(candidateText, /([0-9,]{3,6})\s*(?:sqft|ft²|ft2|sq ft)/i).replace(/,/g,'')
    );

    // Rent
    out.Rent = t(
      unitLi.querySelector('[data-rent]')?.getAttribute('data-rent') ||
      maybe(candidateText, /\$\s?([0-9,]+(?:\.\d{2})?)/i)
    );
    if(out.Rent && !out.Rent.startsWith('$')) out.Rent = '$' + out.Rent;

    // Availability: look for "Available", "Leased", or date
    const availTxt = maybe(candidateText, /(available on|available|now available|move in|available:?)\s*([A-Za-z0-9 \-\/,]+)/i) || maybe(candidateText, /(leased|leased on|unavailable|occupied|waitlist)/i);
    out.Available = availTxt ? t(availTxt) : (maybe(candidateText, /available/i) ? 'Available' : '');

    // Link
    const a = unitLi.querySelector('a[href]') || unitLi.closest('a[href]') || unitLi.querySelector('button[data-href]');
    out.Link = a ? (a.href || a.getAttribute('data-href') || '') : '';

    // Final cleanups/fallbacks
    if(!out.Unit){
      out.Unit = t(maybe(candidateText, /(?:Unit|Apt|Apartment|#)\s*[:#]?\s*([A-Za-z0-9-]{1,8})/i) || maybe(candidateText, /^([A-Za-z0-9-]{1,6})\b/));
    }
    if(!out.Available){
      out.Available = /\$/.test(out.Rent) ? 'Yes' : '';
    }
    return out;
  }

  const rows = [];
  const seen = new Set();

  for(const floor of floors){
    let floorName = '';
    if(floor.headerEl) floorName = t(floor.headerEl.textContent);
    if(!floorName && floor.headerText) floorName = t(floor.headerText);
    const container = floor.unitsContainer || (floor.unitsContainer===undefined?document.body:floor.unitsContainer);
    // unit list items are li elements inside this container
    const unitLis = Array.from(container.querySelectorAll('li')).filter(li=>{
      // ignore nested floor lis (h2 inside)
      return !li.querySelector('h2') && (li.textContent||'').trim().length>0;
    });
    for(const ul of unitLis){
      const data = parseUnit(ul, floorName);
      if(!data.Unit && !data.Link) continue;
      const key = [data.Floor, data.Unit, data.Rent, data.SqFt].join('|');
      if(seen.has(key)) continue;
      seen.add(key);
      rows.push(data);
    }
  }

  // If nothing was found, do a global scan of unit list fallback
  if(rows.length === 0){
    const fallbackUnits = Array.from(document.querySelectorAll('li,div,span')).filter(el=>{
      const txt = (el.textContent||'');
      return (/\b(unit|apt|apartment)\b/i.test(txt) || /\$\s*\d+/.test(txt)) && /\d/.test(txt);
    }).slice(0,200);
    for(const el of fallbackUnits){
      const parsed = (function(el){
        const txt = t(el.textContent||'');
        return {
          Floor: '',
          Unit: t(maybe(txt, /(?:Unit|Apt|Apartment|#)\s*[:#]?\s*([A-Za-z0-9-]{1,8})/i) || maybe(txt,/^([A-Za-z0-9-]{1,6})\b/)),
          Beds: t(maybe(txt, /(\d+)\s*(?:br|bedrooms?|beds?)/i)),
          Baths: t(maybe(txt, /(\d+(?:\.\d+)?)\s*(?:ba|bathrooms?|baths?)/i)),
          SqFt: t(maybe(txt, /([0-9,]{3,6})\s*(?:sqft|ft2|ft²)/i).replace(/,/g,'')),
          Rent: (function(){ const m = txt.match(/\$\s?([0-9,]+(?:\.\d{2})?)/); return m? '$'+m[1] : ''; })(),
          Available: t(maybe(txt, /(available on|available|leased|unavailable|occupied)/i)),
          Link: el.querySelector && el.querySelector('a[href]') ? el.querySelector('a[href]').href : ''
        };
      })(el);
      if(parsed.Unit || parsed.Rent) rows.push(parsed);
    }
  }

  // Build TSV
  const header = ['Floor','Unit','Beds','Baths','SqFt','Rent','Available','Link'];
  const tsv = [header.join('\t'), ...rows.map(r=>[r.Floor||'',r.Unit||'',r.Beds||'',r.Baths||'',r.SqFt||'',r.Rent||'',r.Available||'',r.Link||''].map(x=>String(x).replace(/\t/g,' ').replace(/\r?\n/g,' ')).join('\t'))].join('\n');

  // Copy to clipboard
  (function copyText(text){
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(()=> console.log('TSV copied to clipboard — rows:', rows.length));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try{ document.execCommand('copy'); console.log('TSV copied (fallback) — rows:', rows.length); }catch(e){ console.warn('Copy failed', e); }
      ta.remove();
    }
  })(tsv);

  console.log('--- TSV START ---\n' + tsv + '\n--- TSV END ---');
  return { tsv, rowsCount: rows.length, rows };
}

// Run immediately when this script is loaded directly in the console
try{ const result = extractTheCloverTSV(); /* result available if needed */ }catch(e){console.error('Extractor run failed', e);} 

// Helper: produce a bookmarklet URL you can save as a browser bookmark's URL
function makeBookmarklet(){
  // Convert the extractor function to a compact IIFE string and URI-encode it
  const src = extractTheCloverTSV.toString();
  const wrapper = '(' + src + ')();';
  // collapse whitespace to keep it small
  const min = wrapper.replace(/\s+/g,' ');
  return 'javascript:' + encodeURIComponent(min);
}

// Print the bookmarklet so it's easy to copy from the console
try{ console.log('Bookmarklet (copy the full line and use as bookmark URL):'); console.log(makeBookmarklet()); }catch(e){/* ignore */}