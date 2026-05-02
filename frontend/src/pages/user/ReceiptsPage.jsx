import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ReceiptsPage() {
  const { activeSocietyId } = useAuth();
  const [receipts, setReceipts] = useState([]);

  useEffect(() => {
    const load = async () => {
      const { data } = await api.get('/receipts', {
        params: activeSocietyId ? { societyId: activeSocietyId } : undefined,
      });
      setReceipts(data);
    };
    load();
  }, [activeSocietyId]);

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
      <div className="table-wrap table-force">
        <table>
          <thead>
            <tr>
              <th>Receipt No.</th>
              <th>Total Amount</th>
              <th>Approved By</th>
              <th>Approved At</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {receipts.length === 0 ? (
              <tr>
                <td colSpan={5} className="muted">No receipts found.</td>
              </tr>
            ) : (
              receipts.map((receipt) => (
                <tr key={receipt._id}>
                  <td>{receipt.receiptNumber}</td>
                  <td>{receipt.totalAmount}</td>
                  <td>{receipt.approvedBy?.fullName || 'N/A'}</td>
                  <td>{new Date(receipt.approvedAt).toLocaleString()}</td>
                  <td>
                    <button className="btn" onClick={() => download(receipt._id, receipt.receiptNumber)}>
                      Download PDF
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
