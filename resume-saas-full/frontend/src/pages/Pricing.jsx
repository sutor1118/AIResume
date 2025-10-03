import React from 'react';

export default function Pricing(){
  const subscribe = async (priceId) => {
    const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/create-checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId, userId: 'local-demo-user' })
    });
    const data = await res.json();
    alert('Redirect to checkout (placeholder): ' + data.url);
  };

  return (
    <div>
      <h2>Pricing</h2>
      <div style={{display:'flex',gap:10}}>
        <div style={{border:'1px solid #ddd',padding:10}}>
          <h3>Basic - $10/mo</h3>
          <p>Resume optimization to match JD (DOCX + PDF)</p>
          <button onClick={()=>subscribe('price_basic')}>Subscribe</button>
        </div>
        <div style={{border:'1px solid #ddd',padding:10}}>
          <h3>Pro - $20/mo</h3>
          <p>Includes Cover Letter</p>
          <button onClick={()=>subscribe('price_pro')}>Subscribe</button>
        </div>
      </div>
    </div>
  );
}
