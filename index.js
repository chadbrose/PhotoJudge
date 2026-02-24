import { useState, useRef } from 'react';
import Head from 'next/head';

const CATS = [
  { id: "general", name: "General", icon: "📷", desc: "Open category — any subject, any style" },
  { id: "landscape", name: "Landscape", icon: "🏔️", desc: "Natural & urban vistas, scenic views" },
  { id: "portrait", name: "Portrait", icon: "👤", desc: "People, expressions, character studies" },
  { id: "street", name: "Street", icon: "🚶", desc: "Candid life, urban stories" },
  { id: "wildlife", name: "Wildlife", icon: "🦅", desc: "Animals in natural habitats" },
  { id: "macro", name: "Macro", icon: "🔬", desc: "Extreme close-ups, tiny worlds" },
  { id: "architecture", name: "Architecture", icon: "🏛️", desc: "Buildings, structures, design" },
  { id: "abstract", name: "Abstract", icon: "🎨", desc: "Patterns, textures" },
  { id: "blackwhite", name: "B&W", icon: "⬛", desc: "Monochrome mastery" },
  { id: "night", name: "Night / Astro", icon: "🌙", desc: "Low-light & astro" },
  { id: "action", name: "Action", icon: "⚡", desc: "Freezing motion" },
  { id: "documentary", name: "Documentary", icon: "📰", desc: "Photojournalism" },
];

const sHex = s => s >= 9 ? "#34d399" : s >= 7 ? "#60a5fa" : s >= 5 ? "#fbbf24" : s >= 3 ? "#fb923c" : "#f87171";
const sLbl = s => s >= 9.5 ? "Best in Show" : s >= 9 ? "Gold Award" : s >= 8 ? "Silver Award" : s >= 7 ? "Bronze Award" : s >= 6 ? "Honorable Mention" : s >= 5 ? "Accepted" : s >= 3 ? "Needs Work" : "Not Competitive";

function compress(dataUrl) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      let w = img.width, h = img.height;
      const mx = 600;
      if (w > mx || h > mx) { if (w > h) { h = Math.round(h * mx / w); w = mx; } else { w = Math.round(w * mx / h); h = mx; } }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL('image/jpeg', 0.5));
    };
    img.src = dataUrl;
  });
}

function Bar({ label, score }) {
  const c = sHex(score);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
        <span style={{ color: 'var(--t2)' }}>{label}</span>
        <span style={{ fontWeight: 600, color: c }}>{score.toFixed(1)}</span>
      </div>
      <div style={{ height: 6, background: 'rgba(255,255,255,.06)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${score * 10}%`, background: `linear-gradient(90deg, ${c}88, ${c})`, borderRadius: 3, transition: 'width 1s ease' }} />
      </div>
    </div>
  );
}

export default function Home() {
  const [screen, setScreen] = useState('home'); // home, results, detail
  const [photos, setPhotos] = useState([]);
  const [cat, setCat] = useState('general');
  const [results, setResults] = useState([]);
  const [judging, setJudging] = useState(false);
  const [judgingIdx, setJudgingIdx] = useState(0);
  const [detailIdx, setDetailIdx] = useState(0);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const catObj = CATS.find(c => c.id === cat);

  function handleFiles(e) {
    const files = Array.from(e.target.files).slice(0, 10 - photos.length);
    files.forEach(f => {
      const r = new FileReader();
      r.onloadend = () => setPhotos(prev => prev.length < 10 ? [...prev, { url: r.result, name: f.name }] : prev);
      r.readAsDataURL(f);
    });
    e.target.value = '';
  }

  function removePhoto(i) { setPhotos(prev => prev.filter((_, j) => j !== i)); }

  async function startJudging() {
    setScreen('results'); setResults([]); setError(''); setJudging(true);
    const newResults = [];
    for (let i = 0; i < photos.length; i++) {
      setJudgingIdx(i);
      try {
        const compressed = await compress(photos[i].url);
        const resp = await fetch('/api/judge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: compressed, category: catObj.name, categoryDesc: catObj.desc })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'API error');
        newResults.push({ photo: photos[i], rating: data, error: false });
      } catch (err) {
        newResults.push({ photo: photos[i], rating: null, error: true, msg: err.message });
        setError(err.message);
      }
      setResults([...newResults]);
    }
    setJudging(false);
  }

  function goHome() { setResults([]); setScreen('home'); }
  function resetAll() { setPhotos([]); setResults([]); setCat('general'); setScreen('home'); }

  const scored = results.filter(r => r.rating);
  const avg = scored.length ? scored.reduce((a, r) => a + r.rating.overall, 0) / scored.length : 0;
  const best = scored.length ? Math.max(...scored.map(r => r.rating.overall)) : 0;

  // ====== SCREENS ======
  if (screen === 'detail') {
    const res = results[detailIdx];
    if (!res || !res.rating) return null;
    const r = res.rating, clr = sHex(r.overall);
    return (
      <>
        <Head><title>PhotoJudge — Results</title></Head>
        <div style={{ maxWidth: 440, margin: '0 auto' }} className="fade-up">
          {/* Hero image */}
          <div style={{ position: 'relative', height: 300, overflow: 'hidden' }}>
            <img src={res.photo.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, var(--bg) 4%, transparent 55%)' }} />
            <button onClick={() => setScreen('results')} style={{ position: 'absolute', top: 16, left: 16, width: 38, height: 38, borderRadius: '50%', background: 'rgba(0,0,0,.5)', backdropFilter: 'blur(8px)', border: 'none', color: '#fff', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>←</button>
            <div style={{ position: 'absolute', bottom: 16, right: 20, background: `${clr}22`, borderRadius: 12, padding: '8px 16px' }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: clr }}>{r.overall.toFixed(1)}</span>
            </div>
          </div>

          <div style={{ padding: '10px 20px 44px' }}>
            <div style={{ display: 'inline-block', fontSize: 12, fontWeight: 700, padding: '4px 14px', borderRadius: 20, letterSpacing: .5, marginBottom: 10, background: `${clr}22`, color: clr }}>★ {sLbl(r.overall).toUpperCase()}</div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontWeight: 700, lineHeight: 1.2, marginBottom: 4 }}>{r.headline}</div>
            <div style={{ fontSize: 13, color: 'var(--t2)', marginBottom: 22 }}>{catObj.icon} {catObj.name} Category</div>

            {/* Scores */}
            <div style={{ background: 'var(--card)', borderRadius: 14, padding: 18, marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 14, color: 'var(--t2)' }}>Scoring Breakdown</div>
              <Bar label="Composition & Framing" score={r.composition} />
              <Bar label="Lighting & Exposure" score={r.lighting} />
              <Bar label="Technical Quality" score={r.technical} />
              <Bar label="Subject & Story" score={r.subject} />
              <Bar label="Creativity & Impact" score={r.creativity} />
            </div>

            {/* Critique */}
            <div style={{ background: 'var(--card)', borderRadius: 14, padding: 18, marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 14, color: 'var(--t2)' }}>Judge's Critique</div>
              <div style={{ fontSize: 14.5, lineHeight: 1.7, color: '#b8bdcf', fontStyle: 'italic' }}>"{r.narrative}"</div>
            </div>

            {/* Strengths */}
            <div style={{ background: 'var(--card)', borderRadius: 14, padding: 18, marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 14, color: 'var(--grn)' }}>✦ Strengths</div>
              {(r.strengths || []).map((s, i) => (
                <div key={i} style={{ fontSize: 14, color: '#b8bdcf', padding: '8px 0', borderBottom: i < r.strengths.length - 1 ? '1px solid rgba(255,255,255,.04)' : 'none', lineHeight: 1.4 }}>{s}</div>
              ))}
            </div>

            {/* Improvements */}
            <div style={{ background: 'var(--card)', borderRadius: 14, padding: 18, marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 14, color: 'var(--amb)' }}>↑ Areas for Improvement</div>
              {(r.improvements || []).map((s, i) => (
                <div key={i} style={{ fontSize: 14, color: '#b8bdcf', padding: '8px 0', borderBottom: i < r.improvements.length - 1 ? '1px solid rgba(255,255,255,.04)' : 'none', lineHeight: 1.4 }}>{s}</div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  if (screen === 'results') {
    return (
      <>
        <Head><title>PhotoJudge — Results</title></Head>
        <div style={{ maxWidth: 440, margin: '0 auto' }} className="fade-up">
          <div style={{ padding: '20px 20px 12px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={goHome} style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--card)', border: 'none', color: 'var(--tx)', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>←</button>
            <div>
              <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 700 }}>Results</h2>
              <div style={{ fontSize: 12, color: 'var(--t2)' }}>{catObj.icon} {catObj.name} Category</div>
            </div>
          </div>

          {/* Judging bar */}
          {judging && (
            <div style={{ margin: '0 20px 16px', padding: '14px 16px', background: 'var(--ad)', border: '1px solid var(--ag)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 22, height: 22, border: '2.5px solid var(--ag)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin .7s linear infinite', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>Judging photo {judgingIdx + 1} of {photos.length}...</div>
                <div style={{ fontSize: 12, color: 'var(--t2)' }}>AI is analyzing your photo</div>
              </div>
            </div>
          )}

          {error && <div style={{ margin: '0 20px 12px', padding: 12, background: '#2a1515', border: '1px solid #f8717133', borderRadius: 10, fontSize: 12, color: 'var(--red)' }}>⚠ {error}</div>}

          {/* Summary strip */}
          {!judging && scored.length > 0 && (
            <div style={{ margin: '0 20px 16px', background: 'var(--card)', borderRadius: 14, padding: 16, display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
              <div><div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>{avg.toFixed(1)}</div><div style={{ fontSize: 10, color: 'var(--t2)', letterSpacing: .8, textTransform: 'uppercase', marginTop: 2 }}>Avg Score</div></div>
              <div style={{ width: 1, background: 'rgba(255,255,255,.06)' }} />
              <div><div style={{ fontSize: 24, fontWeight: 700, color: 'var(--grn)' }}>{best.toFixed(1)}</div><div style={{ fontSize: 10, color: 'var(--t2)', letterSpacing: .8, textTransform: 'uppercase', marginTop: 2 }}>Best</div></div>
              <div style={{ width: 1, background: 'rgba(255,255,255,.06)' }} />
              <div><div style={{ fontSize: 24, fontWeight: 700 }}>{scored.length}</div><div style={{ fontSize: 10, color: 'var(--t2)', letterSpacing: .8, textTransform: 'uppercase', marginTop: 2 }}>Judged</div></div>
            </div>
          )}

          {/* Result cards */}
          <div style={{ padding: '0 20px 10px' }}>
            {results.map((res, i) => {
              if (res.error) return (
                <div key={i} style={{ marginBottom: 12, background: 'var(--card)', borderRadius: 14, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', gap: 14, padding: 14 }}>
                    <img src={res.photo.url} alt="" style={{ width: 72, height: 72, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
                    <div style={{ color: 'var(--red)', fontSize: 13, paddingTop: 8 }}>⚠ {res.msg}</div>
                  </div>
                </div>
              );
              const r = res.rating, c = sHex(r.overall);
              return (
                <div key={i} onClick={() => { setDetailIdx(i); setScreen('detail'); }} style={{ marginBottom: 12, background: 'var(--card)', borderRadius: 14, border: '1px solid rgba(255,255,255,.04)', overflow: 'hidden', cursor: 'pointer', transition: '.15s' }}>
                  <div style={{ display: 'flex', gap: 14, padding: 14 }}>
                    <img src={res.photo.url} alt="" style={{ width: 72, height: 72, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 4 }}>
                        <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, paddingRight: 8 }}>{r.headline}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, padding: '3px 10px', borderRadius: 8, flexShrink: 0, background: `${c}22`, color: c }}>{r.overall.toFixed(1)}</div>
                      </div>
                      <div style={{ display: 'inline-block', fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10, marginBottom: 5, letterSpacing: .5, background: `${c}18`, color: c }}>{sLbl(r.overall)}</div>
                      <div style={{ fontSize: 12, color: 'var(--t2)', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.narrative}</div>
                      <div style={{ fontSize: 11, color: 'var(--accent)', marginTop: 5, fontWeight: 500 }}>Tap for full critique →</div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Queued */}
            {photos.slice(results.length).map((p, i) => (
              <div key={`q${i}`} style={{ marginBottom: 12, background: 'var(--card)', borderRadius: 14, opacity: .4 }}>
                <div style={{ display: 'flex', gap: 14, padding: 14 }}>
                  <img src={p.url} alt="" style={{ width: 72, height: 72, borderRadius: 10, objectFit: 'cover', filter: 'brightness(.5)', flexShrink: 0 }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 0' }}>
                    <div style={{ width: 14, height: 14, border: '2px solid var(--ag)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
                    <span style={{ fontSize: 13, color: 'var(--t2)' }}>In queue...</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!judging && results.length > 0 && (
            <button onClick={resetAll} style={{ display: 'block', width: 'calc(100% - 40px)', margin: '8px 20px 40px', padding: 14, borderRadius: 12, border: '1.5px solid var(--ag)', background: 'transparent', color: 'var(--accent)', fontSize: 14, fontWeight: 600 }}>+ New Session</button>
          )}
        </div>
      </>
    );
  }

  // ====== HOME SCREEN ======
  return (
    <>
      <Head>
        <title>PhotoJudge — AI Photography Contest Ratings</title>
        <meta name="description" content="Upload your photos and get brutally honest AI contest ratings. Free, no sign-up required." />
        <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='80'>📸</text></svg>" />
      </Head>

      <div style={{ maxWidth: 440, margin: '0 auto', minHeight: '100dvh' }} className="fade-up">
        <input type="file" ref={fileRef} accept="image/jpeg,image/png,image/webp" multiple onChange={handleFiles} style={{ display: 'none' }} />

        {/* Header */}
        <div style={{ padding: '48px 24px 20px', textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, background: 'linear-gradient(135deg, var(--accent), #b8882e)', borderRadius: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, marginBottom: 14, boxShadow: '0 8px 32px var(--ag)' }}>📸</div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 34, fontWeight: 700, letterSpacing: -.5, lineHeight: 1, marginBottom: 6 }}>Photo<span style={{ color: 'var(--accent)' }}>Judge</span></div>
          <div style={{ color: 'var(--t2)', fontSize: 13, letterSpacing: .5 }}>AI-Powered Contest Ratings</div>
        </div>

        {/* Upload zone */}
        <div onClick={() => photos.length < 10 && fileRef.current.click()} style={{ margin: '0 20px 20px', border: photos.length ? '2px solid var(--ag)' : '2px dashed var(--t3)', borderRadius: 14, padding: photos.length ? 16 : '36px 20px', textAlign: 'center', cursor: 'pointer', background: 'var(--ad)', transition: '.2s' }}>
          {!photos.length ? (
            <>
              <div style={{ fontSize: 40, marginBottom: 10 }}>🖼️</div>
              <div style={{ fontWeight: 600, fontSize: 17, marginBottom: 4 }}>Tap to Upload Photos</div>
              <div style={{ color: 'var(--t2)', fontSize: 13 }}>Up to 10 photos · JPG, PNG, WebP</div>
            </>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 10 }}>
                {photos.map((p, i) => (
                  <div key={i} style={{ aspectRatio: 1, borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
                    <img src={p.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button onClick={e => { e.stopPropagation(); removePhoto(i); }} style={{ position: 'absolute', top: 3, right: 3, width: 22, height: 22, borderRadius: '50%', background: 'rgba(0,0,0,.75)', border: 'none', color: '#fff', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                  </div>
                ))}
                {photos.length < 10 && <div style={{ aspectRatio: 1, borderRadius: 10, border: '2px dashed var(--t3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: 'var(--t3)' }}>+</div>}
              </div>
              <div style={{ color: 'var(--t2)', fontSize: 13 }}>{photos.length}/10 photos selected</div>
            </>
          )}
        </div>

        {/* Category */}
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--t2)', textTransform: 'uppercase', letterSpacing: 1.5, padding: '0 20px', marginBottom: 12 }}>Contest Category</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '0 20px', marginBottom: 28 }}>
          {CATS.map(c => (
            <button key={c.id} onClick={() => setCat(c.id)} style={{ background: c.id === cat ? 'var(--ad)' : 'var(--card)', border: `1.5px solid ${c.id === cat ? 'var(--accent)' : 'transparent'}`, borderRadius: 12, padding: '12px 13px', textAlign: 'left', color: 'var(--tx)', transition: '.15s' }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{c.icon} {c.name}</div>
              <div style={{ fontSize: 11, color: 'var(--t2)', lineHeight: 1.3 }}>{c.desc}</div>
            </button>
          ))}
        </div>

        {/* Submit */}
        <div style={{ padding: '0 20px 44px' }}>
          <button onClick={startJudging} disabled={!photos.length} style={{ width: '100%', padding: 16, borderRadius: 14, border: 'none', fontSize: 16, fontWeight: 700, letterSpacing: .4, transition: '.25s', ...(photos.length ? { background: 'linear-gradient(135deg, var(--accent), #b8882e)', color: '#0c0e17', boxShadow: '0 6px 24px var(--ag)', cursor: 'pointer' } : { background: '#1e2130', color: 'var(--t3)', cursor: 'default' }) }}>
            {photos.length ? `Judge ${photos.length} Photo${photos.length > 1 ? 's' : ''}` : 'Upload Photos to Begin'}
          </button>
        </div>
      </div>
    </>
  );
}
