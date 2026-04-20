import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState([]);

  useEffect(() => {
    const load = async () => {
      const { data } = await api.get('/receipts');
      setReceipts(data);
    };
    load();
  }, []);

  const download = async (id, receiptNumber) => {
    const response = await api.get(`/receipts/${id}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${receiptNumber}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <section className="stack-lg">
      <h2>Receipts</h2>
      <div className="list-grid">
        {receipts.map((receipt) => (
          <article className="item-card" key={receipt._id}>
            <h3>{receipt.receiptNumber}</h3>
            <p>Total: {receipt.totalAmount}</p>
            <p>Approved by: {receipt.approvedBy?.fullName}</p>
            <p className="muted">{new Date(receipt.approvedAt).toLocaleString()}</p>
            <button className="btn" onClick={() => download(receipt._id, receipt.receiptNumber)}>Download PDF</button>
          </article>
        ))}
      </div>
    </section>
  );
}
