import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Pricing from './pages/Pricing';
import Dashboard from './pages/Dashboard';
import './styles.css';

function App(){
  return (
    <BrowserRouter>
      <div style={{padding:20}}>
        <h1>ResumeSaaS (Demo)</h1>
        <nav style={{marginBottom:20}}><Link to='/'>Pricing</Link> | <Link to='/dashboard'>Dashboard</Link></nav>
        <Routes>
          <Route path='/' element={<Pricing/>} />
          <Route path='/dashboard' element={<Dashboard/>} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<App/>);
