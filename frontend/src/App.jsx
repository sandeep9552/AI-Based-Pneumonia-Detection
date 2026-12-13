import { useEffect, useRef, useState } from 'react'
import {
  Activity, ArrowUpRight, BadgeCheck, BrainCircuit, Check, ChevronRight,
  CircleHelp, CloudUpload, FileImage, HeartPulse, Info, LoaderCircle,
  Menu, Microscope, ShieldCheck, Sparkles, UploadCloud, X
} from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000'

function App() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [apiStatus, setApiStatus] = useState('checking')
  const inputRef = useRef(null)

  useEffect(() => {
    let active = true
    fetch(`${API_BASE}/api/health`)
      .then(async response => {
        const data = await response.json()
        if (active) setApiStatus(data.model_loaded ? 'online' : 'missing')
      })
      .catch(() => { if (active) setApiStatus('offline') })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const acceptFile = candidate => {
    if (!candidate) return
    const allowed = ['image/png', 'image/jpeg', 'image/bmp']
    if (!allowed.includes(candidate.type)) {
      setError('Please choose a PNG, JPG, JPEG, or BMP image.')
      return
    }
    if (candidate.size > 12 * 1024 * 1024) {
      setError('The image must be smaller than 12 MB.')
      return
    }
    setFile(candidate)
    setResult(null)
    setError('')
  }

  const predict = async () => {
    if (!file) { setError('Upload a chest X-ray image first.'); return }
    setLoading(true); setError(''); setResult(null)
    try {
      const body = new FormData()
      body.append('file', file)
      const response = await fetch(`${API_BASE}/api/predict`, { method: 'POST', body })
      const data = await response.json()
      if (!response.ok) throw new Error(data.details || data.error || 'Prediction request failed.')
      setResult(data)
    } catch (err) {
      setError(err.message || 'Could not connect to the prediction server.')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setFile(null); setResult(null); setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const statusLabel = apiStatus === 'online' ? 'Model connected'
    : apiStatus === 'checking' ? 'Checking model'
    : apiStatus === 'missing' ? 'Model not loaded' : 'Backend offline'

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="PulmoAI home">
          <span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span>
          <span>Pulmo<span className="brand-accent">AI</span><small>IMAGING INTELLIGENCE</small></span>
        </a>
        <nav className="nav-links">
          <a href="#workspace">Workspace</a><a href="#how-it-works">How it works</a><a href="#about">About</a>
        </nav>
        <div className={`connection ${apiStatus}`}>
          <span className="status-dot" />{statusLabel}
        </div>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={14} /> DEEP LEARNING · CHEST X-RAY</div>
            <h1>Clarity in every<br /><span>scan.</span></h1>
            <p className="hero-lead">An educational AI interface for exploring chest X-ray classification with a trained deep learning model.</p>
            <a className="primary-link" href="#workspace">Open analysis workspace <ArrowUpRight size={17} /></a>
            <div className="hero-footnote"><ShieldCheck size={15} /> Research and learning demonstration only</div>
          </div>
          <div className="hero-visual">
            <div className="orb orb-one" /><div className="orb orb-two" />
            <div className="scan-card">
              <div className="scan-top"><span><span className="live-dot" /> IMAGING PREVIEW</span><span>XR / CHEST</span></div>
              <div className="scan-art">
                <div className="scan-crosshair cross-a" /><div className="scan-crosshair cross-b" />
                <div className="lung lung-left" /><div className="lung lung-right" />
                <div className="spine" /><div className="ribs ribs-left" /><div className="ribs ribs-right" />
                <div className="scan-glow" />
              </div>
              <div className="scan-bottom"><span>AI-ASSISTED CLASSIFICATION</span><span className="scan-id">PULMO / 01</span></div>
            </div>
            <div className="float-chip chip-top"><span className="chip-icon"><BrainCircuit size={17}/></span><span><b>Deep learning</b><small>Image classification</small></span></div>
            <div className="float-chip chip-bottom"><span className="chip-icon mint"><BadgeCheck size={17}/></span><span><b>Two-class output</b><small>Normal · Pneumonia</small></span></div>
          </div>
        </section>

        <section className="stats-strip">
          <div><span className="stat-icon"><Microscope size={18}/></span><span><b>224 × 224</b><small>Model input size</small></span></div>
          <div><span className="stat-icon"><BrainCircuit size={18}/></span><span><b>Transfer learning</b><small>Trained CNN backbone</small></span></div>
          <div><span className="stat-icon"><Activity size={18}/></span><span><b>Binary classification</b><small>Two output classes</small></span></div>
          <div><span className="stat-icon"><ShieldCheck size={18}/></span><span><b>Local inference</b><small>Your Flask backend</small></span></div>
        </section>

        <section className="workspace-section" id="workspace">
          <div className="section-heading">
            <div><div className="eyebrow">ANALYSIS WORKSPACE</div><h2>Explore an X-ray</h2><p>Upload an image to run it through your exported notebook model.</p></div>
            <div className="workspace-tag"><span className="status-dot" /> PRIVATE LOCAL SESSION</div>
          </div>
          <div className="workspace-grid">
            <div className="panel upload-panel">
              <div className="panel-heading"><div><span className="step">01</span><h3>Image input</h3></div><span className="subtle-label">PNG · JPG · BMP</span></div>
              {!file ? (
                <div className={`dropzone ${dragging ? 'dragging' : ''}`}
                  onDragOver={e => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={e => { e.preventDefault(); setDragging(false); acceptFile(e.dataTransfer.files?.[0]) }}
                  onClick={() => inputRef.current?.click()}>
                  <input ref={inputRef} type="file" accept=".png,.jpg,.jpeg,.bmp,image/png,image/jpeg,image/bmp"
                    onChange={e => acceptFile(e.target.files?.[0])} hidden />
                  <span className="upload-icon"><CloudUpload size={27}/></span>
                  <h4>Drop your X-ray here</h4><p>or <button className="browse-button" type="button">browse files</button> from your device</p>
                  <span className="file-limit"><FileImage size={14}/> Maximum file size 12 MB</span>
                </div>
              ) : (
                <div className="preview-wrap">
                  <div className="preview-toolbar"><span><FileImage size={15}/>{file.name}</span><button onClick={reset} aria-label="Remove image"><X size={17}/></button></div>
                  <div className="xray-preview"><img src={preview} alt="Uploaded chest X-ray preview"/></div>
                  <div className="file-meta"><span>{(file.size / 1024).toFixed(0)} KB</span><span>Ready for analysis</span></div>
                </div>
              )}
              {error && <div className="error-box"><Info size={16}/><span>{error}</span></div>}
              <button className="analyze-button" onClick={predict} disabled={!file || loading || apiStatus !== 'online'}>
                {loading ? <><LoaderCircle className="spin" size={18}/> Analysing image...</> : <>Run AI analysis <ChevronRight size={18}/></>}
              </button>
              <p className="privacy-note"><ShieldCheck size={14}/> Image is sent only to your locally running backend.</p>
            </div>

            <div className="panel result-panel">
              <div className="panel-heading"><div><span className="step">02</span><h3>Analysis result</h3></div><span className="subtle-label">MODEL OUTPUT</span></div>
              {!result ? (
                <div className="empty-result">
                  <div className="result-symbol"><Activity size={28}/></div>
                  <h4>Awaiting an image</h4>
                  <p>Your model's prediction will appear here after analysis.</p>
                  <div className="result-placeholder"><span/><span/><span/></div>
                </div>
              ) : (
                <div className="result-content">
                  <div className={`result-badge ${result.prediction === 'PNEUMONIA' ? 'warning' : 'normal'}`}>
                    {result.prediction === 'PNEUMONIA' ? <Activity size={18}/> : <Check size={18}/>}
                    {result.prediction}
                  </div>
                  <p className="result-description">Predicted class from the trained model</p>
                  <div className="confidence-row"><span>Predicted-class score</span><b>{Number(result.confidence).toFixed(1)}%</b></div>
                  <div className="confidence-track"><span style={{width: `${Math.max(0, Math.min(100, result.confidence))}%`}} /></div>
                  <div className="probability-list">
                    <div><span><i className="legend normal-dot"/> NORMAL</span><b>{(result.class_probabilities.NORMAL * 100).toFixed(1)}%</b></div>
                    <div><span><i className="legend pneumonia-dot"/> PNEUMONIA</span><b>{(result.class_probabilities.PNEUMONIA * 100).toFixed(1)}%</b></div>
                  </div>
                  <div className="threshold-note"><Info size={15}/> Decision threshold used: {Number(result.threshold).toFixed(3)}</div>
                  {result.selected_backbone && <div className="model-foot">Model backbone: {result.selected_backbone}</div>}
                </div>
              )}
            </div>
          </div>
          <div className="medical-disclaimer"><Info size={17}/><p><b>Important:</b> This tool is an academic project demonstration, not a medical device. Its output is not a diagnosis and must not guide treatment. Always consult a qualified healthcare professional.</p></div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-heading"><div><div className="eyebrow">THE WORKFLOW</div><h2>From image to model output</h2><p>A simple interface connected to your existing training pipeline.</p></div></div>
          <div className="steps-grid">
            <article className="step-card"><span>01</span><CloudUpload/><h3>Upload</h3><p>Select a chest X-ray image from your device.</p></article>
            <article className="step-card"><span>02</span><Activity/><h3>Preprocess</h3><p>The backend resizes the RGB image to 224 × 224 pixels.</p></article>
            <article className="step-card"><span>03</span><BrainCircuit/><h3>Predict</h3><p>Your exported TensorFlow model returns a pneumonia score.</p></article>
            <article className="step-card"><span>04</span><BadgeCheck/><h3>Review</h3><p>The interface displays the class and model score.</p></article>
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="about-icon"><HeartPulse size={25}/></div>
          <div><div className="eyebrow">ABOUT THIS PROJECT</div><h2>Built around your notebook model.</h2><p>This interface is designed to serve the trained binary classifier exported from your Pneumonia Prediction notebook. It does not train a replacement model or simulate prediction results.</p></div>
          <a href="#workspace" className="about-link">Go to workspace <ArrowUpRight size={17}/></a>
        </section>
      </main>

      <footer><a className="brand footer-brand" href="#home"><span className="brand-mark"><Activity size={18}/></span><span>Pulmo<span className="brand-accent">AI</span></span></a><span>EDUCATIONAL AI PROJECT · NOT FOR CLINICAL USE</span><a href="#home">Back to top ↑</a></footer>
    </div>
  )
}

export default App
