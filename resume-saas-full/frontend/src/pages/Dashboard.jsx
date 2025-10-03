import React, { useState } from 'react';

export default function Dashboard(){
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState('');
  const [result, setResult] = useState(null);

  const upload = async () => {
    if (!file) return alert('Choose a resume file');
    const fd = new FormData();
    fd.append('resume', file);
    fd.append('jdText', jd);
    const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/tasks`, { method: 'POST', body: fd });
    const data = await res.json();
    setResult(data);
  };

  return (
    <div>
      <h2>Dashboard</h2>
      <div style={{marginBottom:10}}>
        <label>Resume: <input type='file' onChange={e=>setFile(e.target.files[0])} /></label>
      </div>
      <div style={{marginBottom:10}}>
        <label>Job Description:<br/><textarea rows={8} cols={60} value={jd} onChange={e=>setJd(e.target.value)}></textarea></label>
      </div>
      <button onClick={upload}>Optimize Resume</button>

      {result && result.downloads && (
        <div style={{marginTop:20}}>
          <h3>Downloads</h3>
          <ul>
            {result.downloads.map(d=> <li key={d.url}><a href={d.url} target='_blank' rel='noreferrer'>{d.name}</a></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
