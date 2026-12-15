import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { UploadCloud } from 'lucide-react'
import { useCRM } from '../context/CRMContext'
import { FD, TPL, autoMap, csvParse, sampleRows, validateRows, downloadCSV, downloadXLSX } from '../utils/csvUtils'
import { Table, Tag, KpiRow } from '../components/common/ui'
import { useActing } from './shared'
import { Page } from './Page'

const STEPS = ['Upload', 'Map columns', 'Review', 'Done']

export default function Import({ flash }) {
  const { state, dispatch } = useCRM()
  const { role: rk } = useParams()
  const me = useActing()
  const [tab, setTab] = useState('new')
  const [step, setStep] = useState(1)
  const [file, setFile] = useState(null) // {name, hd, rows}
  const [map, setMap] = useState({})
  const [skip, setSkip] = useState(true)
  const [filter, setFilter] = useState('all')
  const [result, setResult] = useState(null)
  const [drag, setDrag] = useState(false)

  const existing = useMemo(() => ({
    m: Object.fromEntries(state.leads.filter((l) => l.mobile).map((l) => [l.mobile, l.name])),
    e: Object.fromEntries(state.leads.filter((l) => l.email).map((l) => [l.email.toLowerCase(), l.name])),
  }), [state.leads])

  const accept = (name, hd, rows) => {
    if (rows.length < 2) return flash('The file has no data rows')
    setFile({ name, hd: hd.map((x) => String(x).trim()), rows: rows.slice(1) })
    setMap(autoMap(hd.map((x) => String(x).trim())))
    setStep(2)
  }
  const readFile = async (f) => {
    const ext = f.name.split('.').pop().toLowerCase()
    if (!['csv', 'xlsx', 'xls'].includes(ext)) return flash('Upload a .csv, .xlsx or .xls file')
    try {
      if (ext === 'csv') {
        const g = csvParse(await f.text())
        accept(f.name, g[0] || [], g.filter((r) => r.some((v) => String(v).trim())))
      } else {
        const XLSX = await import('xlsx')
        const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' })
        const g = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' })
        accept(f.name, g[0] || [], g.filter((r) => r.some((v) => String(v).trim())))
      }
    } catch { flash('Could not read this file') }
  }

  const rows = useMemo(() => (file && step >= 3 ? validateRows(file.rows, map, existing) : []), [file, map, existing, step])
  const counts = { ok: rows.filter((r) => r.st === 'ok').length, dup: rows.filter((r) => r.st === 'dup').length, fail: rows.filter((r) => r.st === 'fail').length }
  const toImport = rows.filter((r) => r.st === 'ok' || (r.st === 'dup' && !skip))
  const missing = FD.filter((f) => f[2] && map[f[0]] == null)

  const confirm = () => {
    dispatch({ type: 'IMPORT_LEADS', by: me, file: file.name, source: rows[0]?.src || 'Import', total: rows.length, dup: counts.dup, failed: counts.fail,
      rows: toImport.map((r) => ({ name: r.name, source: r.src, mobile: r.pm, email: r.email, qual: r.qual, loc: r.loc, sec: r.sec })) })
    setStep(4)
    flash(`${toImport.length} leads imported`)
  }
  const errReport = () => downloadCSV('import_error_report.csv', [['row', 'candidate_name', 'mobile', 'email', 'issue'], ...rows.filter((r) => r.st !== 'ok').map((r) => [r.n, r.name, r.mob, r.email, r.errs.join('; ') || r.dup])])
  const reset = () => { setStep(1); setFile(null); setMap({}); setResult(null) }

  return (
    <Page title="Import leads" sub="Bring leads in from a CSV or Excel file, check them, then add them to your pipeline">
      <div className="chips">
        <button className={`chip ${tab === 'new' ? 'on' : ''}`} onClick={() => setTab('new')}>New import</button>
        <button className={`chip ${tab === 'hist' ? 'on' : ''}`} onClick={() => setTab('hist')}>Import history ({state.importHistory.length})</button>
      </div>
      {tab === 'hist' ? (
        <>
          <KpiRow items={[{ label: 'Imports', value: state.importHistory.length }, { label: 'Records processed', value: state.importHistory.reduce((a, x) => a + x.total, 0).toLocaleString('en-IN') }, { label: 'Leads added', value: state.importHistory.reduce((a, x) => a + x.imported, 0).toLocaleString('en-IN'), tone: 'g' }]} />
          <div style={{ height: 16 }} />
          <Table head={['Source', 'File', 'Upload date', 'Uploaded by', 'Total', 'Imported', 'Duplicates', 'Failed']} rows={state.importHistory.map((x) => ({ key: x.id, cells: [x.source, x.file, x.when, x.by, x.total, <b style={{ color: 'var(--ok)' }}>{x.imported}</b>, x.dup, <b style={{ color: 'var(--bad)' }}>{x.failed}</b>] }))} />
        </>
      ) : (
        <>
          <div className="stp">{STEPS.map((t, i) => <div key={t} className={i + 1 === step ? 'on' : i + 1 < step ? 'dn' : ''}><i>{i + 1}</i>{t}</div>)}</div>

          {step === 1 && (
            <div className="grid two">
              <div className="card">
                <div tabIndex={0} role="button" onKeyDown={e => {if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click() }}} className={`dz ${drag ? 'hv' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]) }}
                  onClick={() => document.getElementById('imp-file').click()}>
                  <span className="dz-ic"><UploadCloud size={28} strokeWidth={1.6} aria-hidden="true" /></span>
                  <h3>Drop your CSV or Excel file here</h3><div>or click to browse · .csv, .xlsx, .xls</div>
                </div>
                <input type="file" id="imp-file" accept=".csv,.xlsx,.xls" hidden onChange={(e) => e.target.files[0] && readFile(e.target.files[0])} />
                <div className="acts" style={{ marginTop: 16 }}><button className="btn p" onClick={() => accept('sample_leads_pune_expo.csv', sampleRows()[0], sampleRows())}>Try with a sample file</button></div>
              </div>
              <div className="card">
                <h2>Templates</h2>
                <div className="acts"><button className="btn" onClick={() => downloadCSV('letsfly_lead_template.csv', TPL)}>Download CSV template</button><button className="btn" onClick={() => downloadXLSX('letsfly_lead_template.xlsx', TPL, 'Leads')}>Download Excel template</button></div>
                <h2 style={{ marginTop: 8 }}>Columns</h2>
                {FD.map((f) => <div key={f[0]} className="row"><div><b>{f[0]}</b><small>{f[4]}</small></div><Tag color={f[2] ? 'var(--warn)' : 'var(--ok)'}>{f[2] ? 'Required' : 'Optional'}</Tag></div>)}
              </div>
            </div>
          )}

          {step === 2 && file && (
            <div className="card">
              <h2>Map your columns</h2>
              <p className="sub">{file.name} · {file.rows.length} rows. We matched what we could. Check each column before continuing.</p>
              {FD.map((f) => (
                <div key={f[0]} className="row">
                  <div><b>{f[1]}</b><small>{f[0]}</small></div>
                  <Tag color={f[2] ? 'var(--warn)' : 'var(--ok)'}>{f[2] ? 'Required' : 'Optional'}</Tag>
                  <select value={map[f[0]] ?? ''} onChange={(e) => setMap({ ...map, [f[0]]: e.target.value === '' ? null : +e.target.value })} aria-label={f[1]}>
                    <option value="">{f[2] ? 'Select a column' : 'Don’t import'}</option>
                    {file.hd.map((h, i) => <option key={i} value={i}>{h}</option>)}
                  </select>
                </div>
              ))}
              {missing.length > 0 && <p className="warn">Map the required columns to continue: {missing.map((f) => f[1]).join(', ')}</p>}
              <div className="acts"><button className="btn" onClick={reset}>Back</button><button className="btn p" disabled={missing.length > 0} onClick={() => setStep(3)}>Validate data</button></div>
            </div>
          )}

          {step === 3 && file && (
            <>
              <KpiRow items={[{ label: 'Total records', value: rows.length }, { label: 'Ready to import', value: counts.ok, tone: 'g' }, { label: 'Duplicates', value: counts.dup }, { label: 'Failed', value: counts.fail, tone: 'w' }]} />
              <div className="card" style={{ marginTop: 16 }}>
                <div className="fm"><b>Duplicates</b>
                  <button className={`chip ${skip ? 'on' : ''}`} onClick={() => setSkip(true)}>Skip them</button>
                  <button className={`chip ${!skip ? 'on' : ''}`} onClick={() => setSkip(false)}>Import them anyway</button></div>
                <div className="chips">{[['all', 'All', rows.length], ['ok', 'Ready', counts.ok], ['dup', 'Duplicates', counts.dup], ['fail', 'Failed', counts.fail]].map(([k, l, n]) => <button key={k} className={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{l} ({n})</button>)}</div>
                <Table head={['Lead', 'Row', 'Mobile', 'Email', 'Status', 'Details']} rows={rows.filter((r) => filter === 'all' || r.st === filter).slice(0, 80).map((o) => ({ cells: [o.name || '(missing name)', o.n, o.mob || '—', o.email || '—', o.st === 'ok' ? <Tag color="var(--ok)">Ready</Tag> : o.st === 'dup' ? <Tag color="var(--warn)">Duplicate</Tag> : <Tag color="var(--bad)">Failed</Tag>, o.errs.join(', ') || o.dup || 'No issues'] }))} />
              </div>
              <div className="acts"><button className="btn" onClick={() => setStep(2)}>Back</button>{counts.dup + counts.fail > 0 && <button className="btn" onClick={errReport}>Download error report</button>}<button className="btn p" disabled={toImport.length === 0} onClick={confirm}>Confirm import · {toImport.length} leads</button></div>
            </>
          )}

          {step === 4 && (
            <div className="card" style={{ textAlign: 'center', padding: 36 }}>
              <h1>{toImport.length} leads imported</h1>
              <p className="sub">{file?.name} was added to Leads as new, unassigned leads.</p>
              <div className="acts" style={{ justifyContent: 'center' }}>
                <button className="btn" onClick={() => setTab('hist')}>View import history</button>
                {counts.dup + counts.fail > 0 && <button className="btn" onClick={errReport}>Download error report</button>}
                <button className="btn p" onClick={reset}>Start new import</button>
              </div>
            </div>
          )}
        </>
      )}
    </Page>
  )
}
